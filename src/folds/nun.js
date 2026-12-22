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
  p.tag('strip', ([, y], q) => q.bodice && y > waist - pleat && y < waist)
  for (const s of both) p.fold(hem, [s, low + b], [s, low], 180, undefined, 1, 'toe')
  p.step(view)
  release(p)
  for (const s of both)
    p.fold(...axis(hem, s > 0 ? 33.75 : 146.25), up, 180, (q) => (q.toe || q.lower) && q.s === s)
  p.step(view)
  // The raw corners just clear the foot creases. Turn the excess up
  // against the hem before closing the two halves.
  for (const s of both) p.fold(hem, [s, low + b], [0, low - 1], 180, (q) => q.toe && q.s === s, 0.55)
  const unfolded = p.panels.slice()
  close(p)
  p.step(view)
  // Spread the halves to release the trapped waist pleat. Open
  // its two creases together with the hood held still. The skirt
  // follows the second edge of the strip without turning over.
  close(p, unfolded)
  const free = around(...horizontal(waist - pleat), up, -180)
  p.move(
    (q) => {
      if (q.strip) return free
      if (q.bodice) return
      return ([x, y, z], t) => {
        const [, Y, Z] = free([0, waist, 0], t)
        return [x, y + Y - waist, z + Z]
      }
    },
    1,
    (ps) => [...ps.filter((q) => !q.strip), ...ps.filter((q) => q.strip).reverse()],
  )
  close(p)
  const seatY = waist - pleat - 0.1
  const seat = [(seatY - crown) * b, seatY]
  p.fold(...horizontal(seatY), down, 180, undefined, 1, 'skirt')
  p.fold(...axis(seat, 11.25), up, 180, (q) => q.skirt)
  p.step(view)
  sleeves(p)
  p.step(view)
  crimp(p)
  hands(p)
  p.step(view)
  for (const s of both) p.fold(...vertical(seat[0]), left, s * 8, (q) => q.toe && q.s === s)
  p.step([-22, 10])
  return p
}

// The hood folds back on itself along x = 0. Separate the two
// faces of each sleeve at the horizontal through the new shoulder.
const shoulder = -0.15
const elbow = [0, shoulder]
const sleeve = (q) => q.corner && !q.flank
function sleeves(p) {
  p.divide(elbow, [-1, shoulder - 1], sleeve)
  p.divide(...horizontal(shoulder), (q) => q.cap && sleeve(q))
  p.tag('reverse', ([x, y], q) => sleeve(q) && y < x + shoulder)
  p.tag('cuff', ([, y], q) => sleeve(q) && q.cap && y < shoulder)
  const turnsOver = (q) => Boolean(q.reverse) !== Boolean(q.cuff)
  // The shared ridge of the pocket has unit length and makes 45°
  // with both diagonals. Keep the inside diagonal still as the
  // outer one rises. The ridge swings from down to left.
  p.move(
    (q) => {
      if (!q.cuff && !q.reverse) return
      const lift = around(...horizontal(shoulder), down, 180 * q.s)
      if (!q.reverse) return lift
      return ([x, y], t) => {
        const a = (t * Math.PI) / 2
        const c = Math.cos(a),
          h = Math.sin(a)
        const ridge = [(-h * h) / (1 + c * c), (-2 * c * c) / (1 + c * c), (q.s * 2 * h * c) / (1 + c * c)]
        const diagonal = q.cap ? lift([-1, shoulder - 1, 0], t) : [-1, shoulder - 1, 0]
        return flat(elbow).map((v, i) => v - x * (diagonal[i] - v) + (x + shoulder - y) * ridge[i])
      }
    },
    1.35,
    (ps) =>
      [...ps.filter((q) => !turnsOver(q)), ...ps.filter(turnsOver).reverse()].sort(
        (a, b) => rank(a) - rank(b),
      ),
  )
  function rank(q) {
    return q.s * (q.cuff ? (q.reverse ? 4 : 3) : q.reverse ? 2 : 1)
  }
  for (const s of both) p.fold(...horizontal(shoulder), up, 180 * s, (q) => q.cuff && q.s === s)
}

function hands(p) {
  // Lift each cuff first so that the arm can fold underneath it.
  const line = axis(elbow, 22.5)
  for (const s of both) {
    const cuff = (q) => q.cuff && q.s === s
    p.hold(horizontal(shoulder), cuff, -90 * s)
    p.fold(...line, down, -180 * s, cuff, 1, 'arm')
    p.release()
    const order = (q) => q.s * (q.cuff ? (q.arm ? 2 : 3) : 1)
    p.panels.sort((a, b) => order(a) - order(b))
  }
}
// The two pleats mirror one another across the spine. The lower
// crease stays on the table. The upper crease rises on each face,
// carrying the hood with it, while the common spine stays in XY.
function crimp(p) {
  const y0 = 0.036
  const tilt = 4
  const a = tilt * rad
  const lower = axis([0, y0], 14)
  const upper = axis([0, y0], tilt)
  p.divide(...lower)
  p.tag('neck', (v) => side(...lower, v) > 0)
  p.divide(...upper, (q) => q.neck)
  p.tag('head', (v, q) => q.neck && side(...upper, v) > 0)
  p.move(
    (q) => {
      if (!q.neck) return
      const hinge = around(...lower, up, 180 * q.s)
      if (!q.head) return hinge
      return ([x, y], t) => {
        const [X, Y, Z] = sub(hinge([-Math.cos(a), y0 - Math.sin(a), 0], t), flat([0, y0]))
        const w = Math.sqrt(X * X + Y * Y)
        const turn = Math.atan2(-Y, -X) - Math.asin(Math.sin(a) / w)
        const S = [-Math.sin(turn), Math.cos(turn), 0]
        const W = [-Math.cos(turn), -Math.sin(turn), 0]
        const k = Math.sqrt(1 - (Z / Math.cos(a)) ** 2)
        const U = [k * W[0], k * W[1], Z / Math.cos(a)]
        if (!q.cap || q.corner) return S.map((v, i) => v * (y - y0) - x * U[i] + (i === 1 ? y0 : 0))
        // The cap is shared at the top. Solve its two folding
        // triangles with the same constraint as the body closure.
        const V = S.map((v, i) => (2 * k * W[i] + (k * k - 1) * v) / (1 + k * k))
        return S.map(
          (v, i) =>
            v * (crown - y0) + (crown - y) * (U[i] - v) + (-x - crown + y) * V[i] + (i === 1 ? y0 : 0),
        )
      }
    },
    1.6,
    (ps) => {
      const order = (q) => q.s * (q.head ? 3 : q.neck ? 2 : 1)
      return [...ps.filter((q) => !q.neck || q.head), ...ps.filter((q) => q.neck && !q.head).reverse()].sort(
        (a, b) => order(a) - order(b),
      )
    },
  )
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
function close(p, unfolded) {
  const line = vertical(0)
  const turn = rotation(...line, -180)
  const center = [0, crown, 0]
  // Opening the cap retraces its closure and restores the previous layer order.
  const swing = unfolded ? rotation(...line, 180) : turn
  p.move(
    (q) => {
      if (!q.cap || q.corner) return q.s > 0 ? swing : null
      return ([x, y], t) => {
        if (unfolded) {
          ;[x, y] = [q.s * (crown - y), crown + x]
          t = 1 - t
        }
        const a = (t * Math.PI) / 2
        const c = Math.cos(a),
          s = Math.sin(a)
        const A = [(-2 * s * s) / (1 + s * s), (-c * c) / (1 + s * s), (2 * c * s) / (1 + s * s)]
        const T = q.s > 0 ? turn([1, -1, 0], t) : [-1, -1, 0]
        return center.map((o, i) => o + q.s * x * T[i] + (crown - y - q.s * x) * A[i])
      }
    },
    1.9,
    (ps) =>
      unfolded || [
        ...ps.filter((q) => q.s < 0),
        ...ps.filter((q) => q.s > 0 && (!q.cap || q.corner)).reverse(),
        ...ps.filter((q) => q.s > 0 && q.cap && !q.corner),
      ],
  )
}
