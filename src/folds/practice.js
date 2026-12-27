import { Paper, dot, sub, mix, side, horizontal } from './paper.js'
import { left, right, down, reversePoint, axis } from './bases.js'
import { squareBase } from './crane.js'
import { sink } from './sink.js'
import { rabbit } from './rabbit.js'

// Practice on one triangle, without the layers that usually support it.
// The three bisectors meet at the incenter. Drop a perpendicular from
// there to the right edge for the short crease that lets the ear lie flat.
function triangle(tip) {
  const p = new Paper(true, [left, tip, right])
  p.colorSideUp = true
  const edge = sub(right, tip)
  const a = Math.hypot(...edge)
  const b = Math.hypot(...sub(left, tip))
  const center = tip.map((v, i) => (a * left[i] + b * right[i] + 2 * v) / (a + b + 2))
  const foot = mix(tip, right, dot(sub(center, tip), edge) / dot(edge, edge))
  const ear = rabbit(center, left, right, tip, foot, 1)
  for (const line of ear.lines) p.divide(...line)
  p.step([-18, 29], ear.lines)
  p.move(ear.motion, 1, (ps) => ps.sort((a, b) => a.layer - b.layer))
  p.step([-18, 29])
  return p.compile()
}

// Give both reverses the same folded diamond. The sign of the diagonal
// decides whether the folded point ends up between or outside the cheeks.
function reverse(outside) {
  const p = new Paper(true, [left, [0, -0.5], right, [0, 0.5]])
  const x = 0.36
  const slope = outside ? 1 : -1
  const root = [x, 0]
  const reach = (1 + slope * x) / 3
  const line = [root, [x - slope * reach, -reach]]
  p.fold(left, right, [0, 1], 180, undefined, 1, 'front')
  p.divide(...line)
  p.tag('tip', (v) => side(...line, v) > 0)
  p.step([-12, 38], [line])
  const order = (q) => (q.front ? 1 : -1) * (!!q.tip === outside ? 2 : 1)
  p.move(
    (q) =>
      ([u, v], t) => {
        const a = Math.PI * Math.min(t, 1 - t)
        const c = Math.cos(a)
        const point = [u, v * c, (q.front ? -v : v) * Math.sin(a)]
        return t > 0.5 && q.tip ? reversePoint(point, x, slope * c) : point
      },
    1,
    (ps) => ps.sort((a, b) => order(a) - order(b)),
  )
  p.step([-12, 38])
  return p.compile()
}

// Fold the same two layers back twice. Only the part that crossed the
// first crease comes forward again, leaving a wedge at the joint.
function crimp() {
  const p = new Paper(true, [left, [0, -0.42], right, [0, 0.42]])
  p.fold(left, right, [0, 1])
  p.step([-12, 24])
  p.fold(...axis([0.15, 0], 105), right, 180, undefined, 1, 'tip')
  p.step([-12, 24])
  p.fold(...axis([-0.05, 0], 82), left, 180, (q) => q.tip)
  p.step([-12, 24])
  return p.compile()
}

function openSink() {
  const p = squareBase(true)
  p.colorSideUp = true
  const y = -0.32
  p.mark(...horizontal(y), [0, 1])
  p.tag('top', ([, v]) => v > y)
  p.step(
    [-15, 21],
    [
      [
        [y, y],
        [-y, y],
      ],
    ],
  )
  sink(p, y, (q) => 2 * q.face)
  return p.compile()
}

export const practice = {
  openSink: openSink(),
  crimp: crimp(),
  symmetric: triangle(down),
  scalene: triangle([-0.58, -1.13]),
  inside: reverse(false),
  outside: reverse(true),
}
