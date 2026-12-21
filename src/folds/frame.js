import { prepare } from '../render.js'
import { mix } from './paper.js'

// Frame the path once, independent of the user's orbit, pan and zoom.
// Keep a steady scale when folding flat or turning edge-on. Track a tip
// only where it would swing outside the interpolated endpoint frames.
export function frameFold(sample) {
  const count = 32
  const start = prepare(sample(0)),
    end = prepare(sample(1))
  const keys = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const { matrix, origin, frame } = prepare(sample(t))
    const anchor = mix(start.origin, end.origin, t)
    const box = mix(start.frame, end.frame, t)
    for (let k = 0; k < 2; k++) {
      const offset = matrix[k].reduce((s, v, j) => s + v * (origin[j] - anchor[j]), 0)
      const center = frame[k] + offset
      const left = Math.min(center - frame[k + 2] / 2, box[k] - box[k + 2] / 2)
      const right = Math.max(center + frame[k + 2] / 2, box[k] + box[k + 2] / 2)
      box[k] = (left + right) / 2
      box[k + 2] = right - left
    }
    return [...anchor, ...box]
  })
  // Soften changes in tracking direction when the furthest point changes.
  const frames = keys.map((key, i) =>
    i === 0 || i === count ? key : mix(key, mix(keys[i - 1], keys[i + 1], 0.5), 0.5),
  )
  return (t) => {
    const i = Math.min(count - 1, Math.floor(t * count))
    const key = mix(frames[i], frames[i + 1], t * count - i)
    return { origin: key.slice(0, 3), frame: key.slice(3) }
  }
}
