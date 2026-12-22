import { Paper, O, rotation, spin, vertical, horizontal, around, flat, side, dot, sub, rad } from './paper.js'
import { both, view, up, down, left, right, axis } from './bases.js'
import { rabbit } from './rabbit.js'

// The altitude is two units. The original apex becomes the tail,
// and the other two corners become the hind feet.
const h = 1 / Math.sqrt(3),
  L = 2 * h
const f = (q) => (q.back ? -1 : 1)
export function gerbil() {
  const p = new Paper(false, [
    [-L, -1],
    [L, -1],
    [0, 1],
  ])
  p.mark(...vertical(0), right)
  for (const s of both) p.mark(down, [s * h, 0], [s, -1])
  p.fold(...horizontal(0), up, 180, undefined, 1, 'tip')
  p.step(view, [[[0, 0], down]])
  for (const s of both) p.fold(...vertical(s * h), [s, 0], 180, undefined, 1, 'corner')
  p.fold(...vertical(0), right, -180, undefined, 1, 'back')
  p.turn(spin(90))
  p.turn(([x, y, z], t) => [x, y + h * t, z], 0.25)
  p.step(view)
  for (const s of both) p.fold(O, [1, h], right, s * 180, (q) => f(q) === s, 1, 'upper')
  p.turn(spin(-30))
  p.step(view)
  release(p)
  ears(p)
  trim(p)
  tail(p)
  legs(p)
  stance(p)
  shape(p)
  finish(p)
  return p
}
const P = [h, 1 / 3],
  A = [h / 2, 0.5],
  R = [L, 0]
const crease = axis(O, 15)
const swingSides = (p, dir) => {
  for (const s of both) p.fold(O, R, [0, dir], s * 180, (q) => q.upper && f(q) === s, 0.6)
}

// The first pass reverses just the short flap. Open it again with
// the covering layers held clear to release the long point.
function release(p) {
  p.divide(O, P, (q) => !q.upper)
  p.tag('short', (c, q) => !q.upper && side(O, P, c) > 0)
  for (let mode = 0; mode < 2; mode++) {
    swingSides(p, 1)
    const flip = rotation(O, P, 180)
    p.move((q) => (v, t) => close(q, mode && q.short ? flip(v) : v, 1 - t, mode))
    p.move(
      (q) => {
        const unfold = rotation(P, A, -90 * f(q))
        return (v, t) => close(q, unfold(v), t, mode + 1)
      },
      1.35,
      (ps) => ps.sort((a, b) => layerOrder(a) - layerOrder(b)),
    )
    swingSides(p, -1)
    if (!mode) {
      for (const s of both) p.fold(...crease, up, 180 * s, (q) => q.upper && f(q) === s, 1, 'slant')
    } else {
      for (const s of both) {
        const pick = (q) => f(q) === s && q.upper
        p.hold([O, R], pick, s * 90)
        p.fold(O, [1, h], down, -180 * s, (q) => pick(q) && q.corner)
        p.fold(...crease, up, 180 * s, pick)
        p.fold(O, R, down, 180 * s, (q) => pick(q) && q.corner)
        p.release()
      }
    }
    p.step(view)
    if (!mode) for (const s of both) p.fold(...crease, down, 180 * s, (q) => q.slant && f(q) === s, 0.6)
  }
}
function layerOrder(q) {
  return f(q) * (q.upper ? (q.corner ? 5 : 4) : q.short ? (q.tip ? 1 : 2) : 3)
}

// Resolve positions along PA (u) and across it (w). The sides fan
// out by ±a. Rotating the reversed part in the center plane through
// beta keeps its two shared edges coincident throughout the swing.
function close(q, [x, y], t, mode) {
  const a = ((1 - t) * Math.PI) / 2
  const c = Math.cos(a)
  const u = ((h - x) * Math.sqrt(3)) / 2 + (y - 1 / 3) / 2
  const w = (h - x) / 2 - ((y - 1 / 3) * Math.sqrt(3)) / 2
  const beta = 2 * Math.atan(Math.sqrt(3) * c)
  const reversed = (mode > 0 && q.short) || (mode === 2 && q.tip)
  const l = reversed ? u - h * w : 0
  const e = u + l * (Math.cos(beta) - 1),
    n = w * c + l * Math.sin(beta)
  return [h - (e * Math.sqrt(3)) / 2 - n / 2, 1 / 3 + e / 2 - (n * Math.sqrt(3)) / 2, f(q) * w * Math.sin(a)]
}
const d = (1 - h) / 2,
  I = [1 - d, d],
  K = [1, 0],
  C = [1, h],
  D = [(1 + 1 / h) / 4, (1 + h) / 4]
function ears(p) {
  swingSides(p, 1)
  reverse(p)
  swingSides(p, -1)
  const ears = {}
  for (const s of both) {
    const ear = rabbit(I, K, [0, 0], C, D, s)
    ears[s] = ear
    for (const l of ear.lines) p.divide(...l, (q) => q.corner && f(q) === s)
  }
  const earOrder = (q) => f(q) * (q.corner ? 7 + q.layer : q.upper ? 5 : q.tail ? 4 : q.tip ? 3 : 2)
  p.move(
    (q, c) => (q.corner ? ears[f(q)].motion(q, c) : null),
    1.7,
    (ps) => ps.sort((a, b) => earOrder(a) - earOrder(b)),
  )
  p.step(view)
}
const H = [h, 0],
  E = [d, h - d],
  tailEnd = [h, 1]

// Open the middle layer, turn the tip a quarter turn at A, then
// bring the sides together around the new tail crease HE.
function reverse(p) {
  p.divide([0, h], H, (q) => q.tip)
  p.tag('tail', (c, q) => q.tip && c[0] + c[1] > h)
  const open = rotation(O, P, 180)
  const tilt = rotation(A, [...A, 1], 90)
  const flatten = rotation(P, A, -90),
    stand = rotation(P, A, 90)
  p.move(
    (q) => (v, t) => flatten(close(q, q.short || q.tip ? open(v) : v, 1 - t, 2), t),
    1.25,
    (ps) => ps.sort((a, b) => Number(!!a.tip) - Number(!!b.tip)),
  )
  p.move((q) => (v, t) => stand(q.tip ? flatten(tilt(stand(v), t)) : v, t))
  p.move(
    (q) => {
      const plain = rotation(P, A, -90 * f(q)),
        back = rotation(A, [...A, 1], -90)
      if (!q.tip) return (v, t) => close(q, plain(v), t, 2)
      // Each tail panel is a triangle H-E-W. Use its signed area
      // coordinates in the moving triangle. E has the same projection
      // on both rays from H, fixing its height at (h-d) tan(a/2).
      const W = q.tail ? tailEnd : O
      const area = side(H, E, W)
      return (v, t) => {
        const u = open(plain(back(v)))
        const i = side(H, u, W) / area,
          k = side(H, E, u) / area
        const a = ((1 - t) * Math.PI) / 2,
          c = Math.cos(a),
          b = 2 * Math.atan(Math.sqrt(3) * c)
        const e = [-Math.cos(b - Math.PI / 6), -Math.sin(b - Math.PI / 6), 0]
        const m = [e[1], -e[0], 0]
        const z = Math.tan(a / 2)
        const origin = close(q, A, t, 2)
        const end = q.tail ? m : sub(close(q, O, t, 2), origin)
        return origin.map(
          (x, n) =>
            x +
            i * (h - d) * (m[n] - Math.sqrt(Math.max(0, 1 - z * z)) * e[n] + (n === 2 ? f(q) * z : 0)) +
            k * end[n],
        )
      }
    },
    1.6,
    (ps) => ps.sort((a, b) => endRank(a) - endRank(b)),
  )
}
const endRank = (q) => f(q) * (q.upper ? (q.corner ? 6 : 7) : q.tail ? 1 : q.tip ? 2 : q.short ? 3 : 4)
const tip = [h - 1, 0]

function trim(p) {
  for (const s of both) p.fold(I, R, [1, h], 180 * s, (q) => q.upper && f(q) === s, 1, 'headEdge')
  swingSides(p, 1)
  for (const s of both) p.fold(...axis(tip, 15), up, 180 * s, (q) => q.tip && f(q) === s)
  swingSides(p, -1)
  p.step(view)
}

const tailCrease = 78
function tail(p) {
  swingSides(p, 1)
  p.fold(...vertical(0), left, 180, (q) => q.tip, 1, 'rise')
  p.fold(...axis([0.021, 0], tailCrease), right, 180, (q) => q.rise)
  swingSides(p, -1)
  p.step(view)
}

// Stop during the swing to expose the two short flaps from below.
// The hinge is the bottom edge, shared with the stationary body.
function legs(p) {
  for (const s of both) p.fold(I, R, down, 180 * s, (q) => q.headEdge && f(q) === s)
  p.moveThrough(
    (q) => (q.corner ? rotation(O, R, f(q) * 180) : null),
    (ps) => [
      ...ps.filter((q) => q.corner && q.back).reverse(),
      ...ps.filter((q) => !q.corner),
      ...ps.filter((q) => q.corner && !q.back).reverse(),
    ],
    { view: [-9, -62], at: 0.34 },
  )
  for (const s of both) p.fold(O, R, down, 180 * s, (q) => q.corner && f(q) === s)
  for (const s of both)
    p.fold(...hip, left, s * 180, (q) => q.corner && q.layer >= 2 && f(q) === s, 1, 'hind')
  // Run the foreleg crease through the nose so the layers of the snout
  // meet on one ridge when they turn down in the final reverse.
  for (const s of both) p.fold(...axis(R, -17), up, s * 180, (q) => q.upper && f(q) === s)
  p.step(view)
}

const pose = 36
const hip = axis(I, 52)
const ankle = axis([0.666, -0.13], -71)
function stance(p) {
  // The two folds rotate the seat by -36°, so it ends up horizontal.
  // Slide the pleat along the baseline until it meets the feet.
  const upright = spin(pose)
  const foot = rotation(...hip, 180)(flat([1 - h, 0]))
  const floor = upright(rotation(...ankle, 180)(foot))[1]
  const width = 0.045
  const returnLine = (x) => axis([x + width, 0], 70 - pose / 2)
  const offset = upright(rotation(...returnLine(0), 180)(O))[1]
  const start = (floor - offset) / Math.sin(pose * rad)
  p.fold(...axis([start, 0], 70), left, -180, undefined, 1, 'rump')
  p.fold(...returnLine(start), right, -180, (q) => q.rump)
  for (const s of both) p.fold(...ankle, foot, s * 180, (q) => q.hind && f(q) === s)
  p.turn(upright)
  raiseTail(p)
  for (const s of both) {
    const paw = (q) => q.headEdge && f(q) === s
    p.fold(...axis([0.79, 0.427], -7), down, 180 * s, paw)
  }
  p.step(view)
}

function shape(p) {
  p.fold(...axis([0.593, 0.662], -59), [1, 1], 180, (q) => !q.hind, 1, 'neck')
  p.fold(...axis([0.558, 0.64], -62), left, 180, (q) => q.neck)
  p.step(view)
}

function finish(p) {
  // Only the upper corner belongs to the ear. The tail is on the
  // same side of the extended line, separated by the notch in the back.
  const crease = axis([0.313, 0.465], 24)
  const crest = axis([0.3, 0.466], 39)
  p.divide(...crest)
  p.tag('outer', ([x, y]) => y > 0.465 && x > 0.22 && side(...crest, [x, y]) > 0)
  p.fold(...crest, up, 180, (q) => q.outer)
  p.fold(...crease, down, 180, (q) => q.outer, 1, 'inner')
  outsideReverse(p, (q) => q.neck, nose, 0, -60, 0.045, 'snout')
  p.step(view)
  outsideReverse(p, (q) => q.tailTurn, apex, tailHeading - 2 * liftAngle, 40, 0.115, 'brush')
  p.step(view)
  for (const s of both) p.fold(...vertical(0.586), right, s * 21, (q) => q.hind && f(q) === s)
  p.move((q) => (q.inner ? around(...crease, up, 38) : null))
  p.step([-21, 12])
}

// Locate a tip by its original coordinates, even when several layers overlap.
const apex = ([, y]) => y === 1
const nose = ([x, y]) => x === 0 && y === -1
function locate(p, match) {
  const panel = p.panels.find((q) => q.uv.some(match))
  return panel.points[panel.uv.findIndex(match)]
}
const ray = (a) => [Math.cos(a * rad), Math.sin(a * rad), 0]
const tailHeading = 2 * tailCrease
const liftAngle = 23

// The tail is a folded triangle with a seam along its lower edge.
// Open one side across the pivot. Both hinges meet at the same ridge,
// which keeps its original angle to each half as it swings inside.
function raiseTail(p) {
  const tip = locate(p, apex)
  const A = ray(tailHeading)
  const B = [A[1], -A[0], 0]
  const P = tip.map((v, i) => v - 0.323 * A[i])
  const k = Math.tan(liftAngle * rad)
  const line = [P, P.map((v, i) => v + A[i] + k * B[i])]
  const offset = (v, T) => dot(sub(v, P), T)
  p.divide(
    P,
    P.map((v, i) => v + B[i]),
    (q) => q.rise && !q.back,
  )
  p.divide(...line, (q) => q.rise)
  p.tag('tailTurn', (v, q) => q.rise && offset(v, B) < k * offset(v, A))
  p.tag('openTail', (v, q) => q.rise && !q.back && offset(v, A) > 0)
  p.move(
    (q) => {
      if (!q.openTail && !q.tailTurn) return
      return (v, t) => {
        const x = offset(v, A),
          y = offset(v, B)
        const a = Math.PI * t,
          c = Math.cos(a),
          s = Math.sin(a)
        const h = k * s,
          w = Math.sqrt(1 - h * h)
        const swing = [A[0] * (1 - 2 * h * h), A[1] * (1 - 2 * h * h), 2 * h * w]
        const u = (k - k * w * c) / (k * k + w * w)
        const ridge = B.map((v, i) => u * v + (1 - k * u) * (i === 2 ? h / w : A[i]))
        const r = q.tailTurn ? y / k : x
        return P.map((v, i) => v + y * B[i] + (x - r) * ridge[i] + r * (q.back ? A[i] : swing[i]))
      }
    },
    1.65,
    (ps) => {
      const rank = (q) => (q.tailTurn ? (q.back ? 1 : 2) : q.openTail ? 3 : 0)
      return [...ps.filter((q) => !q.tailTurn), ...ps.filter((q) => q.tailTurn).reverse()].sort(
        (a, b) => rank(a) - rank(b),
      )
    },
  )
}
// A small outside reverse. The two sides bow away from each
// other about the bisector, then wrap over the outside of the tip.
function outsideReverse(p, select, tip, dir, angle, length, tag) {
  const start = ray(dir)
  const P = locate(p, tip).map((v, i) => v - length * start[i])
  const border = axis(P, dir + angle)
  const middle = axis(P, dir + angle / 2)
  const towardTip = (line, v) => side(...line, v) * angle < 0
  p.divide(...border, select)
  p.tag(tag, (v, q) => select(q) && towardTip(border, v))
  p.divide(...middle, (q) => q[tag])
  p.move(
    (q, c) => {
      if (!q[tag]) return
      const inner = towardTip(middle, c)
      const axisAngle = inner ? dir : dir + angle
      const A = ray(axisAngle),
        M = ray(dir + angle / 2)
      const det = side(O, A, M)
      return (v, t) => {
        const amount = (1 - Math.cos(t * Math.PI)) / 2
        const sweep = dir + 2 * angle * amount
        const b = ray((dir + angle + sweep) / 2)
        // The bisector D must make the same angle to the fixed edge
        // and the turning seam. Solve its projection in the tabletop.
        const r = Math.cos((rad * angle) / 2) / Math.cos((rad * (dir + angle - sweep)) / 2)
        const D = [r * b[0], r * b[1], f(q) * Math.sqrt(Math.max(0, 1 - r * r))]
        const edge = inner ? ray(sweep) : A
        const u = side(O, sub(v, P), M) / det
        const w = side(O, A, sub(v, P)) / det
        return P.map((x, i) => x + u * edge[i] + w * D[i])
      }
    },
    1.5,
    (ps) => [
      ...ps.filter((q) => q[tag] && q.back).reverse(),
      ...ps.filter((q) => !q[tag]),
      ...ps.filter((q) => q[tag] && !q.back).reverse(),
    ],
  )
}
