import { rabbit } from './rabbit.js'
import {
  Paper,
  O,
  X,
  Y,
  rotation,
  spin,
  horizontal,
  side,
  flat,
  middle,
  mix,
  sub,
  dot,
  unit,
  cross,
} from './paper.js'
import { both, view, up, down, left, right, axis, b } from './bases.js'

const d = Math.SQRT1_2
const j = (1 - d) / 2
const M = [0, -d]
const sideOf = (q) => (q.back ? 1 : -1)
const waist = horizontal(-d / 2)

export function songbird() {
  const p = new Paper(false, [left, down, right])
  p.mark(O, down, right)
  p.step(view, [[O, down]])
  p.fold(...horizontal(-0.5), down, 180, undefined, 1, 'tip')
  p.step(view)
  p.fold(O, down, right, -180, undefined, 1, 'back')
  p.step(view)
  p.fold(O, [-0.5, -0.5], left, 180, (q) => !q.back, 1, 'outer')
  p.turn(rotation(O, X, 180), 1, true)
  p.turn(spin(135), 1)
  p.step(view)
  p.fold(O, down, left, 180, (q) => !q.outer, 1, 'pocket')
  p.step(view)
  pocket(p)
  spread(p)
  wings(p)
  legs(p)
  finish(p)
  return p
}

// Reopen to the trapezoid between passes. Each pass adds one fold
// around MB, first on the buried triangles, then on the entire tip.
const B = [0.5 * b, -0.5 * b]
const flap = (q) => q.pocket
function pocket(p) {
  p.divide(M, B, flap)
  p.tag('tuck', (c, q) => q.pocket && side(M, B, c) < 0)
  const mirror = rotation(M, B, 180)
  for (let mode = 0; mode <= 2; mode++) {
    p.move(
      (q) => (v, t) => {
        const [x, y] = reversed(q, mode) ? mirror(v) : v
        const s = sideOf(q)
        const uv = q.pocket ? [-s * (x + y) * d, (y - x) * d] : [(x - s * y) * d, (y + s * x) * d]
        return close(uv, q, mode, 1 - t)
      },
      1.5,
      (ps) => ps.sort((a, b) => Number(!!a.tip) - Number(!!b.tip)),
    )
    if (mode === 2) break
    const rank = (q) => {
      if (!q.pocket) return -6
      if (q.tuck) return -sideOf(q) * (q.tip ? 1 : 2)
      if (!q.tip) return -sideOf(q) * 3
      return -sideOf(q) * (mode === 0 ? 4 : 1)
    }
    p.move(
      (q) => (v, t) => close(v, q, mode + 1, t),
      1.6,
      (ps) => ps.sort((a, b) => rank(a) - rank(b)),
    )
    p.step(view)
  }
}

const reversed = (q, mode) => mode > 0 && (q.tuck || (q.tip && mode === 2))

// Swing the two halves toward the center plane. The angle beta keeps
// the tucked point on that plane as the sides close. Lay the whole
// pocket to the right only after the two halves have met.
function close([x, y], q, mode, t) {
  const turn = Math.max(0, t * 4 - 3)
  t = Math.min(1, (t * 4) / 3)
  const a = (t * Math.PI) / 2,
    c = Math.cos(a),
    h = Math.sin(a)
  const s = sideOf(q)
  const u = Math.abs(x)
  let v
  if (!q.pocket) {
    const l = (u - y) / 2,
      r = (u + y) * d
    v = [s * (l * c + r * (d * c * c + h * h)), -l + r * d * c, -l * h + r * h * c * (1 - d)]
  } else if (reversed(q, mode)) {
    const beta = 2 * Math.atan(h / b)
    const r = y + 1 - d + b * u
    v = [x * c, -1 + d - b * u + r * Math.cos(beta), -u * h + r * Math.sin(beta)]
  } else v = [x * c, y, -u * h]
  v = rotation(O, X, -45)(v, t)
  return q.pocket ? rotation(O, Y, 90)(v, turn) : v
}

// Two rabbit ears carry the sides of the squash. Fold the central
// point first, then bring the outer points together under it.
function spread(p) {
  p.mark(...waist, up, 165, (q) => q.tip)
  p.step(view, [
    [
      [-d / 2, -d / 2],
      [d / 2, -d / 2],
    ],
  ])
  const ears = {}
  for (const s of both) {
    const J = [s * j, -d / 2],
      H = [s * j, -0.5],
      A = [0, -0.5]
    const ear = rabbit(J, [0, 0], A, [s * 0.5, -0.5], H, -1)
    ears[s] = ear
    for (const line of ear.lines) p.divide(...line, (q) => q.pocket && sideOf(q) === s)
    const pick = (q) => q.tip && sideOf(q) === s
    p.divide(J, O, pick)
    p.divide(J, [s * 0.25, -0.25], pick)
    p.divide(...waist, pick)
  }
  const foldC = rotation(...waist, 180)
  const mark = (q, c) => {
    if (!q.tip) return
    const s = sideOf(q)
    if (c[1] > -d / 2 && side([s * j, -d / 2], O, c) * s > 0) {
      q.center = true
      return
    }
    if (c[1] > -d / 2 && c[1] > s * c[0] - 0.5) q.upper = true
    else if (side([s * j, -d / 2], [s * 0.5, -0.5], c) * s > 0) q.bridge = true
  }
  for (const q of p.panels) mark(q, middle(q.points))
  const motion = (q, c) => {
    const s = sideOf(q)
    const ear = ears[s]
    if (q.center) return (v, t) => foldC(v, Math.min(1, 2 * t))
    if (q.pocket && !q.upper && !q.bridge) {
      const fn = ear.motion(q, c)
      if (fn) return (v, t) => fn(v, Math.max(0, 2 * t - 1))
      return
    }
    const move = ear.swing
    if (q.upper || q.bridge)
      return link(
        q,
        s,
        (t) => move([s * 0.5, -0.5, 0], Math.max(0, 2 * t - 1)),
        (t) => foldC(O, Math.min(1, 2 * t)),
      )
    const swing = rotation(O, [s * 0.5, -0.5], s * 180)
    return (v, x) => {
      const t = Math.max(0, 2 * x - 1)
      return move(swing(v, t), t)
    }
  }
  const rank = (q) => {
    if (q.upper || q.center) return 6
    if (q.bridge) return 5
    return q.pocket ? -q.layer : -6
  }
  p.moveThrough(motion, (ps) => ps.reverse().sort((a, b) => rank(a) - rank(b)), { at: 0.72, view: [-14, 25] })
  p.step(view)
  const turn = rotation(...waist, -180)
  p.move(
    (q) => {
      if (q.center) return turn
      if (!q.upper && !q.bridge) return
      const s = sideOf(q)
      return link(
        q,
        s,
        () => flat(M),
        (t) => turn(flat(M), t),
        true,
      )
    },
    1.3,
    (ps) => [
      ...ps.filter((q) => !q.bridge && !q.upper && !q.center),
      ...ps.filter((q) => q.bridge),
      ...ps.filter((q) => q.center),
      ...ps.filter((q) => q.upper),
    ],
  )
  p.fold(...waist, up, 180, (q) => q.upper || q.center)
  p.step(view)
}

// Join two moving tips to the fixed corner J. The common vertex D
// lies on the bisector of the two rays from J, lifted out of their
// plane by the amount needed to keep JD at length j. The endpoints
// use their known positions because the rays can coincide there.
function link(q, s, w, c, reverse = false) {
  const J = [s * j, -d / 2, 0],
    D = [s * 0.25, reverse ? 0.25 - d : -0.25, 0]
  const at = (t) => {
    const a = sub(w(t), J),
      b = sub(c(t), J),
      v = mix(a, b, 0.5)
    const r = v.map((x) => (x * j * j) / dot(v, v))
    const k = Math.sqrt(Math.max(0, j * j - dot(r, r)))
    if (t === 0) return D
    if (t === 1) return reverse ? [0, -d / 2, 0] : [s * 0.25, 0.25 - d, 0]
    // Near contact, a and b almost coincide. Get the chord direction
    // from the rotation axis and midpoint to avoid loss of precision.
    let chord = sub(b, a)
    if (reverse && t < 0.5) chord = cross(v, X)
    if (!reverse && t > 0.75) chord = cross(sub(O, J), v).map((x) => s * x)
    return unit(cross(v, chord)).map((x, i) => J[i] + r[i] - s * k * x)
  }
  const orig = reverse ? flat(M) : q.upper ? O : [s * 0.5, -0.5, 0]
  const other = q.upper ? c : w
  const det = side(J, D, orig)
  return (v, t) => {
    const a = side(J, v, orig) / det,
      b = side(J, D, v) / det
    const dst = at(t),
      end = other(t)
    return J.map((x, i) => x + a * (dst[i] - x) + b * (end[i] - x))
  }
}

function wings(p) {
  for (const s of both) p.fold(M, [(s * d) / 2, -d / 2], [s, 0], 180, (q) => !q.pocket, 1, 'wing')
  p.step(view)
  const ears = {}
  for (const s of both) {
    const J = [s * j, -d / 2]
    const ear = rabbit(J, [(s * d) / 2, -d / 2], M, [0, 0], [0, -d / 2], 1)
    ears[s] = ear
    for (const line of ear.lines) p.divide(...line, (q) => q.wing && sideOf(q) === s)
  }
  p.move(
    (q, c) => (q.wing ? ears[sideOf(q)].motion(q, c) : null),
    1.7,
    (ps) => [
      ...ps.filter((q) => !q.wing),
      ...ps
        .filter((q) => q.wing)
        .reverse()
        .sort((a, b) => a.layer - b.layer),
    ],
  )
  p.step(view)
  for (const s of both) p.fold(M, [s * j, -d / 2], [s, 0], -180, (q) => !q.pocket)
  p.turn(rotation(O, Y, 180), 1, true)
  p.step(view)
  for (const s of both) p.fold(O, [s * j, -d / 2], [s, 0], 180, (q) => !q.pocket)
  p.step(view)
  p.fold(O, M, left, -180)
  p.step(view)
}

// Turning the sheet over puts the original right half at the back.
const face = (q) => -sideOf(q)
const feathers = (q) => q.wing && q.layer >= 2
const feet = (q) => (q.pocket ? q.layer >= 2 || q.bridge : !feathers(q))
const sweep = axis([j, -d / 2], -20)
const knee = axis([0, -0.5], -67.5)

function legs(p) {
  for (const f of both) p.fold(...waist, down, f * 180, (q) => feathers(q) && face(q) === f, 1, 'raised')
  p.step(view)
  // Start below the tucked center triangle so the tail stays free.
  for (const f of both) p.fold(...knee, down, f * 180, (q) => feet(q) && face(q) === f, 1, 'leg')
  p.step(view)
  const footLine = axis([0.086, -0.586], -68)
  for (const f of both) p.mark(...footLine, right, 135 * f, (q) => q.leg && face(q) === f)
  p.step(view)
  for (const f of both) p.fold(...footLine, right, f * 180, (q) => q.leg && face(q) === f, 1, 'ankle')
  p.step(view)
  for (const f of both) p.fold(...waist, up, 180 * f, (q) => q.raised && face(q) === f)
  p.step(view)
  for (const f of both) p.fold(...waist, down, 180 * f, (q) => q.raised && face(q) === f)
  for (const f of both) p.fold(...sweep, up, 180 * f, (q) => q.raised && face(q) === f, 1, 'swept')
  p.step(view)
}

function finish(p) {
  p.fold(...axis([0, -0.155], 18), up, 180, undefined, 1, 'crown')
  for (const f of both) {
    p.fold(...axis([0.093, -0.64], -33), down, f * 180, (q) => q.ankle && face(q) === f)
  }
  p.step(view)
  p.fold(...axis([0.075, -0.22], -12), down, 180, (q) => q.crown)
  p.step(view)
  p.fold(...axis([0.0, -0.18], 45), left, -180)
  p.step(view)
  p.move((q) => (q.leg ? rotation(...knee, face(q) * 30) : q.swept ? rotation(...sweep, face(q) * -9) : null))
  p.turn(spin(-27))
  p.step([-27, 16])
}
