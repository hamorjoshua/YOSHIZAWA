import { doubleBird, reverseFlap } from './doubleBird.js'
import { O, Y, rotation, vertical, horizontal, spin, rad } from './paper.js'
import { both, view, down, up, axis, b } from './bases.js'

const outer = (q) => q.under && q.h < 0
const inner = (q) => q.h > 0
const upper = (q) => q.under && q.h > 0

export function baldEagle() {
  const p = doubleBird('baldEagle')
  for (const s of both) {
    const on = (pick) => (q) => q.s === s && pick(q)
    for (const pick of [outer, upper]) p.fold(...vertical(0), [s, 0], 180, on(pick))
    reverseFlap(p, s, -1, on(upper), on(inner), 'leg', Math.tan(22.5 * rad), 0.035)
    reverseFlap(
      p,
      s,
      1,
      on(outer),
      on((q) => q.raised),
      'tail',
      Math.tan(23 * rad),
      0.015,
    )
    p.step(s < 0 ? [20, 16] : view)
  }
  p.turn(rotation(O, Y, 180), 1, true)
  p.fold(...vertical(0), [-1, 0], -180, undefined, 1, 'back')
  p.step(view)
  feet(p)
  p.fold(...vertical(0), [1, 0], -180, (q) => q.back)
  p.step(view)
  p.fold(...horizontal(0.5), up, 180, (q) => !q.leg, 1, 'head')
  p.step(view)
  p.fold(...horizontal(0.38), down, 180, (q) => q.head, 1, 'crown')
  p.step(view)
  for (const s of both) p.fold([s * 0.11, 0.38], [(s * b) / 2, 0.5], [s, 0], 180, (q) => q.head)
  p.step(view)
  for (const s of both) p.fold(...vertical(s * 0.27), [s, 0], 180, (q) => q.s === -s && q.open)
  p.step(view)
  p.turn(rotation(O, Y, 180), 1, true)
  p.step(view)
  for (const s of both) {
    const page = (q) => outer(q) && q.s === s && !q.tail
    p.fold(...vertical(s * 0.36), [s, 0], 180, page)
    p.step(view)
  }
  for (const s of both)
    p.fold(...axis([s * 0.323, 0], s * 75), [s, 0], 180, (q) => outer(q) && q.s === s && !q.tail)
  p.step(view)
  p.fold(...vertical(0), [-1, 0])
  p.turn(spin(-90))
  p.step(view)
  finish(p)
  // Treat the head and feet as white on both faces of the original
  // sheet. The book uses extra squash and petal folds to change color.
  p.tag('undyed', (_, q) => q.foot || q.crown)
  return p
}

const face = (q) => (q.back ? -1 : 1)
function feet(p) {
  const wing = (q) => !q.under && q.h < 0
  for (const f of both) p.fold(O, Y, [1, 0], 180 * f, (q) => wing(q) && face(q) === f, 1, 'open')
  p.step(view)
  for (const f of both) p.mark(...axis([0.46, 0.426], -45), [1, 1], 150 * f, (q) => q.leg && face(q) === f)
  p.step(view)
  for (const f of both)
    p.fold(...axis([0.5, 0.44], -45), [1, 1], 180 * f, (q) => q.leg && face(q) === f, 1, 'foot')
  p.step(view)
  for (const f of both)
    p.fold(...axis([0.45, 0.4], -45), O, 180 * f, (q) => q.foot && face(q) === f, 1, 'toe')
  p.step(view)
  for (const f of both) p.fold(O, Y, [-1, 0], 180 * f, (q) => q.open && face(q) === f)
  p.step(view)
}

function finish(p) {
  p.fold(...axis([-0.35, -0.45], -45), [-1, -1], 180, (q) => q.tail, 1, 'fan')
  p.fold(...axis([-0.315, -0.395], -61), O, 180, (q) => q.fan)
  p.step(view)
  for (const f of both) {
    const toe = (q) => q.toe && face(q) === f
    p.fold(...vertical(0.496), [1, 0], 180 * f, toe, 1, 'nail')
    p.fold(...axis([0.474, -0.56], 63), [0, -0.55], 180 * f, (q) => q.nail && toe(q))
  }
  p.step(view)
  p.fold(...axis([-0.145, 0], 54), [-1, 0], 180, (q) => !q.tail, 1, 'lift')
  p.fold(...axis([-0.105, -0.045], 44), down, 180, (q) => q.lift)
  p.fold(...vertical(0.62), [1, 0], -180, undefined, 1, 'beak')
  p.fold(...axis([0.583, 0], 85), O, -180, (q) => q.beak)
  p.fold(...axis([0.634, 0], -45), [1, 0], 180, (q) => q.beak)
  p.step(view)
  for (const f of both)
    p.fold(...axis([0.325, -0.485], 32), down, 180 * f, (q) => q.leg && face(q) === f, 1, 'ankle')
  p.step(view)
  for (const f of both) p.fold(...axis([0.325, -0.485], 32), up, 148 * f, (q) => q.ankle && face(q) === f)
  p.step([-29, 9])
}
