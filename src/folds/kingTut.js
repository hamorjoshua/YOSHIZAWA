import { Paper, O, Y, vertical, horizontal, rotation, spin, side, flat, cross, rad } from './paper.js'
import { both, view, up, down, left, right, axis, b } from './bases.js'
import { collapse } from './crane.js'
import { rabbit } from './rabbit.js'

// B is the foot of the waterbomb base. T and M are the tip of the
// squashed pocket and the midpoint of its spine, respectively.
const d = Math.SQRT1_2
const B = [0, -1],
  T = [0, -2 * d],
  M = [0, -d]
const shoulder = (s) => [s * b * d, -d]
const edge = (s) => [s * b, -1]
const order = (rank) => (ps) => ps.sort((a, b) => rank(a) - rank(b))
export function kingTut() {
  const p = new Paper(true, [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
  p.mark(O, [1, 1], left)
  p.fold(O, [1, -1], up, 180, undefined, 1, 'diagonal')
  p.step(view)
  p.fold(...horizontal(0), up, 180, undefined, 1, 'north')
  p.fold(...vertical(0), right, -180, undefined, 1, 'east')
  p.step(view)
  p.fold(...vertical(0), left, -180, (q) => q.east, 0.55)
  p.fold(...horizontal(0), down, 180, (q) => q.north, 0.55)
  p.fold(O, [1, -1], down, 180, (q) => q.diagonal, 0.85)
  p.move(
    (q, [x, y]) => {
      q.f = Math.sign(y)
      q.s = Math.sign(x)
      q.outer = Math.abs(y) > Math.abs(x)
      return (v, t) => {
        const [x, y, z] = collapse(v, t)
        return [x, y, -z]
      }
    },
    1.6,
    order((q) => q.f * (q.outer ? 2 : 1)),
  )
  p.step(view)
  packet(p, -1, 1, true)
  packet(p, 1, -1)
  for (const f of both) p.fold(O, B, [f, 0], 180 * f, (q) => q.f === f && q.s === -f)
  packet(p, 1, 1)
  packet(p, -1, -1)
  p.step(view)
  top(p)
  crown(p)
  headdress(p)
  face(p)
  return p
}

// Each original quadrant supplies a petal. Its side s and face f
// survive the page turns that expose the third and fourth pockets.
function packet(p, s, f, first = false) {
  const pick = (q) => q.s === s && q.f === f
  p.divide(O, edge(s), pick)
  const stand = rotation(O, Y, -90 * s * f)
  p.move(
    (q, c) => {
      if (!pick(q)) return
      q.front = Math.abs(c[0]) > -b * c[1]
      q.h = q.outer ? -s : s
      return (v, t) => {
        if (t < 0.4) return stand(v, t / 0.4)
        // After the pocket stands upright, the bottom seam C swings out.
        // The shared side vertex P stays a fixed distance from B and C.
        // Use the original panel's coordinates in triangle O-P-C.
        const a = (((1 - t) / 0.6) * Math.PI) / 4,
          z = Math.tan(a / 2)
        const P = [q.h * Math.sqrt(Math.max(0, b * b - z * z)), -1, f * z]
        const C = q.front ? [0, -2 * d * Math.cos(a), 2 * d * f * Math.sin(a)] : flat(B)
        const r = q.front ? (s * v[0] + v[1]) / (b - 1) : (s * v[0]) / b
        const k = -v[1] - r
        return P.map((x, i) => x * r + C[i] * k)
      }
    },
    1.5,
    order((q) => (pick(q) ? f * (q.front ? 6 : 5) : 0)),
  )
  if (first) p.step(view)
  // The two halves of a petal are opposite rabbit ears. Front and
  // back panels overlap here, so choose each hinge by material layer.
  const ears = {}
  for (const h of both) {
    const J = shoulder(h)
    const ear = rabbit(J, M, B, T, edge(h), f, 1)
    ears[h] = ear
    const select = (q) => pick(q) && q.h === h
    p.divide(J, B, (q) => select(q) && !q.front)
    p.divide(J, T, (q) => select(q) && q.front)
    p.divide(J, M, (q) => select(q) && q.front)
  }
  p.move(
    (q, c) => {
      if (!pick(q)) return
      if (q.front && c[1] > -d) {
        q.layer = 0
        return
      }
      q.layer = q.front ? (q.h * side(shoulder(q.h), T, c) > 0 ? 2 : 3) : c[1] < q.h * c[0] - 1 ? 1 : 0
      return ears[q.h].motions[q.layer]
    },
    1.5,
    order((q) => (pick(q) ? f * (5 + (q.layer ? 4 - q.layer : q.front ? 0 : -1)) : 0)),
  )
  if (first) p.step(view)
  p.fold(...horizontal(-d), up, 180 * f, (q) => pick(q) && q.layer > 0, 1, 'long')
  if (first) p.step(view)
}
const isFront = (q) => q.f === 1 && q.s === 1
const line = axis(B, -67.5)

function top(p) {
  p.fold(...line, left, 180, isFront, 1, 'landmark')
  p.step(view)
  p.fold(...horizontal(d - 1), up, 180, undefined, 1, 'top')
  p.step(view)
  p.fold(...horizontal(d - 1), down, 180, (q) => q.top)
  p.mark(...horizontal(d - 1), up, -170)
  p.fold(...line, right, 180, (q) => q.landmark)
  p.step(view)
}
const mask = (q) => q.long && isFront(q)
const wing = (q) => q.f !== q.s

// Each pleat consists of two sectors joined at the spine. Mark the
// bisectors while the model is flat, then fan the pleats apart.
function crown(p) {
  p.tag('left', ([x]) => x < 0)
  const rank = (q) => q.f * (q.s === q.f ? 3 : q.outer ? 1 : -1)
  const fan = (direction) => (q) => rotation(O, Y, direction * (q.left ? -1 : 1) * rank(q) * 22.5)
  const y0 = d - 1
  for (const s of both) p.divide([0, y0], [s, y0 + 1], (q) => q.top)
  p.move(fan(-1), 1.2)
  p.step([-8, 55])
  // Gather the fan into two banks. The point can pass through the
  // gap while the rest of the headdress stays below the rim.
  const ease = (t) => t * t * (3 - 2 * t)
  p.move((q) => {
    const angle = (q.left ? 1 : -1) * 68
    const a = angle * rad
    const C = [Math.cos(a), 0, Math.sin(a)]
    const start = q.left ? 180 - rank(q) * 22.5 : rank(q) * 22.5
    const gather = rotation(O, Y, start - angle)
    const spread = rotation(O, Y, angle - start)
    const point = fan(1)(q)
    return (v, t) => {
      if (t <= 0.25) return gather(v, ease(t * 4))
      if (t >= 0.75) {
        const w = gather(v)
        if (q.top) w[1] = 2 * y0 - w[1]
        return spread(w, ease((t - 0.75) * 4))
      }
      if (!q.top) return gather(v)
      t = 2 * (t - 0.25)
      const [x, y] = point(v)
      const u = Math.abs(x),
        w = y - y0
      const m = Math.min(u, w)
      const theta = Math.PI * ease(t)
      const D = [Math.sin(theta), Math.cos(theta), 0]
      // C runs along the rim and D along the turning spine. A point
      // one unit along each axis has to stay sqrt(2) from the pivot
      // and have dot product 1 with both C and D. The cross product
      // selects the solution on the original side of the bisector.
      const k = C[0] * D[0]
      const N = cross(C, D)
      const scale = Math.sign(a) * Math.sqrt((2 * k) / (1 - k))
      const diagonal = D.map((v, i) => (v + C[i] + N[i] * scale) / (1 + k))
      return D.map((v, i) => (i === 1 ? y0 : 0) + v * (w - m) + C[i] * (u - m) + m * diagonal[i])
    }
  }, 2.9)
  p.move(fan(1), 1.25, (ps) =>
    [...ps.filter((q) => !q.top), ...ps.filter((q) => q.top).reverse()].sort((a, b) => stack(a) - stack(b)),
  )
  function stack(q) {
    return rank(q) - (q.top ? 0.5 * Math.sign(rank(q)) : 0)
  }
  p.step(view)
  p.fold(...horizontal(-d), down, 180, mask)
  p.step(view)
}

function headdress(p) {
  // Open the back flap and take the wings behind the mask. This
  // leaves both edge midpoints free for the two ornaments.
  const back = (q) => q.f === -1 && q.s === -1 && q.long
  p.fold(...horizontal(-d), down, -180, back)
  for (const f of both) {
    p.fold(...axis(B, f * 26), T, -180, (q) => wing(q) && q.f === f)
  }
  p.fold(...horizontal(-d), up, -180, back)
  p.step(view)
  p.fold(...horizontal(-d), up, 180, mask)
  p.turn(spin(180), 1.1)
  p.step(view)
}

const brow = 0.87
function face(p) {
  p.fold(...horizontal(1), [0, 2], -180, (q) => !mask(q), 1, 'hood')
  p.fold(...horizontal(0.77), down, -180, (q) => q.hood)
  p.step(view)
  p.fold(...horizontal(brow), up, 180, mask, 1, 'chin')
  p.fold(...horizontal(0.573), down, 180, (q) => q.chin, 1, 'nose')
  p.fold(...horizontal(0.596), up, 180, (q) => q.nose, 1, 'beard')
  p.step(view)
  p.fold(...horizontal(0.805), down, 180, (q) => q.chin, 1, 'ridge')
  p.fold(...horizontal(0.837), up, 180, (q) => q.ridge, 1, 'lower')
  p.step(view)
  p.fold(...horizontal(0.472), down, 180, (q) => q.beard)
  p.step(view)
  for (const s of both) p.fold(...axis([s * 0.286, 0.745], s * 67), [s, 0.7], -180)
  p.step(view)
  for (const s of both) p.fold(...axis([s * 0.13, 1], -s * 43), [s, 1], -180)
  // Each point consists of four layers from two adjacent petals.
  for (const s of both) {
    const point = (q) => !q.front && q.outer === s > 0 && Boolean(q.left) === s > 0
    p.fold(...axis([0, 0.916], s * 7), up, 180, point, 1, 'ornament')
    p.fold(...horizontal(0.889), down, 180, (q) => q.ornament && point(q), 1, 'crest')
  }
  p.step(view)
  for (const s of both)
    p.fold(...axis([0, 0.922], s === 1 ? 9 : 2), up, 180, (q) => q.crest && Boolean(q.left) === (s === 1))
  p.step(view)
  for (const s of both) p.fold(...axis([s * 0.09, 1 - d], s * 42), [s, 0.28], -180)
  p.step(view)
  // Apply the hinges from the innermost pleat out. Each point below
  // the brow follows every crease above it as the mask gains depth.
  p.move((q) => {
    if (!q.chin) return
    const lift = rotation(...horizontal(brow), -12)
    const ridge = rotation(...horizontal(0.805), 24)
    const cheeks = rotation(...horizontal(0.837), -36)
    const chin = rotation(...horizontal(0.66), -9)
    return (v, t) => {
      if (q.beard) v = chin(v, t)
      if (q.lower) v = cheeks(v, t)
      if (q.ridge) v = ridge(v, t)
      return lift(v, t)
    }
  })
  p.step([-9, 10])
}
