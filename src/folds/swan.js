import { Paper, O, X, vertical, rotation, rad, side, flat } from './paper.js'
import { b, left, right, up, down, view, shoulder, both, along, axis, reversePoint } from './bases.js'

// Creases are measured on the open strip with the spine on the X axis.
// Each new reverse on the neck inherits all the earlier ones.
const tail = { tag: 'pivot', x: b, angle: -105 }
const neck = { tag: 'neck', x: -0.2, angle: -36 }
const bend = { tag: 'long', x: -0.4, angle: 48 }
const head = { tag: 'head', x: -0.515, angle: 40 }
const crown = { tag: 'crown', x: -0.67, angle: -56 }
const hinges = [tail, neck, bend, head, crown]
const stance = 10
const reflect = (point, { x, angle }, h = 1) => reversePoint(point, x, h * Math.tan(angle * rad))

// From the central fold outward on either side, the tail is tucked in,
// the neck wraps outside, and the crown wraps around the head.
function layer(q) {
  const depth = q.pivot ? 1 : !q.neck ? 2 : !q.long ? 6 : !q.head ? 5 : q.crown ? 4 : 3
  return q.north ? depth : -depth
}

function spread(p, action, pause) {
  const open = action === 'open',
    close = action === 'close',
    stand = action === 'stand'
  const tilt = rotation(O, X, open || close ? 90 : 24)
  const motion = (q) => {
    const sequence = hinges.filter(({ tag }) => q[tag])
    const old = sequence.filter((crease) => crease !== action)
    return (v, t) => {
      // Unmap to the strip, then replay the nested reflections at
      // the current opening angle. At full spread their projections
      // all coincide with the spine, so a new hinge can reverse there.
      const [x, y] = close ? [v[0], q.north ? v[1] : -v[1]] : old.reduce((w, r) => reflect(w, r), v)
      const amount = open || stand ? t : close ? 1 - t : 1 - Math.abs(1 - 2 * t)
      const a = amount * (stand ? stance * rad : Math.PI / 2)
      const h = Math.cos(a)
      const start = [x, y * h, (q.north ? -1 : 1) * y * Math.sin(a)]
      const active = t > 0.5 ? sequence : old
      const point = active.reduceRight((w, r) => reflect(w, r, h), start)
      return stand ? point : tilt(point, open || close ? amount : Math.sin(a))
    }
  }
  const stack = (ps) => {
    if (open || close) {
      const flatOrder = [...ps.filter((q) => !q.north).reverse(), ...ps.filter((q) => q.north)]
      return open ? flatOrder : flatOrder.sort((a, b) => layer(a) - layer(b))
    }
    const moving = (q) => q[action.tag]
    const next = [...ps.filter((q) => !moving(q)), ...ps.filter(moving).reverse()]
    return next.sort((a, b) => layer(a) - layer(b))
  }
  if (stand) p.move(motion)
  else if (pause) p.moveThrough(motion, stack, pause)
  else p.move(motion, open || close ? 1 : 1.9, stack)
}

function reverseNeck(p, crease, previous, pause) {
  // Locate the new hinge on the already folded neck. The left tip
  // identifies which side of the line must turn, even after a flip.
  const project = (v) => previous.reduceRight((w, r) => reflect(w, r), flat(v))
  const line = axis([crease.x, 0], crease.angle).map(project)
  const select = (q) => !previous.length || q[previous.at(-1).tag]
  const sign = side(...line, project(left))
  p.divide(...line, select)
  p.tag(crease.tag, (v, q) => select(q) && side(...line, v) * sign > 0)
  spread(p, crease, pause)
}

export function swan() {
  const p = new Paper('#75bdae')
  p.fold(left, right, up, 180, undefined, 1, 'north')
  p.step(view, [], -45)
  for (const s of both) p.fold(left, shoulder(-1), down, 180 * s, (q) => !!q.north === s > 0, 1, 'kite')
  p.step(view, [], -45)
  p.move(
    (q) => (q.north ? rotation(O, X, -180) : null),
    1,
    (ps) => [...ps.filter((q) => !q.north), ...ps.filter((q) => q.north).reverse()],
  )
  p.step(view, [], -45)
  p.fold(...vertical(b), right, 180, undefined, 1, 'end')
  p.step(view, [], -45)
  const mid = b - (1 - b) / 2,
    pleat = b - (1 - b) / 4
  p.mark(...vertical(mid), left, 170, (q) => q.end)
  p.step(
    view,
    [
      [
        [mid, -(b - mid)],
        [mid, b - mid],
      ],
    ],
    -45,
  )
  p.fold(...vertical(pleat), left, 180, (q) => q.end, 1, 'tail')
  p.step(view, [], -45)
  p.fold(left, right, up, 180)
  p.step(view)
  // Give the little triangle room to pivot between the two sides.
  spread(p, 'open')
  p.fold(...vertical(b), right, -180, (q) => q.tail, 0.7, 'short')
  for (const s of both) {
    const line = axis([b, 0], s * tail.angle)
    const select = (q) => q.short && !!q.north === s > 0
    p.divide(...line, select)
    p.tag(tail.tag, (v, q) => select(q) && side(...line, v) * s < 0)
  }
  spread(p, 'close')
  p.step([16, 18])
  const slope = Math.tan(11.8 * rad)
  for (const s of both) p.fold(left, [0, -slope], down, 180 * s, (q) => !!q.north === s > 0, 1, 'slim')
  p.step(view)
  const base = [neck.x, 0]
  // Aim at the middle of the tail at the height of its tip. The tip
  // and its target must be equidistant from the next neck pivot.
  const reach = neck.x - left[0]
  const drop = (1 - b) / 4
  const run = reach + Math.sqrt(reach ** 2 - drop ** 2)
  const skew = drop / run
  const y = (-reach * slope) / (1 + slope * skew)
  const mark = [base, [neck.x + skew * y, y]]
  p.mark(...mark, left, 180)
  p.step(view, [mark])
  const crease = axis(base, neck.angle)
  p.mark(...crease, left)
  p.step(view, [[base, along(base, neck.angle, 0.374)]])
  reverseNeck(p, neck, [], { at: 0.85, view: [20, 35] })
  p.step([10, 21])
  reverseNeck(p, bend, [neck])
  p.step(view)
  spread(p, 'open')
  p.step([-12, 30])
  p.fold(...vertical(-0.58), left, 180, (q) => q.long, 1, 'tip')
  p.step([-10, 32])
  p.fold(...vertical(-0.48), right, 180, (q) => q.tip, 1, 'bill')
  p.step([12, 29])
  p.fold(...vertical(-0.762), left, 180, (q) => q.bill)
  p.step([12, 30])
  spread(p, 'close')
  p.step(view)
  reverseNeck(p, head, [neck, bend])
  p.step(view)
  reverseNeck(p, crown, [neck, bend, head])
  // Fold the exposed feather stack twice, clear of the neck. The
  // second crease carries the first one along as the wing opens.
  const wingBase = [-0.07, 0.057]
  const secondary = [wingBase, [b, -0.08]]
  const wing = [wingBase, [b, -0.19]]
  const feather = (s) => (q) => q.slim && !q.neck && !!q.north === s > 0
  for (const s of both) p.fold(...secondary, up, 180 * s, feather(s), 0.75, 'second')
  p.step(view)
  for (const s of both) p.fold(...wing, up, 180 * s, feather(s), 0.75, 'wing')
  spread(p, 'stand')
  p.step([-17, 26])
  p.move((q) => {
    if (!q.wing) return
    const s = q.north ? 1 : -1
    // Both wing hinges now lie on the tilted side of the standing swan.
    const lean = rotation(O, X, -s * stance)
    const lift = rotation(...wing.map((v) => lean(flat(v))), -s * 108)
    if (!q.second) return lift
    // At rest the wing has turned through 180 degrees. Reflect the
    // secondary crease into that frame and let the tip trail the wing.
    const local = rotation(...wing, 180 * s)
    const fan = rotation(...secondary.map((v) => lean(local(flat(v)))), -s * 70)
    return (v, t) => lift(fan(v, t * t), t)
  })
  p.step([25, 25])
  return p
}
