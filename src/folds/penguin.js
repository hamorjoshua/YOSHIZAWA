import { Paper, O, Y, horizontal, vertical, rotation, middle } from './paper.js'
import { both, b, up, down, left, view, axis } from './bases.js'

const neck = [0, 2 / 3]
const head = 0.54
const back = 0.34
const chest = [0, 0.287]
const tail = 2 * back - 1
const corner = (s) => [s * (1 - b), -b]
const wing = (s) => [s * 0.236, -b]
const sideOf = (s) => (q) => q.s === s
const upper = (s) => (q) => q.s === s && q.kite && !q.back
const wingEdge = (s) => [s * 0.391, -b]
const flipper = (s) => (q) => q.flipper && q.s === s
const sideView = [-16, 9]

export function penguin() {
  const p = new Paper(true)
  p.divide(O, Y)
  for (const q of p.panels) q.s = Math.sign(middle(q.points)[0])
  bill(p)
  body(p)
  profile(p)
  shape(p)
  feet(p)
  return p
}

// The paper guide keeps a tiny pocket closed. For the rigid model we
// work on the exposed top corner, then reopen it to fold the long kite.
function bill(p) {
  p.fold(...horizontal(neck[1]), up, 180, undefined, 1, 'start')
  p.step(view)
  for (const s of both) p.fold([s, 0], neck, up, 180, sideOf(s), 1, 'edge')
  p.step(view)
  for (const s of both) p.fold([s, 0], neck, down, 180, (q) => q.edge && q.s === s, 0.6)
  p.step(view)
  p.fold(...horizontal(0.5), down, 180, (q) => q.start, 1, 'jaw')
  p.step(view)
  for (const s of both) p.mark([s / 6, 0.5], [0, 0.6], neck, 160, (q) => q.jaw)
  p.step(view)
  for (const s of both) p.mark([s, 0], neck, up, 165, sideOf(s))
  p.step(view)
  p.fold(...horizontal(0.5), up, 180, (q) => q.jaw)
  p.step(view)
  p.fold(...horizontal(0.5), down, 180, (q) => q.jaw)
  p.step(view)
  p.fold(...horizontal(0.575), up, 180, (q) => q.jaw, 1, 'little')
  for (const s of both) p.fold([s, 0], neck, up, 180, sideOf(s), 0.8)
  p.step(view)
}

function body(p) {
  for (const s of both) p.fold([s, 0], neck, down, 180, (q) => q.edge && q.s === s, 0.5)
  p.fold(...horizontal(0.575), down, 180, (q) => q.little, 0.5)
  p.fold(...horizontal(0.5), up, 180, (q) => q.jaw, 0.6)
  p.fold(...horizontal(neck[1]), down, 180, (q) => q.start, 0.7)
  for (const s of both) p.fold(up, corner(s), [s, 0], 180, sideOf(s), 1, 'kite')
  p.step(view)
  for (const s of both) p.mark(down, [s * 0.25, 0], corner(s), 165, sideOf(s))
  p.step(view)
  for (const s of both) p.mark(...vertical(s * back), corner(s), -165, sideOf(s))
  p.step(view)
  p.mark(...horizontal(tail), down, -155)
  p.step(view)
  for (const s of both) p.fold(...vertical(s * back), corner(s), -180, sideOf(s), 1, 'back')
  p.step(view)
  for (const s of both) p.fold(chest, wing(s), down, 180, upper(s), 1, 'flipper')
  p.step(view)
  for (const s of both) p.mark(chest, wingEdge(s), corner(s), 160, flipper(s))
  p.step(view)
  for (const s of both) p.fold(chest, wingEdge(s), corner(s), 180, flipper(s))
  p.step(view)
}

function profile(p) {
  p.fold(...horizontal(back - 1), down, 180, undefined, 1, 'short')
  p.fold(...horizontal(-0.555), up, 180, (q) => q.short, 1, 'stub')
  p.turn(rotation(O, Y, 180), 1, true)
  p.step([15, 15])
  p.fold(O, Y, left, 180)
  p.step(sideView)
  for (const y of [head, tail]) p.divide([0, y], [1, y - 1])
  p.tag('hood', ([x, y]) => y + x > head)
  p.tag('tail', ([x, y]) => y + x < tail)
  p.move(reverseEnds, 2.2, profileOrder)
  p.step([-25, 10])
}

// Open both halves about the spine. On closing, reflect each end in
// its projected hinge x + cos(a) * (y - pivot) = 0. Depth is unchanged
// by the reflection so both halves stay joined along the spine.
function reverseEnds(q) {
  const pivot = q.hood ? head : tail
  return ([x, y], t) => {
    const a = Math.PI * Math.min(t, 1 - t)
    const c = Math.cos(a)
    const z = q.s * x * Math.sin(a)
    const d = t > 0.5 && (q.tail || q.hood) ? (2 * c * (x + y - pivot)) / (1 + c * c) : 0
    return [c * x - d, y - d * c, z]
  }
}

// The head wraps around both sides while the tail sits between them.
function profileOrder(panels) {
  const rank = (q) => q.s * (q.hood ? 3 : q.tail ? 1 : 2)
  const body = panels.filter((q) => !q.hood && !q.tail)
  const ends = panels.filter((q) => q.hood || q.tail)
  return [...body, ...ends.reverse()].sort((a, b) => rank(a) - rank(b))
}

// Two oblique creases leave a notch between the upper bill and the
// returning tip. Round the crown while the wings are off the table.
function shape(p) {
  p.fold([-0.275, head], [-0.306, 0.476], left, 180, undefined, 1, 'beak')
  p.step(sideView)
  p.fold([-0.214, 0.462], [-0.223, 0.429], [1, -1], 180, (q) => q.beak)
  p.move((q) => (q.flipper ? rotation(chest, wing(1), q.s * 61) : null))
  p.step([29, 9])
  p.fold([-0.306, 0.475], [-0.12, head], up, -180, (q) => !q.flipper)
  p.fold([-0.076, head], [0.07, 0.47], up, -180, (q) => !q.flipper)
  p.step([10, 5])
}

function feet(p) {
  // Bisect the angle between the sloping lower edge and the flat sole.
  const joint = axis([back, -0.425], 67.5)
  const heel = [back, back - 1]
  const leg = (s) => (q) => q.s === s && !q.stub && !q.flipper
  for (const s of both) p.mark(...joint, heel, 145 * s, leg(s))
  p.step([27, 10])
  for (const s of both) p.fold(...joint, heel, 180 * s, leg(s), 1, 'toe')
  p.step([16, 6])

  // Mark the toes while the legs are flat. Each toe hinge travels
  // with its own leg when the feet spread apart.
  const toe = 0.219
  const knee = -0.42
  p.divide(...vertical(toe), (q) => q.toe)
  p.tag('toeTip', ([x], q) => q.toe && x < toe)
  p.divide(...horizontal(knee))
  const splay = (s) => rotation(...horizontal(knee), -28 * s)
  p.move((q, [, y]) => (y < knee ? splay(q.s) : null))
  p.step([45, 10])
  for (const s of both) {
    const spread = splay(s)
    const point = rotation(spread([toe, 0, 0]), spread([toe, 1, 0]), s * 22)
    p.move((q) => (q.toeTip && q.s === s ? point : null))
    p.step(s === 1 ? [-29, 8] : [-23, 11])
  }
}
