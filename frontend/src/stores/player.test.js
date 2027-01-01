// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePlayerStore } from './player'
import { useAuthStore } from './auth'
import { useProgressStore } from './progress'
import { loadLastLesson, loadPosition, rememberLessonAudio } from '@/utils/lessonAudio'

const A = { slug: 'lesson-a', title: 'A', url: 'https://cdn.example.test/a.mp3', speaker: 'S', trackSlug: 'track-1', subjectSlug: 'subj' }
const B = { slug: 'lesson-b', title: 'B', url: 'https://cdn.example.test/b.mp3', speaker: 'S', trackSlug: 'track-1', subjectSlug: 'subj' }

let el
let session
let player

function fakeElement() {
  const node = {
    src: '',
    currentTime: 0,
    duration: NaN,
    paused: true,
    ended: false,
    playbackRate: 1,
    play: vi.fn(() => { node.paused = false; return Promise.resolve() }),
    pause: vi.fn(() => { node.paused = true }),
    load: vi.fn(),
    removeAttribute: vi.fn((name) => { if (name === 'src') node.src = '' }),
  }
  return node
}

function handler(action) {
  return session.setActionHandler.mock.calls.filter(([name]) => name === action).at(-1)?.[1]
}

function loadTrack(duration = 100) {
  el.duration = duration
  player.onLoaded()
}

beforeEach(() => {
  globalThis.localStorage = {
    data: new Map(),
    getItem(key) { return this.data.has(key) ? this.data.get(key) : null },
    setItem(key, value) { this.data.set(key, String(value)) },
    removeItem(key) { this.data.delete(key) },
  }
  session = { metadata: null, playbackState: 'none', setActionHandler: vi.fn() }
  Object.defineProperty(navigator, 'mediaSession', { value: session, configurable: true })
  setActivePinia(createPinia())
  player = usePlayerStore()
  el = fakeElement()
  player.attach(el)
})

afterEach(() => {
  player.attach(null)
  delete navigator.mediaSession
})

describe('player queue', () => {
  it('loads the chosen item and starts it', () => {
    player.playQueue([A, B], 1)

    expect(player.current).toMatchObject({ slug: 'lesson-b' })
    expect(el.src).toBe(B.url)
    expect(el.play).toHaveBeenCalled()
  })

  it('skips items without a url and keeps the start item', () => {
    player.playQueue([{ ...A, url: '' }, B], 1)

    expect(player.queue.map(i => i.slug)).toEqual(['lesson-b'])
    expect(player.current.slug).toBe('lesson-b')
  })

  it('auto-advances to the next item when one ends', () => {
    player.playQueue([A, B], 0)
    loadTrack(100)
    el.ended = true
    player.onEnded()

    expect(player.current.slug).toBe('lesson-b')
    expect(el.src).toBe(B.url)
  })

  it('stops after the last item ends', () => {
    player.playQueue([A], 0)
    el.ended = true
    player.onEnded()

    expect(player.current.slug).toBe('lesson-a')
    expect(player.hasNext).toBe(false)
  })

  it('prev restarts a track past its opening, otherwise goes back', () => {
    player.playQueue([A, B], 1)
    loadTrack(100)
    player.position = 40
    player.prev()
    expect(player.current.slug).toBe('lesson-b')
    expect(el.currentTime).toBe(0)

    player.position = 1
    player.prev()
    expect(player.current.slug).toBe('lesson-a')
  })
})

describe('resume and persistence', () => {
  it('resumes a lecture from its saved position once its length is known', () => {
    rememberLessonAudio({ slug: 'lesson-a', title: 'A', url: A.url, position: 42 })
    player.playQueue([A], 0)
    loadTrack(100)

    expect(el.currentTime).toBe(42)
    expect(player.resumedAt).toBe(42)
  })

  it('saves the position as it plays and records the length', () => {
    player.playQueue([A], 0)
    loadTrack(100)
    el.currentTime = 12
    player.onTime()

    expect(loadPosition(A.url)).toBe(12)
    expect(loadLastLesson()).toMatchObject({ slug: 'lesson-a', position: 12, trackSlug: 'track-1' })
  })

  it('clears the saved position when the lecture ends', () => {
    player.playQueue([A], 0)
    loadTrack(100)
    el.currentTime = 99
    player.onEnded()

    expect(loadPosition(A.url)).toBe(0)
  })

  it('does not overwrite a saved position while switching tracks', () => {
    rememberLessonAudio({ slug: 'lesson-b', title: 'B', url: B.url, position: 30 })
    player.playQueue([A], 0)
    loadTrack(100)
    player.playQueue([B], 0)
    el.paused = true
    player.onPause()

    expect(loadPosition(B.url)).toBe(30)
  })
})

describe('transport', () => {
  it('toggle plays and pauses the loaded item', () => {
    player.playQueue([A], 0)
    el.paused = true
    player.toggle()
    expect(el.play).toHaveBeenCalled()

    player.toggle()
    expect(el.pause).toHaveBeenCalled()
  })

  it('seek clamps to the lecture length', () => {
    player.playQueue([A], 0)
    loadTrack(100)

    player.seek(500)
    expect(el.currentTime).toBe(100)
    player.seek(-5)
    expect(el.currentTime).toBe(0)
  })

  it('cycles the playback speed and applies it to the element', () => {
    player.playQueue([A], 0)
    player.cycleSpeed()

    expect(player.speed).toBe(1.25)
    expect(el.playbackRate).toBe(1.25)
  })

  it('close stops playback, drops the queue and clears the media session', () => {
    player.playQueue([A], 0)
    player.close()

    expect(el.pause).toHaveBeenCalled()
    expect(el.removeAttribute).toHaveBeenCalledWith('src')
    expect(player.hasItem).toBe(false)
    expect(session.metadata).toBeNull()
    expect(session.playbackState).toBe('none')
  })
})

describe('Media Session', () => {
  it('registers transport handlers when playback starts', () => {
    player.playQueue([A], 0)
    player.onPlay()

    for (const action of ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto']) {
      expect(handler(action)).toBeTypeOf('function')
    }
    expect(session.playbackState).toBe('playing')
  })

  it('routes seekto through the store, clamped to the length', () => {
    player.playQueue([A], 0)
    loadTrack(100)
    player.onPlay()

    handler('seekto')({ seekTime: 30 })
    expect(el.currentTime).toBe(30)
    handler('seekto')({ seekTime: 500 })
    expect(el.currentTime).toBe(100)
  })
})

describe('completion', () => {
  let progress
  let auth

  beforeEach(() => {
    auth = useAuthStore()
    progress = useProgressStore()
    auth.token = 'token'
    progress.loaded = true
    progress.enrolledTracks = ['track-1']
    progress.markComplete = vi.fn().mockResolvedValue()
  })

  it('marks the lesson complete once at 95% for an enrolled learner', () => {
    player.playQueue([A], 0)
    loadTrack(100)
    player.onPlay()
    el.currentTime = 96
    player.onTime()
    el.currentTime = 97
    player.onTime()

    expect(progress.markComplete).toHaveBeenCalledTimes(1)
    expect(progress.markComplete).toHaveBeenCalledWith('lesson-a')
  })

  it('does nothing for a signed-out visitor', () => {
    auth.token = null
    player.playQueue([A], 0)
    loadTrack(100)
    el.currentTime = 99
    player.onTime()

    expect(progress.markComplete).not.toHaveBeenCalled()
  })

  it('does nothing for a learner who is not enrolled in the track', () => {
    progress.enrolledTracks = []
    player.playQueue([A], 0)
    loadTrack(100)
    el.currentTime = 99
    player.onTime()

    expect(progress.markComplete).not.toHaveBeenCalled()
  })

  it('retries after a failed attempt, the next time the lesson plays', async () => {
    progress.markComplete = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue()
    player.playQueue([A], 0)
    loadTrack(100)
    el.currentTime = 99
    player.onTime()
    await vi.waitFor(() => expect(progress.markComplete).toHaveBeenCalledTimes(1))

    el.currentTime = 99.5
    player.onTime()
    expect(progress.markComplete).toHaveBeenCalledTimes(1)

    player.onPlay()
    el.currentTime = 99.7
    player.onTime()
    await vi.waitFor(() => expect(progress.markComplete).toHaveBeenCalledTimes(2))
  })
})

describe('playAt, exact speeds and queue jumping', () => {
  it('playAt seeks to the requested second after metadata rather than saved resume seconds', () => {
    rememberLessonAudio({ slug: 'lesson-a', title: 'A', url: A.url, position: 42 })
    player.playAt({ ...A, trackTitle: 'Track Title' }, 67)
    loadTrack(100)

    expect(el.currentTime).toBe(67)
    expect(player.position).toBe(67)
  })

  it('setSpeed applies an exact speed, seekBy offsets stiffness, and playIndex switches queue entries', () => {
    player.playQueue([A, B], 0)
    loadTrack(100)
    player.setSpeed(1.5)
    expect(el.playbackRate).toBe(1.5)
    expect(player.speed).toBe(1.5)

    player.position = 20
    el.currentTime = 20
    player.seekBy(15)
    expect(player.position).toBe(35)

    player.playIndex(1)
    expect(player.current.url).toBe(B.url)
    expect(el.src).toBe(B.url)
  })
})
