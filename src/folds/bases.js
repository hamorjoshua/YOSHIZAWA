import { Paper, X, O, rotation, vertical, horizontal, spin, rad } from './paper.js'
export const b = Math.SQRT2 - 1
export const left = [-1, 0],
  right = [1, 0],
  up = [0, 1],
  down = [0, -1]
export const over = rotation(O, X, 180)
export const view = [-12, 16]
export const both = [-1, 1]
export const shoulder = (s) => [b, s * (1 - b)]
export const axis = (center, angle) => [
  center,
  [center[0] + Math.cos(angle * rad), center[1] + Math.sin(angle * rad)],
]
export const along = (origin, angle, distance) => [
  origin[0] + distance * Math.cos(angle * rad),
  origin[1] + distance * Math.sin(angle * rad),
]
export function kite(p, angle = 180) {
  for (const s of both) p.fold(left, shoulder(s), [0, s], angle, undefined, 0.95, 'kite')
}
export function start(white, roll) {
  const p = new Paper(white)
  p.mark(left, right, down)
  p.step(view, [[left, right]], roll)
  kite(p)
  p.step(view, [], roll)
  return p
}
export function mouse() {
  const p = start(true, 135)
  p.turn(over, 1, true)
  p.step(view, [], 45)
  p.fold(...vertical(b), right, 180, undefined, 1, 'cap')
  p.step(view, [], 45)
  p.turn(over, 1, true)
  p.step(view, [], 135)
  for (const s of both) p.fold([b, 0], [0, s * b], shoulder(s), 180, undefined, 1, 'short')
  p.step(view, [], 135)
  // The two loose tips on top are the original north and south
  // corners. Keep them with their material halves across the center fold.
  p.tag('north', ([, y]) => y > 0)
  for (const s of both)
    p.fold([0.09, 0], [0, s * b], right, 180, (q) => q.kite && !!q.north === s > 0, 0.6, 'ear')
  p.fold(...vertical(0.342), right, 180, undefined, 0.45)
  p.turn(over, 1, true)
  p.step(view, [], 45)
  p.move(
    (q) => (q.north ? null : rotation(O, X, -180)),
    1,
    (ps) => [...ps.filter((q) => !q.north).reverse(), ...ps.filter((q) => q.north)],
  )
  p.step(view)
  p.fold(...vertical(-0.45), left, 46)
  p.step([-22, 32])
  const tilt = rotation([0.09, 0], [0, -b], 28)
  p.move((q) => (q.ear ? (q.north ? tilt : rotation([0.09, 0], [0, -b], -28)) : null))
  p.step([23, 18])
  return p
}
export function duck() {
  const p = start(false, 45)
  p.fold(...vertical(0), left, -180, undefined, 1, 'point')
  p.turn(over, 0.75, true)
  p.step([10, 15])
  p.mark(...vertical(0.5), right)
  p.step(view, [
    [
      [0.5, -0.5],
      [0.5, 0.5],
    ],
  ])
  p.fold(...vertical(0.75), right, 180, (q) => q.point, 1, 'beak')
  p.step(view)
  p.fold(...vertical(0.6875), left, 180, (q) => q.beak)
  p.step(view)
  p.fold(...vertical(0.5), right, 180, (q) => q.point, 1, 'head')
  p.step([9, 15])
  p.fold(left, right, up, -180, undefined, 1, 'back')
  p.step(view)
  // Swivel the neck. Open the old fold and close on a new line
  // through the same pivot, angled half the desired change of heading.
  p.fold(...vertical(0), right, 180, (q) => q.point, 0.65)
  p.fold(...axis(O, -67.5), left, 180)
  p.step(view)
  const a = spin(45)([0.5, 0, 0]),
    heel = spin(45)([0.5, -0.5 * b, 0])
  p.fold(a, heel, O, 180, (q) => q.head, 0.65)
  p.fold(...axis(heel, 112.5), [1, 1], 180, (q) => q.point)
  p.step(view)
  for (const s of both) p.fold(...horizontal(-0.293), down, 180 * s, (q) => !!q.back === s < 0, 0.85, 'wing')
  p.step([12, 15])
  p.move((q) => (q.wing ? rotation(...horizontal(-0.293), q.back ? -18 : 18) : null))
  p.step([-18, 18])
  return p
}
