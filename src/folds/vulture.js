import {
  Paper,
  O,
  X,
  rotation,
  horizontal,
  vertical,
  spin,
  side,
  rad,
  flat,
  dot,
  cross,
  sub,
} from './paper.js'
import { both, view, up, down, left, right, axis, b } from './bases.js'
import { collapse, lift, cheek } from './crane.js'

const d = 1 - Math.SQRT1_2
const ankle = axis([0, 0.173], -52.5)

export function vulture() {
  const p = new Paper(
    true,
    [left, down, right, up].map((v) => spin(45)(flat(v))),
  )
  p.mark(...vertical(0), left, 150)
  p.mark(...horizontal(0), down, 150)
  p.mark(O, [1, 1], up, -150)
  p.divide(O, [-1, 1])
  p.turn(spin(-45))
  p.turn(rotation(O, X, 180), 0.9, true)
  p.tag('outside', ([x, y]) => Math.abs(y) > Math.abs(x))
  p.move(
    (q, [x, y]) => {
      q.face = y < 0 ? 1 : -1
      q.s = Math.sign(x)
      return collapse
    },
    1.8,
    (ps) => ps.sort((a, b) => a.face * (a.outside ? 2 : 1) - b.face * (b.outside ? 2 : 1)),
  )
  p.step(view)
  for (const s of both) lift(p, s)
  p.step(view)
  for (const s of both) p.fold(...horizontal(-d), up, s * 180, (q) => q.wing && q.face === s)
  for (const s of both) p.divide(cheek(s), [0, -2 * d], (q) => q.wing && q.sideFlap && q.s === s)
  spread(p)
  p.step(view)
  shape(p)
  head(p)
  return p
}

// Stretch one quarter of the bird base. The long point T moves on a
// unit circle, with dot(P,T) = d. Once T reaches the horizontal, the
// middle ridge M continues over the top while the long points stay put.
function stretch(t) {
  const m = -Math.cos(t * Math.PI),
    z = Math.sin(t * Math.PI)
  const T = m < 0 ? [(1 - m * m) / (1 + m * m), (2 * m) / (1 + m * m), 0] : [1, 0, 0]
  const M = [0, d * m, d * z]
  const P = [d, ...M.slice(1)]
  const W = [0, M[1] - (1 - d), M[2]]
  // Lift the inside corner R clear of the descending short flap W.
  const R = rotation(P, T, (-0.62 * z ** 6) / rad)(T.map((x) => d * x))
  // The remaining corner K must stay a fixed distance from P, R and W.
  // In units of d, project onto PR and PW, then recover the perpendicular
  // component from the squared length of PK, which is 2.
  const E = sub(R, P).map((x) => x / d),
    D = sub(W, P).map((x) => x / d)
  const h = 1 + 1 / b,
    A = dot(E, D),
    B = dot(D, D)
  const i = (B - h * A) / (B - A * A),
    j = (h - A) / (B - A * A)
  const k = t === 0 || t === 1 ? 0 : Math.sqrt(Math.max(0, (2 - i - j * h) / (B - A * A)))
  const v = cross(E, D)
  const K = P.map((x, a) => x + d * (i * E[a] + j * D[a] + k * v[a]))
  return { O, M, T, P, W, R, K }
}

// All six triangles share P. Reflect their coordinates for the left
// half and for the back, keeping each material layer distinct.
function spread(p) {
  const base = { M: [0, -d], W: down, T: down, O, K: [0, -2 * d], R: [0, -d] }
  const origin = cheek(1)
  const rank = (q) => {
    if (!q.wing) return q.face * (q.outside ? 3 : q.sideFlap ? 2 : 1)
    return q.face * (!q.sideFlap ? 6 : q.inner ? 5 : 4)
  }
  p.moveThrough(
    (q, [x, y]) => {
      const s = q.s
      q.inner = q.wing && q.sideFlap && y < Math.abs(x) - 2 * d
      let vertices
      if (!q.outside) vertices = q.sideFlap ? ['T', 'R'] : ['T', 'O']
      else if (!q.wing) vertices = ['M', 'O']
      else if (!q.sideFlap) vertices = ['M', 'W']
      else vertices = q.inner ? ['W', 'K'] : ['K', 'R']
      const [a, c] = vertices
      const reflection = [s, 1, q.face]
      const den = side(origin, base[a], base[c])
      return ([x, y], t) => {
        const { P, [a]: A, [c]: C } = stretch(t)
        const i = side(origin, [x * s, y], base[c]) / den,
          j = side(origin, base[a], [x * s, y]) / den
        return P.map((n, k) => (n + i * (A[k] - n) + j * (C[k] - n)) * reflection[k])
      }
    },
    (ps) => ps.sort((a, b) => rank(a) - rank(b)),
    { view: [-20, 28], at: 0.68 },
  )
}

function shape(p) {
  const line = [O, [-d, d]]
  const leg = (q) => q.wing && (!q.sideFlap || q.inner)
  p.fold(...axis([0.35, 0], 50), right, 180, undefined, 1, 'tail')
  p.fold(...axis([0.52, 0.24], 22.5), up, 180, (q) => q.tail)
  p.fold(...horizontal(-0.2), down, -180, (q) => q.tail, 1, 'tip')
  for (const s of both) p.fold(...line, down, 180 * s, (q) => leg(q) && q.face === s, 1, 'legs')
  p.step(view)
  p.fold(...line, left, -180, (q) => !leg(q))
  for (const f of both) p.fold(...axis([0.34, 0], 37.5), right, f * 180, (q) => q.legs && q.face === f)
  p.step(view)
  for (const f of both) p.fold(...ankle, right, f * 180, (q) => q.legs && q.face === f, 1, 'foot')
  p.fold(...horizontal(0.375), up, 180, undefined, 1, 'high')
  p.fold(...horizontal(0.295), down, 180, (q) => q.high, 1, 'head')
  p.fold(...horizontal(-0.2), up, -180, (q) => q.tip)
  p.step(view)
}

function head(p) {
  p.fold(...axis([-0.145, 0.295], 83), left, -180)
  p.step(view)
  p.fold(...axis([0, 0.49], 110), up, 180, (q) => q.head)
  p.step(view)
  p.fold(...axis([-0.052, 0.56], 155), [-0.3, 0.8], -180, (q) => q.head, 1, 'beak')
  p.step(view)
  p.fold(...vertical(-0.19), left, 180, (q) => q.beak, 1, 'hook')
  p.fold(...vertical(-0.173), right, 180, (q) => q.hook)
  p.fold(...axis([-0.242, 0.565], 45), [-0.31, 0.565], -180, (q) => q.hook)
  p.step(view)
  p.move((q) => (q.foot ? rotation(...ankle, -q.face * 20) : null))
  p.step([-25, 10])
}
