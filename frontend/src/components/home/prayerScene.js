// The praying scene, ported from the design pack. Postures, their order and timing are fixed: do not change them.
// Prayer order: 0 Fajr, 1 Dhuhr, 2 Asr, 3 Maghrib, 4 Isha.

// [ankle, knee, hip, shoulder, head, elbow, wrist, fingertips, head tilt, shin width, hem width, hem roundness]
const POSES = {
  stand: [[0, -14], [1, -90], [-1, -168], [3, -258], [14, -300], [-15, -208], [13, -213], [27, -218], 14, 26, 29, 0.1],
  takbir: [[0, -14], [1, -90], [-1, -168], [2, -258], [10, -301], [24, -222], [30, -266], [32, -284], 2, 26, 29, 0.1],
  rise: [[0, -14], [1, -90], [-1, -168], [3, -258], [13, -300], [-8, -206], [2, -162], [5, -146], 10, 26, 29, 0.1],
  ruku: [[0, -14], [-9, -89], [-21, -166], [68, -176], [109, -170], [46, -128], [20, -97], [12, -83], 78, 25, 28, 0.1],
  squat: [[0, -14], [52, -70], [8, -134], [58, -208], [84, -243], [66, -156], [82, -112], [87, -97], 34, 23, 24, 0.5],
  kneel: [[-2, -13], [76, -17], [62, -94], [98, -177], [124, -211], [106, -126], [122, -84], [127, -69], 40, 16, 13, 1],
  sujud: [[-2, -13], [76, -17], [60, -93], [141, -52], [179, -27], [122, -30], [154, -10], [171, -5], 112, 16, 13, 1],
  sit: [[-2, -13], [74, -19], [6, -44], [14, -134], [24, -176], [3, -88], [40, -57], [57, -47], 13, 16, 13, 1],
}

// [name, how long the movement takes, how long he stays still], in milliseconds
const STEPS = [['up', 1900, 200], ['takbir', 700, 350], ['stand', 750, 2300], ['ruku', 1200, 1500], ['rise', 1000, 800], ['sujud', 1800, 1700], ['sit', 1050, 1150], ['sujud', 1000, 1700]]
const LAP = STEPS.reduce((n, s) => n + s[1] + s[2], 0)

const SKIES = [
  { far: '#5A5497', mosque: '#363878', win: '#FFD27A', wall: '#2B2E6B', open: '#1F2257', palm: '#161941', floor: '#1A1D4B', robe: '#DDE1F5', robe2: '#99A2D0', sleeve: '#E9ECFA', sleeve2: '#8A94C6', line: '#A9B2DA', stars: 0.55, cloud: 0.12, sun: 0, sunx: 50, suny: 88, moon: 0 },
  { far: '#78B1D3', mosque: '#4C8CB6', win: '#2C6791', wall: '#3F7DA8', open: '#2E6890', palm: '#1E6350', floor: '#C6B27E', robe: '#FBFCFE', robe2: '#C5D3E6', sleeve: '#FFFFFF', sleeve2: '#B3C5DC', line: '#D3DEEC', stars: 0, cloud: 0.6, sun: 1, sunx: 59, suny: 17, moon: 0 },
  { far: '#8FB0A2', mosque: '#54888C', win: '#3A6D74', wall: '#457A82', open: '#33646E', palm: '#285A46', floor: '#C7A564', robe: '#FFF9EC', robe2: '#D9CDB6', sleeve: '#FFFDF6', sleeve2: '#CDBE9F', line: '#E3D8C2', stars: 0, cloud: 0.5, sun: 1, sunx: 57, suny: 47, moon: 0 },
  { far: '#A5486B', mosque: '#642858', win: '#FFC96B', wall: '#552150', open: '#401844', palm: '#280F35', floor: '#3C1642', robe: '#FBE3DA', robe2: '#CE9CA8', sleeve: '#FFEDE4', sleeve2: '#C08A9C', line: '#DDB4B8', stars: 0.3, cloud: 0.22, sun: 0, sunx: 56, suny: 96, moon: 0 },
  { far: '#263873', mosque: '#15245A', win: '#FDB93F', wall: '#111E4E', open: '#0A1540', palm: '#060E2C', floor: '#0B1539', robe: '#C9D3EE', robe2: '#7F8EBE', sleeve: '#D8E0F4', sleeve2: '#7282B5', line: '#93A1CC', stars: 1, cloud: 0, sun: 0, sunx: 56, suny: 110, moon: 1 },
]
const COLOURS = ['far', 'mosque', 'win', 'wall', 'open', 'palm', 'floor', 'robe', 'robe2', 'sleeve', 'sleeve2', 'line']

function chain(p) {
  const polar = (a, b) => [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]
  const [an, kn, hip, sh, hd, el, wr, tip, tilt, shin, hem, round] = p
  return [an[0], an[1], ...polar(an, kn), ...polar(kn, hip), ...polar(hip, sh), ...polar(sh, hd), ...polar(sh, el), ...polar(el, wr), ...polar(wr, tip), tilt, shin, hem, round]
}

// Glide through a list of poses with one smooth curve; u runs from 0 to 1.
function glide(list, u) {
  const n = list.length - 1
  const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
  const at = Math.min(n - 1e-6, e * n)
  const i = Math.floor(at)
  const t = at - i
  const pick = (k) => list[Math.max(0, Math.min(n, k))]
  const angle = (j) => j >= 3 && j <= 15 && j % 2 === 1
  return list[0].map((_, j) => {
    const near = (v, ref) => (angle(j) ? v - 2 * Math.PI * Math.round((v - ref) / (2 * Math.PI)) : v)
    const b = pick(i)[j]
    const a = near(pick(i - 1)[j], b)
    const c = near(pick(i + 1)[j], b)
    const d = near(pick(i + 2)[j], c)
    const m1 = i === 0 ? 0 : (c - a) / 2
    const m2 = i + 1 >= n ? 0 : (d - b) / 2
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c + (t3 - t2) * m2
  })
}

// Turn a pose into the path data for each drawn part.
function figure(c) {
  const go = (p, l, a) => [p[0] + l * Math.cos(a), p[1] + l * Math.sin(a)]
  const an = [c[0], c[1]]
  const kn = go(an, c[2], c[3])
  const hip = go(kn, c[4], c[5])
  const sh = go(hip, c[6], c[7])
  const hd = go(sh, c[8], c[9])
  const el = go(sh, c[10], c[11])
  const wr = go(el, c[12], c[13])
  const tip = go(wr, c[14], c[15])
  const tilt = c[16]
  const f = (n) => n.toFixed(1)
  // a soft tube from a to b; ends can be round (1) or nearly flat (0.1)
  const tube = (a, b, ra, rb, ea = 1, eb = 1) => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    const nx = -Math.sin(ang)
    const ny = Math.cos(ang)
    const deg = f((ang * 180) / Math.PI)
    const p = (q, r) => f(q[0] + nx * r) + ' ' + f(q[1] + ny * r)
    return 'M' + p(a, -ra) + 'L' + p(b, -rb) + 'A' + f(rb * eb) + ' ' + f(rb) + ' ' + deg + ' 0 1 ' + p(b, rb) + 'L' + p(a, ra) + 'A' + f(ra * ea) + ' ' + f(ra) + ' ' + deg + ' 0 1 ' + p(a, -ra) + 'Z'
  }
  const move = (p, x, y) => [p[0] + x, p[1] + y]
  const shin = c[17]
  const hem = c[18]
  const round = c[19]
  const belly = [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2]
  const low = go(kn, c[2] - (round < 0.9 ? 2 : 0), c[3] + Math.PI)
  const body = (s, x, y) => {
    const h = move(hip, x, y)
    const k = move(kn, x, y)
    const g = move(sh, x, y)
    const b = move(belly, x, y)
    const l = move(low, x, y * 0.3)
    return tube(g, b, 21 - s, 25 - s) + tube(b, h, 25 - s, 28 - s) + tube(h, k, 28 - s, shin - s) + tube(k, l, shin - s, hem - s, 1, round)
  }
  const sleeve = (s, x, y) => tube(move(sh, x, y), move(el, x, y), 14 - s, 13 - s) + tube(move(el, x, y), move(wr, x, y), 13 - s, 13 - s, 1, 0.25)
  const fold = (p, x, y) => f(p[0] + x) + ' ' + f(p[1] + y)
  // foot: flat when standing, toes tucked when kneeling
  const flat = 1 - Math.min(1, Math.max(0, (round - 0.1) / 0.9))
  const heel = [an[0] - 9 * flat - 4 * (1 - flat), -7]
  const toe = [an[0] + 31 * flat - 13 * (1 - flat), -5 * flat - 3 * (1 - flat)]
  return {
    shade: body(0, 0, 0),
    light: body(5, -2.5, -1.5),
    sleeveShade: sleeve(-1.2, 0, 0),
    sleeve: sleeve(1.8, -1.2, -1),
    far: tube(move(sh, 5, 1), move(el, 6, 1), 13, 12) + tube(move(el, 6, 1), move(wr, 6, 0), 12, 12, 1, 0.25),
    farHand: tube(move(wr, 6, -1), move(tip, 5, -2), 6, 4.6),
    hand: tube(wr, tip, 6.6, 5),
    folds: 'M' + fold(hip, 9, 8) + 'Q' + fold(kn, 7, 0) + ' ' + fold(low, 5, -8) + 'M' + fold(hip, -7, 14) + 'Q' + fold(kn, -5, 0) + ' ' + fold(low, -8, -8),
    neck: tube(go(sh, 8, c[9]), go(sh, c[8] - 12, c[9]), 10.5, 10),
    collar: tube(go(sh, 9, c[9]), go(sh, 19, c[9]), 14, 12.5, 1, 0.2),
    foot: tube(heel, toe, 7, 5) + tube(an, [an[0] * 1, -9], 7, 7),
    head: 'translate(' + f(hd[0]) + ' ' + f(hd[1]) + ') rotate(' + f(tilt) + ')',
  }
}

/**
 * One unhurried rak'ah for each prayer, then the sky moves on to the next.
 * Runs only while on screen, in a visible tab and not paused; stop() releases everything.
 */
export function createPrayerScene(el, { first = 0, onPosture, onMoving, onPrayer, onProgress }) {
  const parts = Array.from(el.querySelectorAll('.m-part'))
  const pose = Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, chain(p)]))
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  let scene = first
  let moving = !reduce.matches
  let seen = true
  let raf = 0
  let now = pose.rise
  let step = null

  const paintMan = (c) => {
    const f = figure(c)
    parts.forEach((n) => {
      const k = n.getAttribute('data-part')
      n.setAttribute(k === 'head' ? 'transform' : 'd', f[k])
    })
  }
  const paintSky = (i) => {
    const s = SKIES[i]
    el.setAttribute('data-time', i)
    COLOURS.forEach((k) => el.style.setProperty('--' + k, s[k]))
    el.querySelectorAll('.sky').forEach((d, k) => { d.style.opacity = k === i ? 1 : 0 })
    el.querySelector('.stars').style.opacity = s.stars
    el.querySelector('.clouds').style.opacity = s.cloud
    const sun = el.querySelector('.sun').style
    sun.opacity = s.sun
    sun.left = s.sunx + '%'
    sun.top = s.suny + '%'
    const moon = el.querySelector('.moon').style
    moon.opacity = s.moon
    moon.transform = s.moon ? 'none' : ''
  }
  const beginStep = (i) => {
    const low = now[1] + now[2] * Math.sin(now[3]) + now[4] * Math.sin(now[5]) > -125
    const via = { up: low ? [pose.kneel, pose.squat, pose.rise] : [pose.rise], sujud: now === pose.sit ? [pose.sujud] : [pose.squat, pose.kneel, pose.sujud] }
    const name = STEPS[i][0]
    step = { i, at: 0, path: [now, ...(via[name] || [pose[name]])] }
    onPosture?.(name)
  }
  const showPrayer = (i) => {
    scene = i
    paintSky(i)
    onPrayer?.(i)
    onProgress?.(i, 0)
  }

  const halt = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }
  const run = () => {
    const go = moving && seen && !document.hidden
    el.classList.toggle('paused', !go)
    if (!go) return halt()
    if (raf) return
    let last = performance.now()
    const tick = (time) => {
      const [, move, hold] = STEPS[step.i]
      step.at += Math.min(48, Math.max(0, time - last))
      last = time
      const end = step.path[step.path.length - 1]
      now = step.at < move ? glide(step.path, step.at / move) : end
      paintMan(now)
      const before = STEPS.slice(0, step.i).reduce((n, s) => n + s[1] + s[2], 0)
      onProgress?.(scene, (before + Math.min(step.at, move + hold)) / LAP)
      if (step.at >= move + hold) {
        now = end
        const next = (step.i + 1) % STEPS.length
        if (next === 0) showPrayer((scene + 1) % 5)
        beginStep(next)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  const setMoving = (value) => {
    moving = value
    onMoving?.(moving)
    run()
  }
  const standStill = () => {
    now = pose.stand
    paintMan(now)
    onPosture?.('stand')
  }

  const onReduce = () => { if (reduce.matches) { setMoving(false); standStill() } }
  document.addEventListener('visibilitychange', run)
  reduce.addEventListener?.('change', onReduce)
  const watch = window.IntersectionObserver
    ? new IntersectionObserver((list) => {
      seen = list[list.length - 1].isIntersecting
      run()
    })
    : null
  watch?.observe(el)

  paintSky(scene)
  beginStep(1)
  paintMan(pose.stand)
  if (!moving) onPosture?.('stand')
  setMoving(moving)

  return {
    pick(i) {
      showPrayer(i)
      beginStep(0)
      if (!moving) {
        standStill()
        onProgress?.(i, 1)
      }
    },
    toggle: () => setMoving(!moving),
    stop() {
      halt()
      watch?.disconnect()
      document.removeEventListener('visibilitychange', run)
      reduce.removeEventListener?.('change', onReduce)
    },
  }
}
