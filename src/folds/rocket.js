import { Paper, O, Y, rotation, horizontal, vertical, around } from './paper.js'
import { collapse, petal } from './crane.js'
import { both, view, up } from './bases.js'

const bottom = [0, -1]
const corner = (s) => [s / 2, -0.5]
const order = (rank) => (ps) => ps.sort((a, b) => rank(a) - rank(b))

// Lift each double flap upright. Seen from the hinge at its shoulder,
// the two open edges are 45 degrees from both the fixed diagonal and
// the descending tip. Split them to opposite sides of the bisector.
function squash(q) {
  if (!q.flap) return
  const { s, face: f } = q
  const lift = around(bottom, corner(s), O, 90 * f)
  return (v, t) => {
    if (t <= 0.4) return lift(v, t / 0.4)
    const u = (t - 0.4) / 0.6
    const a = Math.cos((u * Math.PI) / 2)
    const b = Math.sin((u * Math.PI) / 2)
    const angle = 2 * Math.atan(a)
    const x = 1 - 2 * s * v[0],
      y = 2 * v[1] + 1
    const span = x - Math.abs(y)
    const along = (q.tip ? Math.cos(angle) : 1) * Math.abs(y) + 0.5 * span
    const across = (q.outside ? 1 : -1) * 0.5 * b * span
    const z = (q.tip ? Math.sin(angle) * y : 0) + 0.5 * a * span
    return [0.5 * s * (1 - along - across), 0.5 * (across - along - 1), Math.SQRT1_2 * f * z]
  }
}

// Use each square’s diagonal as the local vertical for a bird-base
// petal. Its bottom corner is the common center of the four feet.
const local = (s, [x, y]) => [s * x - y - 1, s * x + y]
const world = (s, [x, y, z = 0]) => [(s * (1 + x + y)) / 2, (y - x - 1) / 2, z * Math.SQRT1_2]
const d = 1 - Math.SQRT1_2
const line = (s) => [world(s, [-d, -d]), world(s, [d, -d])]

function petals(p) {
  for (const s of both) {
    const select = (q) => q.flap && q.s === s
    for (const v of line(s)) p.divide(bottom, v, select)
    p.divide(...line(s), (q) => select(q) && q.tip)
  }
  p.move(
    (q, c) => {
      if (!q.flap) return
      const { s, face: f } = q
      const [x, y] = local(s, c)
      const h = Math.sign(x)
      if (q.tip && y < -d) q.leg = true
      if (Math.abs(x) > (d * (1 + y)) / (1 - d)) {
        q.edge = true
        const lift = petal(h, q.tip, f)
        return (v, t) => world(s, lift(local(s, v), t))
      }
      if (q.leg) return around(...line(s), bottom, 180 * f)
    },
    1.7,
    order((q) => q.face * (!q.flap ? (q.outside ? 2 : 1) : (q.leg ? 7 : q.tip ? 6 : 3) + (q.edge ? 1 : 0))),
  )
}

// Turn opposite pages of the base together. This exposes the inside
// edges so the mountain folds can close without crossing a buried layer.
const onPage = (q, s) => q.s * q.face === s
function book(p, s, back = false) {
  const page = (q) => onPage(q, s)
  const turn = rotation(O, Y, (back ? 180 : -180) * s)
  p.move(
    (q) => (page(q) ? turn : null),
    0.65,
    (ps) => [
      ...ps.filter((q) => page(q) && q.face < 0).reverse(),
      ...ps.filter((q) => !page(q)),
      ...ps.filter((q) => page(q) && q.face > 0).reverse(),
    ],
  )
}

// Open the four packets about the center ridge. Turn the shoulders
// and feet about their own vertical creases, each in the frame of
// its parent panel, to splay the landing legs.
function spread(p, width) {
  const shoulder = width * 0.72
  for (const f of both) p.divide(...vertical(f * shoulder), (q) => q.face === -f)
  p.tag('shoulder', ([x]) => Math.abs(x) > shoulder)
  const open = (q) => rotation(O, Y, q.s * q.face * 45)
  const hinge = (q, at, angle, turn) => {
    const [x, , z] = turn([-q.face * at, 0, 0])
    return rotation([x, 0, z], [x, 1, z], q.s * q.face * angle)
  }
  const bend = (q) => hinge(q, shoulder, -42, open(q))
  p.move(open)
  p.move((q) => (q.shoulder ? bend(q) : null), 0.8)
  p.move((q) => (q.foot ? hinge(q, width, 68, (v) => bend(q)(open(q)(v))) : null), 0.8)
}

// Lift the exposed triangle from the level of the leg joints. Turning
// the tip halfway up this free span lets it clear the layers underneath.
// On release the tip is between the cover and the rest of the body.
// After the page turn, the original sides take the place of the faces.
function tuck(p, span, face, tag) {
  const rim = bottom[1] + span
  const tip = tag + 'Tip'
  p.divide(...horizontal(rim), face)
  p.tag(tag, ([, y], q) => face(q) && y < rim)
  for (const f of both) {
    const flap = (q) => q[tag] && face(q) === f
    p.hold(horizontal(rim), flap, -90 * f)
    p.fold(...horizontal(rim - span / 2), bottom, -180 * f, flap, 1, tip)
    p.release()
    const rank = (q) => (flap(q) ? f * (q[tip] ? 1 : 2) : 0)
    p.panels.sort((a, b) => rank(a) - rank(b))
  }
}

export function rocket() {
  const p = new Paper(true, [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
  for (const s of both) p.mark(O, [1, s], up, 170, undefined, 1)
  p.mark(...horizontal(0), up, -170)
  p.divide(...vertical(0))
  // The waterbomb uses the crane's eight sectors with the other
  // side of the paper facing out and a square aligned to the axes.
  p.move(
    (q, [x, y]) => {
      q.s = Math.sign(x)
      q.face = Math.sign(y)
      q.outside = Math.abs(y) > Math.abs(x)
      return (v, t) => {
        const [x, y, z] = collapse(v, t)
        return [x, y, -z]
      }
    },
    1.7,
    order((q) => q.face * (q.outside ? 2 : 1)),
  )
  p.step(view)
  for (const f of [1, -1])
    for (const s of both)
      p.fold(bottom, corner(s), [s, -1], 180 * f, (q) => q.face === f && q.s === s, 0.8, 'flap')
  p.step(view)
  p.divide(...horizontal(-0.5), (q) => q.flap)
  p.tag('tip', ([, y], q) => q.flap && y > -0.5)
  p.move(
    squash,
    1.9,
    order((q) => q.face * (q.flap ? (q.tip ? 4 : 3) : q.outside ? 2 : 1)),
  )
  p.step(view)
  petals(p)
  p.step(view)
  for (const f of [1, -1])
    for (const s of both)
      p.fold(...line(s), corner(s), f * 180, (q) => q.leg && q.s === s && q.face === f, 0.7)
  p.step(view)
  const width = Math.SQRT1_2 - 0.5
  // A narrow double turn leaves the foot free at its petal crease.
  for (const s of both) {
    book(p, s)
    for (const w of [2 * width, width])
      for (const f of both)
        p.fold(
          ...vertical(-f * s * w),
          [-f * s, 0],
          180 * f,
          (q) => onPage(q, s) && q.face === f,
          0.55,
          'tucked',
        )
    book(p, s, true)
  }
  p.step(view)
  for (const f of [1, -1])
    for (const s of both)
      p.fold(
        ...vertical(s * width),
        bottom,
        180 * f,
        (q) => q.leg && !q.tucked && q.face === f && q.s === s,
        0.8,
        'foot',
      )
  p.step(view)
  tuck(p, width, (q) => (q.outside && !q.tucked && !q.foot ? q.face : 0), 'center')
  p.step(view)
  book(p, 1)
  p.step(view)
  for (const f of [1, -1])
    for (const s of both) {
      const leg = (q) => q.foot && q.s === f && q.face === s
      p.fold([-s * width, -0.5], [-s * 0.386, -1], [-s * 0.42, -1], f * 180, leg, 0.75)
    }
  p.step(view)
  tuck(p, 0.5 - 2 * width, (q) => (q.foot ? 0 : q.s), 'base')
  p.step(view)
  spread(p, width)
  p.step([-28, 23])
  return p
}
