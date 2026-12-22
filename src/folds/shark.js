import { Paper, rotation, horizontal, vertical, O, Y, spin, side, rad } from './paper.js'
import { view, up, down, left, right, axis, both } from './bases.js'
import { cheek, lift } from './crane.js'

const quarterTurn = rotation(O, Y, 90)
const flip = rotation(O, Y, 180)
const crease = [cheek(-1), cheek(1)]
const front = (q) => q.face === 1

// Ease the two bottom corners of the triangle together. The middle
// edges open in opposite directions, remaining 45° from both corners.
// Turn the resulting diamond face on as the two halves close.
function spread(q, center) {
  const level = spin(-45)
  const s = Math.sign(level(center)[0])
  const edge = q.crossed ? s : q.top ? 1 : -1
  q.outside = !!q.top === s < 0
  q.face = q.outside || q.crossed ? -s : s
  return (v, t) => {
    const [x, y] = level(v)
    const a = s * x * Math.SQRT2,
      b = (-y - s * x) * Math.SQRT2
    const angle = (t * Math.PI) / 2
    const c = Math.cos(angle),
      r = Math.hypot(1, c)
    // Undo the part of the initial screen roll still applied by the viewer.
    return spin(45 * (1 - t))(
      quarterTurn([(a * s * c) / r, -a / r - (b * r) / 2, (b * edge * Math.sin(angle)) / 2], t),
    )
  }
}

// Open the spine until both sides are upright. Close the two halves
// again with the spine on the inside of the new diagonal. At opening
// angle a the new spine must still be theta away from both creases.
function reverseTail(p, pivot, theta) {
  const line = axis(pivot, theta)
  // Prepare the short point while the spine is open. Once the tail
  // wraps around the back we can no longer open the full centerline.
  const finBase = 0.42,
    finAngle = 71
  const dorsal = axis([finBase, 0], finAngle)
  p.divide(...dorsal, (q) => q.short)
  p.tag('dorsal', (v, q) => q.short && side(...dorsal, v) < 0)
  const sign = (q) => (q.far ? -1 : 1)
  p.divide(...line)
  p.tag('tail', (v) => side(...line, v) > 0)
  p.move((q) => rotation(...horizontal(0), -sign(q) * 90), 0.8)
  p.move(
    (q) => {
      const f = sign(q)
      if (!q.tail && !q.dorsal) return rotation(...horizontal(0), f * 90)
      const rise = Math.tan((q.dorsal ? finAngle : theta) * rad)
      const base = q.dorsal ? finBase : pivot[0]
      return ([x, , z], t) => {
        const a = ((1 - t) * Math.PI) / 2
        const c = Math.cos(a),
          s = Math.sin(a)
        const beta = 2 * Math.atan(rise * c)
        const offset = f * z
        const length = base - x - offset / rise
        return [x + length * (1 - Math.cos(beta)), -length * Math.sin(beta) - offset * c, z * s]
      }
    },
    1.1,
    (ps) => {
      const fins = ps.filter((q) => q.dorsal).reverse()
      const fixed = ps.filter((q) => !q.tail && !q.dorsal)
      const tips = ps.filter((q) => q.tail).reverse()
      return [
        ...fins.filter((q) => q.far),
        ...fixed.filter((q) => q.far),
        ...tips.filter((q) => q.far),
        ...tips.filter((q) => !q.far),
        ...fixed.filter((q) => !q.far),
        ...fins.filter((q) => !q.far),
      ]
    },
  )
}

export function shark() {
  const p = new Paper(true)
  p.mark(O, [1, -1], left)
  p.step(
    view,
    [
      [
        [-0.5, 0.5],
        [0.5, -0.5],
      ],
    ],
    -45,
  )
  p.fold(O, [1, 1], up, 180, undefined, 1, 'top')
  p.step(view, [], -45)
  p.fold(...vertical(0), left, -180, undefined, 1, 'crossed')
  p.fold(...horizontal(0), up, 180, undefined, 1, 'crossed')
  p.step(view, [], -45)
  const rank = (q) => q.face * (q.outside ? 2 : 1)
  p.moveThrough(spread, (ps) => ps.sort((a, b) => rank(a) - rank(b)), { view: [-25, 22], roll: -18, at: 0.6 })
  p.step(view)
  for (const s of both) p.fold(down, cheek(s), [s, -0.5], 180, front, 0.85, 'crease' + s)
  p.step(view)
  p.mark(...crease, up)
  for (const s of both) p.fold(down, cheek(s), O, 180, (q) => q['crease' + s], 0.5)
  p.step(view, [crease])
  lift(p, 1, { view: [35, 18], at: 0.64 })
  p.step(view)
  p.turn(flip, 1, true)
  p.step(view)
  for (const q of p.panels) q.face *= -1
  lift(p, 1)
  p.step(view)
  p.fold(...crease, up, 180, (q) => q.wing && front(q))
  p.step(view)
  p.fold(...crease, up, 180, (q) => !q.wing, 1, 'short')
  p.turn(flip, 1, true)
  p.step(view)
  // Only the two loose points of the bird base feed the pectoral fins.
  p.tag('left', ([x]) => x < 0)
  const root = [0, -0.515]
  for (const s of both) {
    const point = (q) => !q.outside && !q.short && !!q.left === s < 0
    p.fold(root, [s, root[1] - 0.66], down, 180, point, 1, 'fin')
  }
  p.step(view)
  p.fold(...horizontal(-0.79), down, 180, undefined, 1, 'nose')
  p.step(view)
  for (const s of both) {
    p.fold(...vertical(s * 0.254), [s, 0], 180, (q) => !q.fin)
    p.fold([0, -0.79], [s * 0.16, -0.63], [s, -1], 180, (q) => !q.fin)
  }
  p.step(view)
  p.tag('far', ([x]) => x < 0)
  p.fold(...vertical(0), right)
  p.turn(spin(90), 0.65)
  p.step(view)
  const pivot = [cheek(1)[0], 0]
  reverseTail(p, pivot, 11.25)
  p.fold(...horizontal(0), up, 180, (q) => q.dorsal, 0.55, 'parked')
  p.step(view)
  for (const s of both) p.fold(...axis(pivot, 22.5), up, 180 * s, (q) => !!q.far === s < 0, 0.8, 'wrap')
  p.step(view)
  const tuck = axis([-0.14, -0.27], 112.5)
  p.fold(...tuck, left, 180, (q) => q.wrap, 1, 'tip')
  p.step(view)
  p.fold(...axis([-0.129, -0.16], 87), right, 180, (q) => q.tip)
  p.fold(...horizontal(0), down, 180, (q) => q.parked)
  for (const s of both)
    p.fold([0.37, -0.34], [0.43, -0.365], down, 180 * s, (q) => q.fin && !!q.far === s < 0)
  p.step(view)
  for (const s of both)
    p.fold([0.384, -0.256], [0.64, -0.15], down, 77 * s, (q) => q.fin && !!q.far === s < 0)
  p.step([-8, 30])
  return p
}
