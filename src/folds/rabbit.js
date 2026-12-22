import { around, dot, flat, side, sub } from './paper.js'

// W and T move about the two outside creases of a rabbit ear. The
// triangle between them stays rigid if their distance is constant.
// The half-angle tangents then have a constant ratio. Solve for it at
// a 90° swing of W. The usual root puts T on the mountain. A petal
// on an already squashed pocket uses the other root (branch = 1).
export function rabbit(i, u, v, w, t, f, branch = -1) {
  const swing = around(i, u, w, 180 * f),
    tilt = around(i, v, t, 180 * f)
  const residual = (x) =>
    dot(sub(swing(flat(w), 0.5), flat(i)), sub(tilt(flat(t), x), flat(i))) - dot(sub(w, i), sub(t, i))
  const A = residual(1),
    C = residual(0),
    B = 2 * residual(0.5) - A - C
  const ratio = (-B + branch * Math.sqrt(B * B - 4 * A * C)) / (2 * A)
  const a = (x) =>
    (2 * Math.atan2(Math.sin((Math.PI * x) / 2), Math.sqrt(ratio) * Math.cos((Math.PI * x) / 2))) / Math.PI
  const z = (x) => 1 - a(1 - x)
  const det = side(i, w, t)
  const motions = [
    null,
    (p, x) => tilt(p, z(x)),
    (p, x) => {
      const r = side(i, p, t) / det,
        h = side(i, w, p) / det
      const W = swing(flat(w), a(x)),
        T = tilt(flat(t), z(x))
      return flat(i).map((n, j) => n + r * (W[j] - n) + h * (T[j] - n))
    },
    (p, x) => swing(p, a(x)),
  ]
  return {
    swing: motions[3],
    motions,
    lines: [u, v, w, t].map((end) => [i, end]),
    motion(q, c) {
      const near = (a, b) => side(i, a, c) * side(i, a, b) > 0
      const inside = (a, b) => near(a, b) && near(b, a)
      q.layer = inside(u, v) ? 0 : inside(v, t) ? 1 : inside(u, w) ? 3 : 2
      return motions[q.layer]
    },
  }
}
