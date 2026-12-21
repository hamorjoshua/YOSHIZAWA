import { around, vertical, rad } from './paper.js'
import { start, left, right, up, down, b, both, view, shoulder, axis } from './bases.js'

export function fish() {
  const p = start(true, 0)
  const lines = both.map((s) => [right, [0, s * b]])
  for (const s of both) p.mark(right, [0, s * b], shoulder(s))
  p.step(view, lines)
  // Reverse the two shoulders one at a time. Pause the lower
  // pocket partway through, as in the intermediate drawing.
  p.fold(...lines[1], up, 180, undefined, 1, 'pocket')
  p.fold(...lines[0], down, 103, undefined, 0.55, 'lower')
  p.step([18, 22])
  p.move((q) => (q.lower ? around(...lines[0], down, 77) : null))
  p.step(view)
  p.fold(...vertical(0), left, -180, undefined, 1, 'under')
  p.step([16, 15])
  p.fold(left, right, down, -180, undefined, 1, 'far')
  p.step(view)
  // Reflect the top corner onto the base directly below the point
  // where the crease meets the sloping back.
  const x = b / (1 / Math.cos(22.5 * rad) + b)
  const corner = [x, b * (1 - x)],
    chin = [0, corner[1] - x * Math.tan(33.75 * rad)]
  const snout = [chin, corner],
    low = [chin, [chin[1] / Math.tan(28.125 * rad), 0]]
  p.fold(...snout, up, 180, (q) => !q.far, 1, 'snout')
  p.step([12, 16])
  p.fold(...low, down, 180, undefined, 1, 'chin')
  p.step(view)
  p.fold(...low, up, 180, (q) => q.chin)
  p.fold(...snout, down, 180, (q) => q.snout)
  p.step([12, 14], [snout, low])
  p.fold(...low, down, -102, undefined, 1, 'tuck')
  p.step([20, -22])
  p.move((q) => (q.tuck ? around(...low, down, -78) : null))
  p.step(view)
  p.fold(...snout, up, 138, (q) => !q.far, 1, 'front')
  p.step([-16, 20])
  p.move((q) => (q.front ? around(...snout, up, 42) : null))
  p.step([-35, 42])
  p.fold(...snout, up, -180, (q) => q.far)
  p.step(view)
  const tail = axis([0.78, 0], 45)
  p.fold(...tail, right, 180, undefined, 1, 'tail')
  p.step(view)
  p.fold(...tail, up, 180, (q) => q.tail && q.under)
  const fin = [
    [0.288, 0],
    [b, 0.17],
  ]
  for (const s of both)
    p.fold(...fin, right, s * 180, (q) => q.kite && !q.under && !!q.far === s < 0, 0.6, 'fin')
  p.step([20, 18])
  p.move((q) => (q.fin ? around(...fin, up, q.far ? -27 : 27) : null))
  p.step(view)
  return p
}
