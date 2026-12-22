import { O, Y, horizontal, rotation, side, flat } from './paper.js'
import { both, view, down, up, b } from './bases.js'
import { squareBase, birdBase, cheek } from './crane.js'
import { sink } from './sink.js'
import { rabbit } from './rabbit.js'

const d = Math.SQRT1_2
const rim = 1 - d
const order = (rank) => (ps) => ps.sort((a, b) => rank(a) - rank(b))
const page = (s, f) => (q) => q.s === s && q.face === f
const edge = (s) => [s * rim, -d]
const shoulder = (s) => [(s * b) / 2, -0.5]
const mid = [0, -0.5]
const short = [0, -d]

// Stand one double layer on the center crease. Its folded edge swings
// down while the two raw edges remain attached to the bottom point.
// K is the moving corner of each half of the pocket.
function squash(p, s, f) {
  const select = page(s, f)
  p.divide(O, edge(s), select)
  const stand = rotation(O, Y, -90 * s * f)
  p.move(
    (q, c) => {
      if (!select(q)) return
      const h = q.outside ? -s : s
      q.h = h
      q.cover = Math.abs(c[0]) > -b * c[1]
      return (v, t) => {
        if (t < 0.4) return stand(v, t / 0.4)
        const a = (((1 - t) / 0.6) * Math.PI) / 4
        const z = d * Math.tan(a / 2)
        const K = [h * Math.sqrt(Math.max(0, rim * rim - z * z)), -d, f * z]
        const A = q.cover ? [0, -d * Math.cos(a), f * d * Math.sin(a)] : flat(down)
        const k = q.cover ? (s * v[0] + v[1]) / (rim - d) : (s * v[0]) / rim
        const u = q.cover ? 2 * (s * v[0] - k * rim) : -v[1] - k * d
        return K.map((x, i) => x * k + A[i] * u)
      }
    },
    1.6,
    order((q) => (select(q) ? f * (q.cover ? 2 : 1) : 0)),
  )
}

function precrease(p, select, f) {
  const lines = []
  for (const h of both) {
    const J = shoulder(h)
    p.mark(J, down, edge(h), f * 165, (q) => select(q) && q.h === h, 1)
    lines.push([J, down])
  }
  p.step(view, lines)
}

// Each side of the short flap is a rabbit ear. The top layer turns
// up about the cross crease as the raw edges meet on the center line.
function petalFold(p, s, f) {
  const select = page(s, f)
  const ears = {}
  for (const h of both) {
    const J = shoulder(h)
    ears[h] = rabbit(J, mid, down, short, edge(h), f, 1)
    const half = (q) => select(q) && q.h === h
    p.divide(J, down, (q) => half(q) && !q.cover)
    p.divide(J, short, (q) => half(q) && q.cover)
    p.divide(J, mid, (q) => half(q) && q.cover)
  }
  p.move(
    (q, c) => {
      if (!select(q)) return
      const J = shoulder(q.h)
      if (q.cover) q.layer = c[1] > -0.5 ? 0 : q.h * side(J, short, c) > 0 ? 2 : 3
      else q.layer = q.h * side(J, down, c) > 0 ? 1 : 0
      return ears[q.h].motions[q.layer]
    },
    1.5,
    order((q) => (select(q) ? f * (q.layer ? 6 - q.layer : q.cover ? 2 : 1) : 0)),
  )
}

function firstPocket(white) {
  const p = squareBase(white)
  p.mark(O, edge(-1), [-1, 0], 165, page(-1, 1))
  p.step(view, [[O, edge(-1)]])
  squash(p, -1, 1)
  p.step([-20, 15])
  return p
}

export function frogLily() {
  const p = firstPocket(false)
  precrease(p, page(-1, 1), 1)
  petalFold(p, -1, 1)
  p.step(view)
  squash(p, 1, -1)
  petalFold(p, 1, -1)
  p.step([150, 12])
  turnPages(p)
  p.step(view)
  for (const f of [1, -1]) {
    squash(p, f, f)
    petalFold(p, f, f)
    p.step(view)
  }
  spread(p)
  return p
}

function turnPages(p) {
  for (const f of both) {
    const turn = (q) => q.face === f && q.s === -f && q.h === f
    p.fold(O, down, [f, 0], f * 180, turn)
    for (const q of p.panels) if (turn(q)) q.h = -f
  }
}

function whitePoint(p, s, f, pause) {
  petalFold(p, s, f)
  if (pause) p.step(view)
  const select = page(s, f)
  p.fold(...horizontal(-0.5), up, 180 * f, (q) => select(q) && q.layer > 1, 1, 'center')
  p.step(view)
}

function changeFaces(p, direction) {
  for (const f of both) {
    const turn = (q) => q.face === f && q.outside
    p.fold(O, down, [f * direction, 0], f * 180, turn)
    for (const q of p.panels) if (turn(q)) q.h = -f * direction
  }
  p.step(view)
}

export function whiteLily() {
  const p = firstPocket(true)
  squash(p, 1, -1)
  turnPages(p)
  p.step(view)
  for (const f of [1, -1]) squash(p, f, f)
  p.step(view)
  precrease(p, page(1, 1), 1)
  const crease = -0.25
  p.mark(...horizontal(crease), up)
  p.tag('top', ([, y]) => y > crease)
  p.step(view, [
    [
      [-b / 4, crease],
      [b / 4, crease],
    ],
  ])
  sink(p, crease, (q) => q.face * (q.s === q.face ? 3 : q.outside ? 1 : -1))
  for (const f of [1, -1]) whitePoint(p, f, f, true)
  changeFaces(p, -1)
  for (const f of [1, -1]) whitePoint(p, -f, f, false)
  changeFaces(p, 1)
  spread(p)
  return p
}

function book(p, back = false) {
  for (const f of both) {
    const from = back ? -f : f
    p.fold(O, down, [from, 0], 180 * f, (q) => q.face === f && q.s === f)
  }
}

function cover(p, wings) {
  const pair = (f) => (q) => (wings ? q.wing && q.face === f : q.leg && q.s === f)
  for (const f of both) p.fold(...horizontal(0), up, 180 * f, pair(f), 1, 'tip')
  p.step(view, [], 180)
  for (const f of both) for (const h of both) p.fold(O, cheek(h), [h, 0], 180 * f, pair(f), 0.75, 'corner')
  p.step(view, [], 180)
}

export function waterLily() {
  const p = birdBase()
  for (const f of both) p.fold(...horizontal(-rim), up, 180 * f, (q) => q.wing && q.face === f)
  p.step(view, [], 180)
  for (const f of both) p.fold(...horizontal(-rim), down, 180 * f, (q) => q.wing && q.face === f)
  p.step(view, [], 180)
  book(p)
  p.step(view, [], 180)
  for (const f of both) p.fold(...horizontal(-rim), down, 180 * f, (q) => !q.outside && q.s === f, 1, 'leg')
  p.step(view, [], 180)
  cover(p, false)
  book(p, true)
  p.step(view, [], 180)
  cover(p, true)
  // After the page turns, the legs face left and right and the wings
  // face front and back. Open the wings before the legs.
  for (const q of p.panels) {
    q.first = q.outside
    q.tip = q.tip || q.corner
    q.xSide = q.s
    q.zSide = q.face
  }
  p.move(
    (q) =>
      ([x, y], t) =>
        turn(openPetal(q, Math.abs(x), y, 0, (t * Math.PI) / 2, q.first), t),
    1.7,
    order((q) => -q.s * (q.tip ? (q.first ? 1 : 3) : 2)),
  )
  p.step([-23, 46], [], 180)
  finish(p, 0, [6, 73])
  return p
}

const turn = rotation(O, Y, 90)

// The two halves of each petal share a ridge. At distance u from
// the spine the diagonal hinge is u below y0. Keeping that hinge
// at 45° to the ridge gives tan(beta / 2) = cos(a), where a is the
// angle between this half and the plane through the ridge.
function openPetal(q, u, y, y0, angle, reverse) {
  const a = q.first ? Math.PI / 2 - angle : angle
  const beta = 2 * Math.atan(Math.cos(a))
  const v = q.tip && reverse ? y0 - y - u : 0
  const x = u * Math.cos(angle) + (q.first ? 0 : v * Math.sin(beta))
  const z = u * Math.sin(angle) + (q.first ? v * Math.sin(beta) : 0)
  return [q.xSide * x, y + v * (1 - Math.cos(beta)), q.zSide * z]
}

// The first two points already lie sideways. Undo their reflection
// in the 45° hinge to recover the original material coordinates.
function finish(p, y0, camera) {
  p.move(
    (q) =>
      ([x, y], t) => {
        const u = q.first && q.tip ? y0 - y : Math.abs(x)
        const v = Math.abs(x) - u
        return turn(openPetal(q, u, y - v, y0, ((2 - t) * Math.PI) / 4, true))
      },
    1.5,
  )
  p.step(camera, [], 180)
}

function spread(p) {
  const y0 = p.twoTone ? -d : -2 * rim
  for (const h of both) p.divide([0, y0], [h, y0 - 1], (q) => q.h === h)
  p.tag('tip', ([x, y], q) => !q.center && y < y0 - Math.abs(x))
  if (p.twoTone) {
    // The rigid model represents the small white points with a white
    // motif on the sheet, like the two-tone ornaments on the eagle.
    const mark = y0 - 0.13
    for (const h of both) p.divide([0, mark], [h, mark + 1.3], (q) => q.tip && q.h === h)
    p.tag('undyed', ([x, y], q) => q.tip && y > mark + 1.3 * Math.abs(x))
  }
  for (const q of p.panels) {
    const g = q.outside ? q.face : q.s
    q.first = g === q.h
    const sign = q.face === q.s ? -1 : 1
    q.xSide = q.first ? q.h * sign : q.h
    q.zSide = q.first ? g : -g * sign
  }
  for (const f of both) p.fold(O, down, [f, 0], f * 180, (q) => q.first && q.face === f && q.s === f)
  p.step([-18, 10], [], 180)
  // Turn the base a quarter turn as the first pair reverses. Keep
  // each turned tip inside its own pair of covering layers.
  p.move(
    (q) =>
      q.first ? ([x, y], t) => turn(openPetal(q, Math.abs(x), y, y0, (t * Math.PI) / 2, true), t) : turn,
    1.8,
    order((q) => (q.first ? -q.xSide * (q.tip ? (q.layer ? 2 : 1) : 3) : 0)),
  )
  p.step([-32, 44], [], 180)
  p.move(
    (q) => (q.first ? null : rotation(O, Y, q.face === q.s ? 90 : -90)),
    1,
    order((q) => (q.first ? 0 : -q.h * (q.layer === 1 ? 2 : 1))),
  )
  finish(p, y0, p.twoTone ? [31, 77] : [38, 64])
}
