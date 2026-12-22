import { O, Y, rotation, rad, cross } from './paper.js'
import { both, view } from './bases.js'

// Each pleat consists of two sectors joined at the spine. Mark the
// bisectors while the model is flat, then fan the pleats apart.
export function sink(p, y0, rank) {
  p.tag('left', ([x]) => x < 0)
  const fan = (direction) => (q) => rotation(O, Y, direction * (q.left ? -1 : 1) * rank(q) * 22.5)
  for (const s of both) p.divide([0, y0], [s, y0 + 1], (q) => q.top)
  p.move(fan(-1), 1.2)
  p.step([-8, 55])
  // Gather the fan into two banks. The point can pass through the
  // gap while the rest of the sheet stays below the rim.
  const ease = (t) => t * t * (3 - 2 * t)
  p.move((q) => {
    const angle = (q.left ? 1 : -1) * 68
    const a = angle * rad
    const C = [Math.cos(a), 0, Math.sin(a)]
    const start = q.left ? 180 - rank(q) * 22.5 : rank(q) * 22.5
    const gather = rotation(O, Y, start - angle)
    const spread = rotation(O, Y, angle - start)
    const point = fan(1)(q)
    return (v, t) => {
      if (t <= 0.25) return gather(v, ease(t * 4))
      if (t >= 0.75) {
        const w = gather(v)
        if (q.top) w[1] = 2 * y0 - w[1]
        return spread(w, ease((t - 0.75) * 4))
      }
      if (!q.top) return gather(v)
      t = 2 * (t - 0.25)
      const [x, y] = point(v)
      const u = Math.abs(x),
        w = y - y0
      const m = Math.min(u, w)
      const theta = Math.PI * ease(t)
      const D = [Math.sin(theta), Math.cos(theta), 0]
      // C runs along the rim and D along the turning spine. A point
      // one unit along each axis has to stay sqrt(2) from the pivot
      // and have dot product 1 with both C and D. The cross product
      // selects the solution on the original side of the bisector.
      const k = C[0] * D[0]
      const N = cross(C, D)
      const scale = Math.sign(a) * Math.sqrt((2 * k) / (1 - k))
      const diagonal = D.map((v, i) => (v + C[i] + N[i] * scale) / (1 + k))
      return D.map((v, i) => (i === 1 ? y0 : 0) + v * (w - m) + C[i] * (u - m) + m * diagonal[i])
    }
  }, 2.9)
  p.move(fan(1), 1.25, (ps) =>
    [...ps.filter((q) => !q.top), ...ps.filter((q) => q.top).reverse()].sort((a, b) => stack(a) - stack(b)),
  )
  function stack(q) {
    return rank(q) - (q.top ? 0.5 * Math.sign(rank(q)) : 0)
  }
  p.step(view)
}
