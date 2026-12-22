import {
  Paper,
  O,
  X,
  Y,
  rotation,
  around,
  horizontal,
  vertical,
  side,
  middle,
  dot,
  sub,
  rad,
} from './paper.js'
import { both, b, view, up, down, left, right, axis } from './bases.js'
import { rabbit } from './rabbit.js'

// Coordinates in a diamond of height 2. The long strip closes on the
// horizontal diagonal. The two large triangles hinge a quarter unit away.
const h = 0.25
const w = 1 - h
const base = (s) => [s * w, -h]
const toe = [0.453, -0.39]
const front = [-8, 12]
const face = (s) => (q) => q.s === s
const flap = (s) => (q) => q.s === s && q.flap
const order = (rank) => (ps) => ps.sort((a, b) => rank(a) - rank(b))

export function seaLion() {
  const p = new Paper()
  p.divide(O, X)
  for (const q of p.panels) q.s = Math.sign(middle(q.points)[1])
  strip(p)
  frontFlippers(p)
  hindFlippers(p)
  headAndNeck(p)
  finish(p)
  return p
}

function strip(p) {
  p.mark(...vertical(0.5), right)
  p.step(view, [
    [left, right],
    [up, down],
  ])
  p.mark(...vertical(w), right)
  p.step(view)
  for (const s of [1, -1]) {
    p.fold(...horizontal(s * h), [0, s], 180, face(s), 1, 'flap')
    if (s === 1) p.step(view)
    rabbitEar(p, s)
    p.step(view)
  }
  p.fold(...vertical(w), right, -180)
  p.step(front)

  // Clear the overlapping tips before closing the spine. The top half
  // becomes the back of the strip and its layer order reverses.
  for (const s of both)
    p.move((q) => (q.flap && q.s === s ? rotation(...horizontal(s * h), -65 * s) : null), 0.45)
  p.move(
    (q) => (q.s === 1 ? rotation(O, X, -180) : null),
    1,
    (ps) => [...ps.filter(face(1)).reverse(), ...ps.filter(face(-1))],
  )
  for (const s of [1, -1])
    p.move((q) => (q.flap && q.s === s ? rotation(...horizontal(-h), 65 * s) : null), 0.45)
  p.step(front)
}

function rabbitEar(p, s) {
  const d = w * b
  const x = (w - d) / 2
  const ear = rabbit([0, s * (h - d)], [-w, s * h], [w, s * h], [0, -s * 0.5], [x, s * (x - 0.5)], 1)
  const pick = flap(s)
  for (const line of ear.lines) p.divide(...line, pick)
  p.move(
    (q, c) => (pick(q) ? ear.motion(q, c) : null),
    1.7,
    order((q) => (pick(q) ? 1 + q.layer : 0)),
  )
  for (const q of p.panels.filter(pick)) q.ear = ear.motions[q.layer]
}

// Undo the first rabbit ear in its own plane on either side of the
// spine. Project onto its folded local axes before running it backwards.
function reopen(q) {
  if (!q.ear) return
  const local = ([x, y, z]) => [x, -q.s * y, -q.s * z]
  const origin = q.ear(O, 1)
  const u = sub(q.ear(X, 1), origin)
  const v = sub(q.ear(Y, 1), origin)
  return (point, t) => {
    const delta = sub(local(point), origin)
    return local(q.ear([dot(delta, u), dot(delta, v), 0], 1 - t))
  }
}

// Move the center of the second rabbit ear onto the spine. Its new
// radial crease intersects the edge x+y=1/2 at the following point.
// After the excess folds up, the exposed triangle pivots on DE.
const slope = Math.tan(2 * Math.atan(h / w))
const tipX = ((w - h) * slope) / (1 + slope)
const D = [0, Math.hypot(tipX, w - h - tipX) - 2 * h]
const E = [h * slope, -h]
function frontFlippers(p) {
  p.move(reopen, 1.7)
  for (const s of both) p.fold(...horizontal(-h), up, -180 * s, flap(s))
  p.step(front)
  // On the open sheet, the new rabbit ear's center is one strip
  // width below the hinge. Mark its two sides before lifting it.
  for (const s of both) {
    for (const corner of both) p.mark(base(corner), [0, -2 * h], down, -155 * s, flap(s), 1)
  }
  p.step(front)
  for (const s of both) p.fold(...horizontal(-h), down, -180 * s, flap(s))
  p.step(front)

  // The other branch of the rabbit ear exposes the point above the
  // neighboring layer when the rim turns over.
  const stack = order((q) => -q.s * (q.flap ? (q.layer ? 7 - q.layer : 2) : 1))
  for (const s of both) {
    const ear = rabbit([0, 0], base(-1), base(1), [0, 0.5], [tipX, 0.5 - tipX], -s, 1)
    const pick = flap(s)
    for (const line of ear.lines) p.divide(...line, pick)
    p.move((q, c) => (pick(q) ? ear.motion(q, c) : null), 1.7, stack)
  }
  p.step(front)
  for (const s of both) p.fold(...horizontal(-h), down, -180 * s, flap(s), 1, 'rim')
  for (const s of both) p.fold(D, E, up, -180 * s, (q) => q.rim && q.s === s && q.layer >= 2, 1, 'fin')
  p.step(front)
}

const hip = [0.405, 0]
const heel = base(1)
// Open about X and close with the corner inside. Reflect only the
// part beyond the projected diagonal, keeping its depth unchanged.
function reverseBack(q) {
  return ([x, y], t) => {
    const a = Math.PI * Math.min(t, 1 - t)
    const c = Math.cos(a)
    const m = (h / (w - hip[0])) * c
    const z = q.s * y * Math.sin(a)
    const offset = t > 0.5 && q.back ? (2 * (m * (x - hip[0]) + c * y)) / (1 + m * m) : 0
    return [x - m * offset, c * y - offset, z]
  }
}

function hindFlippers(p) {
  const corner = [w, 0]
  p.mark([0.5, -h], corner, heel)
  p.step(front)
  p.mark([0.165, -h], corner, heel)
  p.step(front)
  p.mark(...vertical(0.47), right)
  p.step(front)
  p.divide(hip, heel)
  p.tag('back', (c) => side(hip, heel, c) > 0)
  const stack = order((q) => -q.s * (q.back ? 1 : 2))
  p.move(reverseBack, 2, (ps) => stack([...ps.filter((q) => !q.back), ...ps.filter((q) => q.back).reverse()]))
  p.step(front)
  p.mark([0.59, -0.32], [0.7, -0.2], heel, -160)
  p.step(front)
  // The perpendicular bisector brings the corner to the rear toe.
  const [x, y] = heel.map((v, i) => (v + toe[i]) / 2)
  const crease = [
    [x, y],
    [x + toe[1] - heel[1], y + heel[0] - toe[0]],
  ]
  p.mark(...crease, heel)
  p.step(front)
  p.fold(...crease, heel, -124, undefined, 1, 'hind')
  p.step(front)
  p.move((q) => (q.hind ? around(...crease, heel, -56) : null))
  p.step(front)
}

function headAndNeck(p) {
  const taper = [-1 + h / b, -h]
  p.mark(left, taper, down, 150)
  p.step(front)
  for (const s of both) p.fold(left, taper, down, -180 * s, face(s))
  p.step(front)
  for (const x of [-0.305, -0.665, -0.817]) {
    p.mark(...vertical(x), left)
    p.step(front)
  }
  p.fold(...vertical(-0.817), left, 180, undefined, 1, 'mouth')
  p.step(front)
  const jaw = axis([-0.754, 0], -60)
  p.mark(...jaw, right, 160, (q) => q.mouth)
  p.step(front)
  p.fold(...jaw, right, 180, (q) => q.mouth)
  p.step(front)
  p.mark(...vertical(-0.8), left)
  p.step(front)
  p.fold(...axis([-0.665, 0], 100), left, 180, undefined, 1, 'head')
  p.step(front)
  p.fold(...axis([-0.638, 0], 112), right, 180, (q) => q.head)
  p.step(front)
  p.mark(...vertical(-0.36), left)
  p.step(front)
  p.fold(...axis([-0.305, 0], 110), left, 180, undefined, 1, 'neck')
  p.step(front)
  p.fold(...axis([-0.202, 0], 89), right, 180, (q) => q.neck)
  p.step(front)
}

// Apply the three parallel hinges from the tip inward. Each crease
// carries the portion already folded before the whole flipper opens.
const pleats = [0.211, 0.25, 0.29].map((depth, i) => ({
  line: [
    [0, -depth],
    [1, -depth - 0.55],
  ],
  angle: i === 1 ? -32 : 16,
}))
function fan(s, point) {
  const turns = pleats
    .filter(({ line }) => side(...line, point) < 0)
    .map(({ line, angle }) => rotation(...line, angle * s))
    .reverse()
  const open = rotation(D, E, s * 45)
  return (v, t) =>
    open(
      turns.reduce((point, turn) => turn(point, t), v),
      t,
    )
}

function finish(p) {
  const arm = (s) => (q) => q.s === s && q.fin
  const foot = (s) => (q) => q.s === s && !q.fin
  for (const s of both) p.mark(D, E, down, -70 * s, arm(s))
  p.step([11, 12])
  for (const { line } of pleats) {
    for (const s of both) p.mark(...line, down, -75 * s, arm(s), 0.7)
  }
  p.step(front)
  for (const s of both) p.mark(...horizontal(-0.36), down, 65 * s, foot(s))
  p.step([-15, 10])

  // Solve for the rear angle from the height of a spread front tip
  // so all four flippers finish on the same plane.
  const ankle = -0.34
  p.divide(...horizontal(ankle), (q) => !q.fin)
  const tip = p.panels
    .filter(arm(-1))
    .flatMap((q) => q.points)
    .reduce((a, b) => (a[1] < b[1] ? a : b))
  const floor = fan(-1, tip)(tip, 1)[1]
  const spread = Math.acos((floor - ankle) / (toe[1] - ankle)) / rad
  p.move(
    (q, c) => (q.fin ? fan(q.s, c) : c[1] < ankle ? rotation(...horizontal(ankle), -q.s * spread) : null),
    1.5,
  )
  p.step([-14, 10])
  p.fold(...horizontal(0.253), up, -180, undefined, 0.7)
  p.turn(rotation(O, Y, 180), 2.1, true)
  p.step([-16, 10])
}
