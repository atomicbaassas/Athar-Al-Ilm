// Branded square artwork served locally (no third-party request, works offline for Media Session cards).
export const MEDIA_ARTWORK = [
  { src: '/icons/player-artwork-96.png', sizes: '96x96', type: 'image/png' },
  { src: '/icons/player-artwork-192.png', sizes: '192x192', type: 'image/png' },
  { src: '/icons/player-artwork-256.png', sizes: '256x256', type: 'image/png' },
  { src: '/icons/player-artwork-512.png', sizes: '512x512', type: 'image/png' },
]

/** Keep lock-screen scrubber, elapsed time and duration in sync with the live <audio>. */
export function setPositionStateSafe(session, { position = 0, duration = 0, playbackRate = 1 } = {}) {
  if (!session || typeof session.setPositionState !== 'function') return
  const total = Number(duration)
  const rate = Number(playbackRate)
  const pos = Number(position)
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(pos)) return
  try {
    session.setPositionState({
      duration: total,
      playbackRate: Number.isFinite(rate) && rate > 0 ? rate : 1,
      position: Math.min(Math.max(0, pos), total),
    })
  } catch {
    /* browser rejected a transient position race */
  }
}
