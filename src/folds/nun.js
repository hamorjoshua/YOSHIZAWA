import {
  Paper,
  rotation,
  horizontal,
  vertical,
  side,
  around,
  rad,
  middle,
  flat,
  dot,
  cross,
  sub,
} from './paper.js'
import { both, view, up, down, left, right, axis, b } from './bases.js'
const low = -27 / 17
const top = [0, 0.5]
const pleat = 0.025
const crown = top[1] - 2 * pleat

export function nun() {
  const p = new Paper(true, [
    [-1, low],
    [1, low],
    [1, 1],
    [-1, 1],
  ])
  p.mark(...vertical(0), right)
  p.step(view, [
    [
      [0, 1],
      [0, low],
    ],
  ])
  const line = [
    [-1, 1],
    [1, -1],
  ]
  p.mark(...line, down)
  p.step(view, [line])
  p.fold(...horizontal(0.5), up, 180, undefined, 1, 'cap')
  p.step(view)
  p.fold(...horizontal(1 / 12), down, 180, (q) => q.cap)
  p.step(view)
  for (const s of both) p.fold(top, [s, -0.5], [s, 0.5], -180, undefined, 1, 'corner')
  p.step(view)
  narrow(p)
  p.step(view)
  const waist = -0.555
  const hem = [0, low]
  p.fold(...horizontal(waist), up, 180, undefined, 1, 'bodice')
  p.fold(...horizontal(waist - pleat), down, 180, (q) => q.bodice)
  for (const s of both) p.fold(hem, [s, low + b], [s, low], 180, undefined, 1, 'toe')
  p.step(view)
  release(p)
  for (const s of both)
    p.fold(...axis(hem, s > 0 ? 33.75 : 146.25), up, 180, (q) => (q.toe || q.lower) && q.s === s)
  p.step(view)
  // The raw corners just clear the foot creases. Turn the excess up
  // against the hem before closing the two halves.
  for (const s of both) p.fold(hem, [s, low + b], [0, low - 1], 180, (q) => q.toe && q.s === s, 0.55)
  close(p)
  p.step(view)
  const seat = [-0.48, -0.655]
  p.fold(...horizontal(seat[1]), down, 180, undefined, 1, 'skirt')
  p.fold(...axis(seat, 11.25), up, 180, (q) => q.skirt)
  p.step(view)
  for (const s of both)
    p.fold(
      [-0.405, -0.55],
      [0, 0.145],
      [0, -0.55],
      s * 180,
      (q) => q.s === s && q.corner && !q.flank,
      1,
      'arm',
    )
  p.step(view)
  for (const s of both) {
    const elbow = [-0.431, -0.522]
    p.fold(...axis(elbow, 80), left, s * 180, (q) => q.arm && q.s === s, 1, 'hand')
    p.fold(...axis(elbow, 75), right, s * 180, (q) => q.hand && q.s === s)
  }
  p.step(view)
  const neck = [0.01, 0.055]
  p.fold(...axis(neck, 11), up, 180, undefined, 1, 'hood')
  p.fold(...axis(neck, 20), down, 180, (q) => q.hood)
  p.step(view)
  return p
}
const angle = Math.PI / 8,
  c = Math.cos(angle),
  h = Math.sin(angle)
const edgeX = (0.5 - low) * h * c
const heel = (s) => [s * edgeX, low + edgeX * b]
// The new crease reaches the free edge where it meets the angle
// bisector used to narrow the foot in the next step.
const meetX = (0.5 - Math.SQRT2 - low) / (1 + Math.tan(33.75 * rad))
const turnAngle = Math.atan2(heel(1)[1] - (0.5 - Math.SQRT2 - meetX), edgeX - meetX) / rad
const lean = 2.6
// Resolve the pocket in an orthonormal frame along the hem at each heel.
const basis = (s) => [
  [-s * c, -h, 0],
  [-s * h, c, 0],
  [0, 0, 1],
]
function release(p) {
  const c = Math.cos(angle - turnAngle * rad),
    h = Math.sin(angle - turnAngle * rad)
  for (const q of p.panels) q.s = Math.sign(middle(q.points)[0])
  for (const s of both) {
    const pick = (q) => q.flank && q.s === s
    const E = axis(heel(s), s === 1 ? 180 + turnAngle : -turnAngle)
    const D = axis(heel(s), s === 1 ? 135 - turnAngle : 45 + turnAngle)
    p.divide(...E, (q) => pick(q) && !q.toe)
    p.divide(...D, (q) => pick(q) && q.toe)
    p.tag('lower', (v, q) => pick(q) && !q.toe && side(...E, v) * s > 0)
    p.tag('inner', (v, q) => pick(q) && q.toe && side(...D, v) * s > 0)
  }
  const rank = (q) => (q.toe ? (q.inner ? 2 : q.flank ? 3 : 4) : q.lower ? 1 : 0)
  const lift = (q) => around([0, low], heel(q.s), up, lean / rad)
  p.move((q) => (q.toe ? lift(q) : null))
  p.step(view)
  p.move(
    (q) => {
      if (!q.toe && !q.lower) return
      const P = flat(heel(q.s))
      const [X, Y, Z] = basis(q.s)
      const untilt = around([0, low], P, up, -lean / rad)
      return (v, t) => {
        const a = t * Math.PI
        const d = lean * Math.cos(a / 2)
        const ca = Math.cos(a),
          sa = Math.sin(a),
          cd = Math.cos(d),
          sd = Math.sin(d)
        const D = [h * ca, c * cd + h * sa * sd, c * sd - h * sa * cd]
        const E = [c, h, 0]
        // Find the common edge C of the two moving triangles. Its unit
        // direction must satisfy C·E = c and C·D = h. Choose the solution
        // above the sheet until the pocket is completely open.
        const M = dot(E, D)
        const u = (c - M * h) / (1 - M * M),
          w = (h - M * c) / (1 - M * M)
        const k = t === 1 ? 0 : Math.sqrt(Math.max(0, (1 - u * c - w * h) / (1 - M * M)))
        const n = cross(E, D)
        const C = E.map((x, j) => x * u + D[j] * w + n[j] * k)
        const V = sub(q.toe ? untilt(v) : v, P)
        const x = dot(V, X),
          y = dot(V, Y)
        let r
        if (q.lower) r = C.map((a, i) => a * (x - (y * c) / h) + (y / h) * E[i])
        else if (q.inner) r = C.map((a, i) => a * (x - (y * h) / c) + (y / c) * D[i])
        else if (q.flank) r = D.map((a, i) => (a * x) / h + (y - (x * c) / h) * [0, cd, sd][i])
        else r = [x, y * cd, y * sd]
        return P.map((p, i) => p + r[0] * X[i] + r[1] * Y[i] + r[2] * Z[i])
      }
    },
    1.6,
    (ps) => ps.sort((a, b) => rank(a) - rank(b)),
  )
  p.step(view)
}
// Lift the cap just enough for the sides to swing underneath it.
// Given its tilt a, solve for tan(g/2) so the inner diagonal stays rigid.
function narrow(p) {
  for (const s of both) p.divide(top, [s * b, -0.5], (q) => !q.cap)
  const motion = (t) => {
    const d = t * Math.PI
    const a =
      Math.atan2(h * Math.sin(d), c * c - h * h * Math.cos(d)) + 0.05 * Math.sin(d) * (1 - Math.cos(d))
    const u = 2 * (h * c - h * h * Math.cos(a)) + Math.cos(a) - 1
    const v = h * Math.sin(a)
    const g = 2 * Math.atan2(v + Math.sqrt(v * v + u * (1 - Math.cos(a))), u)
    return [a, g]
  }
  p.move(
    (q, [x, y]) => {
      const s = Math.sign(x)
      if (!q.cap) {
        const turn = around(top, [s * b, -0.5], [s, 0], 180)
        if (Math.abs(x) > (0.5 - y) * b) {
          q.flank = true
          return turn
        }
        if (q.corner) return (v, t) => turn(v, motion(t)[1] / Math.PI)
        return
      }
      return ([x, y], t) => {
        const [a, g] = motion(t)
        const cx = c * h * (1 - Math.cos(g)),
          cy = c * c + h * h * Math.cos(g),
          cz = -h * Math.sin(g)
        const ly = Math.cos(a),
          lz = Math.sin(a)
        const d = 0.5 - y
        if (!q.corner) return [x, 0.5 - d * ly, d * lz]
        const u = d - s * x
        return [x + u * s * cx, 0.5 - s * x * ly - u * cy, s * x * lz + u * cz]
      }
    },
    2,
    (ps) => {
      const layer = (q) => (q.cap ? (q.corner ? 0 : 5) : q.flank ? (q.corner ? 4 : 3) : q.corner ? 1 : 2)
      return ps.sort((a, b) => layer(a) - layer(b))
    },
  )
}

// The cap shares both slant edges with the folding sides. Its center
// seam A turns outward while keeping the same angle to each edge.
function close(p) {
  const line = vertical(0)
  const turn = rotation(...line, -180)
  const center = [0, crown, 0]
  p.move(
    (q) => {
      if (!q.cap || q.corner) return q.s > 0 ? turn : null
      return ([x, y], t) => {
        const a = (t * Math.PI) / 2
        const c = Math.cos(a),
          s = Math.sin(a)
        const A = [(-2 * s * s) / (1 + s * s), (-c * c) / (1 + s * s), (2 * c * s) / (1 + s * s)]
        const T = q.s > 0 ? turn([1, -1, 0], t) : [-1, -1, 0]
        return center.map((o, i) => o + q.s * x * T[i] + (crown - y - q.s * x) * A[i])
      }
    },
    1.9,
    (ps) => [
      ...ps.filter((q) => q.s < 0),
      ...ps.filter((q) => q.s > 0 && (!q.cap || q.corner)).reverse(),
      ...ps.filter((q) => q.s > 0 && q.cap && !q.corner),
    ],
  )
}
