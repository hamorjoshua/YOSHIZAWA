import { Paper, O, X, rotation, horizontal, vertical, spin, side, around, middle, flat } from './paper.js'
import { both, view, up, down, left, right, axis, b } from './bases.js'

export function seatedLady() {
  const p = new Paper(true, [
    [-1.5, -1],
    [1.5, -1],
    [1.5, 1],
    [-1.5, 1],
  ])
  for (const k of [1, b]) {
    const creases = []
    for (const s of both)
      for (const t of both) {
        const line = [
          [s * 1.5, t],
          [-s * 0.5, t * (1 - 2 * k)],
        ]
        p.mark(...line, [0, t], 150)
        creases.push(k === 1 ? line : [line[0], [s * 0.25, t * (1 - 1.25 * k)]])
      }
    p.step(view, creases)
  }
  for (const s of both) {
    for (const t of both)
      p.fold(
        [s * 1.5, t * (1 - 2 * b)],
        [-s * 0.5, t],
        [s * 1.5, t],
        180,
        undefined,
        1,
        'corner' + s + ',' + t,
      )
    p.step(view)
  }
  p.fold(...vertical(-0.5), left, 180, undefined, 1, 'side')
  p.step(view)
  p.fold(...vertical(0), right, -180, undefined, 1, 'behind')
  p.step(view)
  p.fold(...vertical(-0.5), left, -180, undefined, 1, 'rear')
  p.turn(spin(90))
  p.step(view)
  spread(p)
  tuck(p)
  p.step(view)
  for (const s of both) p.fold([-a, -0.5], [b, 0.5], up, s * 180, (q) => q.wing && q.s === s, 1, 'lap')
  p.step(view)
  swivel(p)
  const G = [1 - 2 * b, -0.5 + 1 - 2 * b]
  for (const s of both)
    p.fold(...axis(G, 78.75), T, 180 * s, (q) => q.s === s && q.lap && (!q.swivel || q.gusset), 1, 'hand')
  p.step(view)
  finish(p)
  return p
}
const a = 1 - b
// Open the layers in reverse order to expose all four trapped corners.
// Keeping the precreases lets us close the pleat and tuck the sides
// together rather than sliding the inner layers through the outer ones.
function spread(p) {
  p.fold(...horizontal(-0.5), up, -180, (q) => q.rear)
  p.fold(...horizontal(0), down, -180, (q) => q.behind)
  p.fold(...horizontal(-0.5), up, 180, (q) => q.side)
  for (const s of [1, -1])
    for (const t of [1, -1]) {
      const line = [
        [-t * (1 - 2 * b), s * 1.5],
        [-t, -s * 0.5],
      ]
      p.fold(...line, O, 180, (q) => q['corner' + s + ',' + t])
    }
  p.divide(...horizontal(0))
  for (const q of p.panels) q.s = -Math.sign(middle(q.points)[1])
  for (const s of both) p.divide(...horizontal(s * 0.5))
  p.tag('wing', ([x, y]) => Math.abs(y) > 0.5)
}
// Each dart spans the center pleat and one outer flap. As the pleat
// closes by 2d, its two halves tilt by d in opposite directions.
// The shared horizontal edge U swings so that its projection on each
// sloping hinge stays constant: tan(phi/2) = -sin(d) / tan(22.5°).
function tuck(p) {
  for (const s of both)
    for (const t of both) {
      const line = [
        [t * a, s * 0.5],
        [t * (a + b / 2), 0],
      ]
      const f = (q) => s === -q.s && !q.wing
      p.divide(...line, f)
      const other = [line[0], [t, s * 1.5]]
      p.divide(...other, (q) => q.s === -s && q.wing)
      p.tag('dart', (v, q) => q.s === -s && q.wing && side(...other, v) * s * t < 0)
      p.tag('dart', (v, q) => f(q) && side(...line, v) * s * t > 0)
    }
  p.moveThrough(
    (q, [x]) => {
      const s = -q.s
      const t = Math.sign(x)
      const open = rotation(O, X, -s * 90)
      if (!q.dart) {
        const lift = rotation(...horizontal(s * 0.5), s * 180)
        return (v, r) => spinView(open(q.wing ? lift(v, r) : v, r), r)
      }
      const tip = [t * (a + b / 2), 0, 0]
      return (v, r) => {
        const d = (r * Math.PI) / 2
        const phi = -2 * Math.atan2(Math.sin(d), b)
        const U = [t * Math.cos(phi), 0, -Math.sin(phi)]
        const V = [t * b * (Math.cos(phi) - 1), s * Math.cos(d), -Math.sin(d) - b * Math.sin(phi)]
        if (q.wing) {
          const A = open([t * a, s * 0.5, 0], r)
          const B = [t * b * (1 - Math.cos(phi)), s * Math.cos(d), Math.sin(d) + b * Math.sin(phi)]
          return spinView(
            A.map((z, j) => z + (v[0] - t * a) * t * U[j] + (v[1] * s - 0.5) * B[j]),
            r,
          )
        }
        return spinView(
          tip.map((z, j) => z + (v[0] - tip[0]) * t * U[j] + v[1] * s * V[j]),
          r,
        )
      }
    },
    (ps) => {
      const rank = (q) => q.s * (q.dart ? (q.wing ? 3 : 2) : q.wing ? 4 : 1)
      return ps.sort((a, b) => rank(a) - rank(b))
    },
    { view, at: 0.53 },
  )
}
const spinView = rotation(O, X, -90)
const C = [1, 0.5],
  P = [0, 0.5 - b],
  T = [b, -0.5 - b]
// The flap between the two turning triangles pivots about P.
// Its diagonals H and G must stay perpendicular. Solving H·G = 0
// gives a constant ratio between the half-angle tangents.
function swivel(p) {
  const line = [P, C]
  for (const s of both) p.mark(...line, up, s * 95, (q) => q.wing && q.s === s)
  p.step(view, [line])
  p.divide(P, T, (q) => q.lap)
  const J = axis(P, -45)
  p.divide(...J, (q) => q.lap)
  p.move(
    (q, v) => {
      if (!q.wing) return
      if (!q.lap && side(...line, v) <= 0) return
      if (q.lap && side(P, T, v) <= 0) return
      q.swivel = true
      if (!q.lap) return around(...line, up, q.s * 180)
      const far = side(...J, v) < 0
      q.gusset = far
      const lift = rotation(P, C, q.s * 180)
      const turn = rotation(P, T, q.s * 180)
      return (v, t) => {
        const d = Math.PI * t
        const beta = 2 * Math.atan((b + Math.hypot(1, b)) * Math.tan(d / 2))
        if (far) return turn(v, beta / Math.PI)
        const x = v[0],
          y = v[1] - P[1]
        const H = lift([1, P[1] + 1, 0], t)
        const G = turn([1, P[1] - 1, 0], beta / Math.PI)
        return flat(P).map((z, i) => z + ((H[i] - z) * (x + y)) / 2 + ((G[i] - z) * (x - y)) / 2)
      }
    },
    2,
    (ps) => {
      const rank = (q) => q.s * (!q.swivel ? 0 : q.gusset ? 2 : q.lap ? 3 : 1)
      return ps.sort((a, b) => rank(a) - rank(b))
    },
  )
  p.step(view)
}
function finish(p) {
  const inside = [-0.277, -0.777]
  for (const s of both)
    p.fold(...axis([0.083, -0.787], -27), inside, s * 180, (q) => q.s === s && q.hand, 1, 'cuff')
  p.step(view)
  for (const s of both) p.fold(...axis([-0.14, -0.64], -22), up, s * 180, (q) => q.s === s && q.cuff)
  p.step(view)
  for (const s of both) p.fold(...axis([0.725, 0.15], 89), C, 180 * s, (q) => q.s === s && q.wing)
  p.step(view)
  // Tuck the rear point before lifting the sleeves so the seat clears both layers.
  p.fold(...axis(P, -15), up, -180, (q) => q.s === -1 && q.wing && (!q.lap || q.swivel))
  for (const s of both) p.fold(...axis([a, -0.5], -11.25), down, 180 * s, (q) => q.s === s)
  p.fold(P, [a, -0.5], right, -180, (q) => !(q.wing && q.s === 1))
  p.fold(...axis([0.463, 0.511], -46), right, 180)
  p.step(view)
  // Compensate for the slope of the back as the figure sits up.
  p.turn(spin(-78.75), 1)
  p.step(view)
}
