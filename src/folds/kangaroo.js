import {
  Paper,
  O,
  X,
  Y,
  rotation,
  horizontal,
  vertical,
  spin,
  side,
  around,
  rad,
  middle,
  flat,
  dot,
  sub,
  mix,
} from './paper.js'
import { both, view, up, down, left, right, axis, b } from './bases.js'

const flip = rotation(O, Y, 180)
const mid = [0, -0.5]
const center = (s) => [(s * b) / 2, -0.5]
const outer = (s) => [s * 0.5, -0.5]
const foot = (s) => [(s * Math.SQRT1_2) / 2, Math.SQRT1_2 / 2 - 1]
const oppositeEdge = (s) => [-s * b, b - 1]
const crease = (s) => [O, outer(s)]
const rays = (s) => [
  [O, center(s)],
  [down, center(s)],
  [center(s), outer(s)],
]

// W and T move about the two outside creases of a rabbit ear. The
// triangle between them stays rigid if their distance is constant.
// The half-angle tangents then have a constant ratio. Solve for it at
// a 90° swing of W, choosing the root that puts T on the mountain.
function rabbit(i, u, v, w, t, f) {
  const swing = around(i, u, w, 180 * f),
    tilt = around(i, v, t, 180 * f)
  const residual = (x) =>
    dot(sub(swing(flat(w), 0.5), flat(i)), sub(tilt(flat(t), x), flat(i))) - dot(sub(w, i), sub(t, i))
  const A = residual(1),
    C = residual(0),
    B = 2 * residual(0.5) - A - C
  const ratio = (-B - Math.sqrt(B * B - 4 * A * C)) / (2 * A)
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
    lines: [u, v, w, t].map((end) => [i, end]),
    motion(q, c) {
      const near = (a, b) => side(i, a, c) * side(i, a, b) > 0
      const inside = (a, b) => near(a, b) && near(b, a)
      q.layer = inside(u, v) ? 0 : inside(v, t) ? 1 : inside(u, w) ? 3 : 2
      return motions[q.layer]
    },
  }
}

function ear(p, first) {
  const ears = {}
  for (const s of both) {
    const select = (q) => q.s === s && (first ? !!q.front : !q.front)
    ears[s] = first
      ? rabbit(center(s), outer(s), [0, 0], down, mid, 1)
      : rabbit(center(s), [0, 0], down, outer(s), foot(s), 1)
    for (const line of ears[s].lines) p.divide(...line, select)
  }
  const transform = (q, c) => {
    if (first && !q.front) return
    const motion = ears[q.s].motion(q, c)
    if (q.layer >= 2) q[first ? 'long' : 'short'] = true
    return motion
  }
  const order = (ps) => ps.reverse().sort((a, b) => (a.layer || 0) - (b.layer || 0))
  if (first) p.moveThrough(transform, order, { view: [-21, 24], at: 0.55 })
  else p.move(transform, 1.8, order)
}

// The first two lines intersect at I. Choose the last ray so that
// opposite sectors at I add up to 180 degrees, allowing a flat foot.
function limbs(p, tip, angle, swing, hind) {
  const root = [0.5, 0]
  const hip = [0.5, b / 2]
  const slope = Math.tan(angle * rad)
  const width = tip[0] - 0.5
  const x = (b / 2 - width * slope) / (Math.tan(swing * rad) - slope)
  const i = [0.5 + x, (width - x) * slope]
  const delta = Math.atan2(i[1], x) + (swing - angle) * rad
  const t = [i[0] - i[1] / Math.tan(delta), 0]
  const flap = (q) => (hind ? q.hind : q.arm)
  const ears = both.map((s) => rabbit(i, hip, root, tip, t, s))
  for (const line of ears[0].lines) p.divide(...line, flap)
  const motion = (q, c) => (flap(q) ? ears[q.s < 0 ? 0 : 1].motion(q, c) : null)
  const order = (ps) => {
    const fixed = ps.filter((q) => !flap(q))
    const moving = ps
      .filter(flap)
      .reverse()
      .sort((a, b) => a.s * a.layer - b.s * b.layer)
    return [...moving.filter((q) => q.s < 0), ...fixed, ...moving.filter((q) => q.s > 0)]
  }
  if (hind) p.moveThrough(motion, order, { view: [-19, 21], at: 0.24 })
  else p.move(motion, 1.5, order)
}

export function kangaroo() {
  const p = new Paper(false, [left, down, right])
  p.mark(O, down, left)
  p.turn(flip, 1, true)
  p.step(view, [[O, down]])
  for (const s of both) p.mark([s, 0], oppositeEdge(s), down)
  p.step(
    view,
    both.map((s) => [[s, 0], oppositeEdge(s)]),
  )
  for (const s of both) p.fold(...crease(s), [s, 0], 180, undefined, 1, 'front')
  p.step(view)
  for (const q of p.panels) q.s = Math.sign(middle(q.points)[0])
  for (const s of both) {
    const top = (q) => q.front && q.s === s
    p.mark(O, center(s), down, 155, top)
    p.mark(...horizontal(-0.5), down, 155, top)
  }
  p.step(view, both.flatMap(rays))
  ear(p, true)
  p.turn(flip, 1, true)
  p.step(view)
  for (const q of p.panels) {
    q.s *= -1
    q.layer = 0
  }
  ear(p, false)
  p.step(view)
  p.fold(O, down, left, -180)
  p.turn(spin(90))
  p.step(view)
  for (const s of [1, -1]) p.fold(...vertical(0.5), left, 180 * s, (q) => q.s === s && q.long, 1, 'hind')
  p.step(view)
  const hip = [0.5, b / 2],
    knee = [Math.SQRT1_2, 0]
  // Reverse the tail between the two sides of the body.
  p.divide([0.5, 0], [0, 0.5])
  p.tag('tail', ([x, y]) => x + y < 0.5)
  p.move((q) => rotation(O, X, q.s * 90))
  p.move(closeTail(false), 1.2, tailOrder)
  for (const s of [1, -1]) p.fold(hip, knee, right, 180 * s, (q) => q.hind && q.s === s, 1, 'bent')
  p.step(view)
  for (const s of [1, -1]) p.fold(hip, knee, down, 180 * s, (q) => q.bent && q.s === s)
  p.divide([0.5, 0.5 - b], [Math.SQRT1_2 / 2, 0.5 - Math.SQRT1_2 / 2], (q) => q.tail)
  p.tag('end', ([x, y], q) => q.tail && y + b * x > 1 - Math.SQRT1_2)
  p.move((q) => {
    const f = q.s
    if (!q.tail) return rotation(O, X, 90 * f)
    const reverse = closeTail(false)(q)
    return ([x, y], t) => reverse([0.5 - y, 0, f * (0.5 - x)], 1 - t)
  })
  p.move(closeTail(true), 1.4, tailOrder)
  // Set the tail on the same baseline as the feet before the two
  // leg flaps cover this crease.
  const ankle = axis([0.35, -0.085], -56.25)
  const footTip = 1 - Math.SQRT1_2
  const floor = rotation(...ankle, 180)([footTip, -footTip, 0])[1]
  const tailBase = [b / 2 + b * (floor + b / 2), floor]
  p.fold(...axis(tailBase, 33.75), down, 180, (q) => q.end)
  p.step(view)
  limbs(p, right, 11.25, 45, true)
  p.step(view)
  for (const s of [1, -1]) p.fold(...vertical(0.5), right, 180 * s, (q) => q.hind && q.s === s)
  p.step(view)
  p.divide(...vertical(0.5), (q) => q.short && !q.hind)
  p.tag('arm', ([x], q) => q.short && !q.hind && x > 0.5)
  limbs(p, knee, 22.5, 60, false)
  for (const s of [1, -1]) p.fold(...ankle, down, 180 * s, (q) => q.hind && q.s === s, 1, 'foot')
  p.step(view)
  for (const s of [1, -1]) {
    p.fold(...vertical(0.495), right, 180 * s, (q) => q.foot && q.s === s, 0.5)
    p.fold(...axis([0.57, -0.053], 26), down, 180 * s, (q) => q.arm && q.s === s, 0.55)
  }
  head(p)
  p.move((q) =>
    q.hind ? rotation(...vertical(0.5), q.s * 10) : q.arm ? rotation(...vertical(0.5), -q.s * 16) : null,
  )
  p.step([-20, 14])
  return p
}

// Leave the neck raised for the intermediate view. Its four layers
// land together, then the incenter of the folded tip locates the ear.
function head(p) {
  const base = [0.605, 0]
  const neck = axis(base, 27)
  const lift = around(...neck, right, 180)
  const front = (q) => q.neck
  p.divide(...neck, (q) => !q.arm && !q.hind && !q.tail)
  p.tag('neck', (c, q) => !q.arm && !q.hind && !q.tail && side(...neck, c) < 0)
  p.moveThrough(
    (q) => (front(q) ? lift : null),
    (ps) => [...ps.filter((q) => !front(q)), ...ps.filter(front).reverse()],
    { view: [-21, 18], at: 0.74 },
  )
  p.step(view)

  const top = lift(flat(right))
  const P = mix(flat(base), top, 0.586).slice(0, 2)
  const B = [top[0] - (top[1] - P[1]) / Math.tan(76.5 * rad), P[1]]
  p.fold(P, B, top, 180, front, 1, 'head')
  p.step(view)
  const W = [top[0], 2 * P[1] - top[1]]
  const distance = (a, b) => Math.hypot(...sub(a, b))
  const j = distance(P, B),
    k = distance(B, W),
    l = distance(P, W)
  const i = P.map((n, a) => (n * k + B[a] * l + W[a] * j) / (j + k + l))
  const T = mix(B, W, (j + k - l) / (2 * k))
  const tip = rabbit(i, P, B, W, T, 1)
  for (const line of tip.lines) p.divide(...line, (q) => q.head)
  p.move(
    (q, c) => (q.head ? tip.motion(q, c) : null),
    1.5,
    (ps) => [
      ...ps.filter((q) => !q.head),
      ...ps
        .filter((q) => q.head)
        .reverse()
        .sort((a, b) => a.layer - b.layer),
    ],
  )
  p.step(view)
  p.turn(flip, 1, true)
  p.step(view)
  const nose = [-B[0] - 0.008, B[1]]
  p.fold(...axis(nose, 92), left, -180, (q) => q.head, 1, 'ear')
  p.step(view)
  const a = [nose[0] + 0.049, nose[1] + 0.0034]
  p.fold(...axis(a, 58), right, -180, (q) => q.ear, 1, 'peak')
  p.step(view)
  p.fold(...axis([a[0] - 0.005, a[1] + 0.019], -36), up, -180, (q) => q.peak)
  p.turn(flip, 1, true)
  p.step(view)
}

// Open both sides about the horizontal spine. Closing the first
// diagonal reverses the tail upwards. On the next pass the second
// diagonal also closes, turning the tip back under the first hinge.
const tailOrder = (ps) => {
  const fixed = ps.filter((q) => !q.tail)
  const tail = ps.filter((q) => q.tail).sort((a, b) => (a.end ? 0 : a.s) - (b.end ? 0 : b.s))
  return [
    ...fixed.filter((q) => q.s < 0),
    ...tail.filter((q) => q.s < 0),
    ...tail.filter((q) => q.s > 0),
    ...fixed.filter((q) => q.s > 0),
  ]
}
const closeTail = (twice) => (q) => {
  if (!q.tail) return rotation(O, X, -q.s * 90)
  return ([x, , z], t) => {
    const a = (t * Math.PI) / 2
    const c = Math.sin(a)
    const beta = -2 * Math.atan(c)
    const h = q.s * z
    const l = x - 0.5 + h
    const d = twice && q.end ? x - b + h * b : 0
    const gamma = beta + 2 * Math.atan(c / b)
    return [
      0.5 - h + (l - d) * Math.cos(beta) + d * Math.cos(gamma),
      h * c + (l - d) * Math.sin(beta) + d * Math.sin(gamma),
      z * Math.cos(a),
    ]
  }
}
