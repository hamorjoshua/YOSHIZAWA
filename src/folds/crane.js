import { Paper, O, rotation, horizontal, vertical, side, rad } from './paper.js'
const w = 0.5,
  d = 1 - Math.SQRT1_2
const bottom = [0, -1]
const signs = [-1, 1]

// Eight 45° sectors share the center of the square. Keep the two
// outer diamonds flat while the other two corners tuck between them.
export function collapse([x, y], t) {
  const alpha = (Math.PI * (1 - t)) / 2
  const c = Math.cos(alpha),
    s = Math.sin(alpha)
  const cosBeta = (2 * c) / (1 + c * c),
    sinBeta = (s * s) / (1 + c * c)
  const u = Math.min(Math.abs(x), Math.abs(y))
  const px = Math.sign(x) * (u + (Math.abs(x) - u) * sinBeta)
  const py = -Math.abs(y) * c - (Math.abs(x) - u) * cosBeta
  const pz = -y * s
  return [px, py * c - pz * s, py * s + pz * c]
}

export const cheek = (s) => [s * d, -d]
const outer = (s, c) => side(bottom, cheek(s), c) * s < 0
// Petal fold. B is the open corner, P the end of the horizontal
// crease. The two triangles on either side of PR share R. Solve for
// R by keeping its distances to P and both copies of B constant.
export function petal(s, front, face) {
  const P = cheek(s),
    R = [w * s, -w],
    B = bottom
  const det = side(P, R, B),
    k = (1 - d) / d
  return (p, t) => {
    const a = side(P, p, B) / det,
      b = side(P, R, p) / det
    const c = Math.cos((t * Math.PI) / 2),
      h = Math.sin((t * Math.PI) / 2)
    const r = (2 * d * k * c) / (1 + k * k * c * c)
    const y = -r * c,
      x = s * (-d - k * y),
      z = face * r * h
    const angle = front ? Math.PI * t : 0
    return [
      P[0] + a * x - b * s * d,
      P[1] + a * y - b * (1 - d) * Math.cos(angle),
      a * z + b * (1 - d) * face * Math.sin(angle),
    ]
  }
}
export function lift(p, face, pause) {
  const near = (q) => q.face === face
  for (const s of signs) p.divide(bottom, cheek(s), near)
  p.divide(...horizontal(-d), (q) => near(q) && q.outside)
  const hinge = rotation(...horizontal(-d), -180 * face)
  const motion = (q, c) => {
    if (!near(q)) return
    const s = Math.sign(c[0])
    if (q.outside && c[1] < -d) q.wing = true
    if (outer(s, c)) {
      q.sideFlap = true
      return petal(s, q.outside, face)
    }
    if (q.outside && c[1] < -d) return hinge
  }
  const order = (ps) => {
    // Each petal lands on the outside of its own face. Keep its side
    // triangles in landing order when all three layers are flush.
    function rank(q) {
      const layer = q.wing ? 4 : q.outside ? 3 : 1
      return q.face * (layer + (q.sideFlap ? 1 : 0))
    }
    return ps.sort((a, b) => rank(a) - rank(b))
  }
  if (pause) p.moveThrough(motion, order, pause)
  else p.move(motion, 1.5, order)
}
const view = [-14, 16]
export function squareBase(twoTone = false) {
  const p = new Paper(twoTone)
  p.mark(...horizontal(0), [0, 1])
  p.mark(...vertical(0), [1, 0])
  p.step(view, [
    [
      [-1, 0],
      [1, 0],
    ],
    [
      [0, -1],
      [0, 1],
    ],
  ])
  p.mark(O, [1, 1], [0, 1], -170)
  p.mark(O, [-1, 1], [0, 1], -170)
  p.step(view, [
    [
      [-0.5, -0.5],
      [0.5, 0.5],
    ],
    [
      [-0.5, 0.5],
      [0.5, -0.5],
    ],
  ])
  p.tag('outside', ([x, y]) => Math.abs(y) > Math.abs(x))
  p.move(
    (q, [x, y]) => {
      q.s = Math.sign(x)
      q.face = y < 0 ? 1 : -1
      return collapse
    },
    1.7,
    (ps) => ps.sort((a, b) => a.face * (a.outside ? 2 : 1) - b.face * (b.outside ? 2 : 1)),
  )
  p.step([-15, 21])
  return p
}

export function birdBase() {
  const p = squareBase()
  for (const s of signs) p.fold(bottom, cheek(s), [s, -w], 180, (q) => q.face === 1, 0.85, 'flap' + s)
  p.step([-14, 14])
  p.mark(...horizontal(-d), O, 171)
  for (const s of signs) p.fold(bottom, cheek(s), O, 180, (q) => q['flap' + s], 0.42)
  p.step(view, [[cheek(-1), cheek(1)]])
  lift(p, 1)
  p.step([-21, 21])
  lift(p, -1)
  p.step(view)
  return p
}

export function crane() {
  const p = birdBase()
  for (const face of signs)
    for (const s of signs)
      p.fold(bottom, [s * Math.tan(11.25 * rad), 0], cheek(s), 180 * face, (q) => q.face === face, 0.7)
  p.step([-15, 14])
  // The two tips touch in space but belong to opposite corners of
  // the sheet. Their material labels keep the neighboring leg still.
  p.tag('left', ([x]) => x < 0)
  const pivot = [0, -0.345]
  for (const s of signs) {
    const tip = (q) => !q.outside && !!q.left === s < 0
    p.fold(pivot, [s, pivot[1] - (s < 0 ? 0.29 : 0.435)], bottom, 180, tip, 1, s < 0 ? 'neck' : 'tail')
  }
  p.step([-18, 18])
  const beak = [-0.25, 0.05]
  p.fold(beak, [-0.5, 0.138], [-0.35, 0.21], -180, (q) => q.neck)
  p.step([-20, 14])
  // Hinge above the folded neck so the wings can clear it on both sides.
  const line = horizontal(-0.04)
  p.divide(...line, (q) => q.wing)
  p.tag('spread', ([x, y], q) => q.wing && y > -0.04)
  p.move((q) => (q.spread ? rotation(...line, 78 * q.face) : null))
  p.step([-34, 31])
  p.move((q) => (q.spread ? rotation(...line, 13 * q.face) : null))
  p.step([-31, 25])
  return p
}
