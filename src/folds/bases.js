import {
  Paper,
  X,
  O,
  rotation,
  vertical,
  horizontal,
  spin,
  rad,
  side,
  dot,
  sub,
  unit,
  cross,
  flat,
} from './paper.js'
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
// In a reverse fold the two sides tilt equally away from the spine.
// Reflect the point across the projected crease in the XY plane, leaving
// depth untouched so each side stays attached along its own hinge.
export function reversePoint([x, y, z], pivot, slope) {
  const k = (2 * ((x - pivot) * slope - y)) / (1 + slope * slope)
  return [x - k * slope, y + k, z]
}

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
  p.fold(...vertical(0.342), right, 180, undefined, 0.45)
  // The loose tips are the stacks just folded over the short edges.
  // Keep all their layers together as the ears lift off the face.
  p.tag('north', ([, y]) => y > 0)
  const sign = (q) => (q.north ? 1 : -1)
  const root = [-0.08, 0]
  for (const s of both) {
    const tip = (q) => q.short && sign(q) === s
    const end = [0, s * b]
    p.divide(root, end, tip)
    p.tag('ear', (v, q) => tip(q) && side(root, end, v) * s > 0)
  }
  // Start the center fold a little so the ears have room to swing
  // past each other. Each ear hinge travels with its own half.
  const bend = 18
  const lean = (s) => rotation(O, X, -bend * s)
  p.move((q) => lean(sign(q)), 0.4)
  p.move((q) => {
    if (!q.ear) return
    const s = sign(q)
    return rotation(root, lean(s)([0, s * b, 0]), s * 92)
  })
  p.turn(over, 1, true)
  p.step(view, [], 45)
  p.move(
    (q) => rotation(O, X, q.north ? bend : 180 - bend),
    1,
    (ps) => [...ps.filter((q) => q.north), ...ps.filter((q) => !q.north).reverse()],
  )
  p.move(
    (q) => (q.ear ? rotation(root, [0, -b], sign(q) * 88) : null),
    0.55,
    (ps) => [
      ...ps.filter((q) => q.ear && q.north).reverse(),
      ...ps.filter((q) => !q.ear),
      ...ps.filter((q) => q.ear && !q.north).reverse(),
    ],
  )
  p.step(view)
  p.fold(...vertical(-0.45), left, 46)
  p.step([-22, 32])
  // Open the bottom edges below the tail hinge, independently of the ear tips.
  const baseLine = [
    [-0.45, -0.232],
    [0.342, -0.024],
  ]
  p.divide(...baseLine)
  const earLine = [root, [0.012, -0.078]]
  p.divide(...earLine, (q) => q.ear)
  p.move((q, v) => {
    const s = sign(q)
    if (q.ear && side(...earLine, v) > 0) return rotation(...earLine, -s * 29)
    if (side(...baseLine, v) < 0) return rotation(...baseLine, s * 17)
  })
  p.step([-32, 4])
  return p
}

// The duck's neck and beak each wrap around both sides of the body.
// Swing the two copies of the old hinge in opposite directions about
// the bisector. Their common spine stays perpendicular to both hinges.
function swivel(p, pivot, heading, delta, flap, select = () => true) {
  const origin = flat(pivot)
  const crease = axis(origin, heading + delta / 2)
  const sign = Math.sign(delta)
  const end = flat(axis(origin, heading)[1])
  const hinge = sub(end, origin)
  const spine = cross([0, 0, sign], hinge)
  p.divide(...crease, select)
  const cheeks = new Set()
  p.move(
    (panel, center) => {
      if (!select(panel)) return
      const turn = rotation(...crease, (panel.back ? sign : -sign) * 180)
      if (!flap(panel)) {
        if (side(...crease, center) * sign >= 0) return
        cheeks.add(panel)
        return turn
      }
      return (v, t) => {
        const next = sub(turn(end, t), origin)
        const ridge = unit(cross([0, 0, sign], next))
        const offset = sub(v, origin)
        const a = dot(offset, hinge),
          b = dot(offset, spine)
        return origin.map((x, i) => x + a * next[i] + b * ridge[i])
      }
    },
    1.65,
    (panels) => {
      const moving = panels.filter((q) => cheeks.has(q)).reverse()
      const fixed = panels.filter((q) => !cheeks.has(q) && !flap(q))
      const tips = panels.filter(flap)
      return [
        ...tips.filter((q) => q.back),
        ...moving.filter((q) => q.back),
        ...fixed,
        ...moving.filter((q) => !q.back),
        ...tips.filter((q) => !q.back),
      ]
    },
  )
}
export function duck() {
  const p = start(true, 45)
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
  swivel(p, O, -90, 45, (q) => q.point)
  p.step(view)
  const a = spin(45)([0.5, 0, 0])
  swivel(
    p,
    a,
    -45,
    -45,
    (q) => q.head,
    (q) => q.point,
  )
  p.step(view)
  for (const s of both) p.fold(...horizontal(-0.293), down, 180 * s, (q) => !!q.back === s < 0, 0.85, 'wing')
  p.step([12, 15])
  // Ease the body apart about its spine. The neck crosses the spine,
  // so only the part below it travels with the corresponding side.
  p.divide(left, right)
  p.move((q, [, y]) => (y < 0 ? rotation(O, X, q.back ? 12 : -12) : null))
  p.step([-18, 18])
  return p
}
