import {
  Paper,
  O,
  Y,
  rad,
  rotation,
  horizontal,
  vertical,
  middle,
  flat,
  sub,
  unit,
  dot,
  cross,
} from './paper.js'
import { view, both, b, up, down } from './bases.js'
import { rabbit } from './rabbit.js'

const corner = (s) => [2 * s, 1]
const center = (s) => [s, 0]
const knee = (s) => [s * (1 - b), b]
const order = (rank) => (ps) => ps.sort((a, b) => rank(a) - rank(b))

// Both models start with a bird base in each square of a 2:1 sheet.
// s selects a square. After the first collapse h selects the end of
// that square (lower or upper). Keep these labels through the turns.
export function doubleBird(model) {
  const dragonfly = model === 'dragonfly'
  const p = new Paper(dragonfly ? '#269a91' : true, [
    [-2, -1],
    [2, -1],
    [2, 1],
    [-2, 1],
  ])
  p.divide(...vertical(0))
  for (const q of p.panels) q.s = Math.sign(middle(q.uv)[0])
  for (const s of both) p.fold(down, corner(s), [s, -1], -180, undefined, 1, 'under')
  p.step(view)
  if (dragonfly) {
    for (const s of both) p.fold(up, center(s), corner(s), 180, undefined, 1, 'tip')
    p.step(view)
    for (const s of both) p.fold(up, center(s), down, 180, (q) => q.tip && q.s === s, 0.6)
  }
  for (const s of both) {
    const k = knee(s)
    const pick = (q) => q.s === s
    for (const end of [down, center(s), corner(s)]) p.divide(k, end, pick)
  }
  const ears = Object.fromEntries(both.map((s) => [s, rabbit(knee(s), up, down, corner(s), center(s), 1)]))
  // Collapse first with the back caught inside, then again with
  // the back flaps free. The same rabbit ear drives both positions.
  p.move(
    (q, c) => ears[q.s].motion(q, c),
    1.7,
    order((q) => q.layer * 2 + (q.under ? q.layer % 2 : 1 - (q.layer % 2))),
  )
  p.step(view)
  const openOrder = (q) => (q.under ? 0 : 1)
  undo(p, { rank: openOrder })
  p.move(
    (q) => {
      const index = q.under ? (q.layer < 2 ? 1 : 2) : q.layer
      return ears[q.s].motions[index]
    },
    1.7,
    order((q) => (q.under ? (q.layer < 2 ? 1.5 : 1.6) : q.layer)),
  )
  p.step(view)
  undo(p, { rank: openOrder })
  for (const s of both) {
    const select = (q) => q.s === s && q.under
    p.divide(...horizontal(0), select)
    p.divide(...vertical(s), select)
    for (const [H, end] of [
      [[s * b, 0], down],
      [[s, 1 - b], corner(s)],
    ]) {
      p.divide(H, end, select)
      p.divide(H, up, select)
    }
    p.fold(down, corner(s), up, -90, select, 0.7)
  }
  close(p, ears, false)
  p.step(view)
  undo(p)
  close(p, ears, true)
  p.step([168, 16])
  // Open one half at a time. Fold the other out of the way while
  // spreading the pocket, then lift the lower point into the base.
  const action = p.actions.length - 1
  for (const s of [1, -1]) {
    const first = s === 1
    const pick = (q) => q.s === s
    undo(p, { select: pick, index: action })
    if (first) p.step([158, 28])
    p.fold(...vertical(0), [-s, 0], -135, (q) => !pick(q))
    spread(p, s)
    if (first) p.step([158, 28])
    p.fold(...horizontal(0), down, -180, (q) => pick(q) && q.under && Math.abs(q.rank) === 1, 1.4, 'raised')
    if (first && dragonfly) p.step([168, 16])
    p.turn(rotation(O, Y, -180 * s), 1, true)
    p.fold(...vertical(0), [-s, 0], 180, (q) => pick(q) && q.under && q.h < 0)
    if (first || dragonfly) p.step(first ? [168, 16] : view)
  }
  return p
}

// Invert the last rigid motion on each panel, including the panels
// that start perpendicular to the table.
function undo(p, { select = () => true, index = p.actions.length - 1, rank = () => 0 } = {}) {
  p.move(
    (q) => {
      if (!select(q)) return
      const { fn } = q.history[index]
      const [a, b, c] = q.points
      const [i, j, k] = q.uv.map((v) => q.history.slice(0, index).reduce((x, f) => f.fn(x, 1), v))
      const basis = (a, b, c) => {
        const u = unit(sub(b, a)),
          w = unit(cross(u, sub(c, a)))
        return [u, cross(w, u)]
      }
      const [u, v] = basis(a, b, c),
        [x, y] = basis(i, j, k)
      return (point, t) => {
        const offset = sub(point, a)
        const alpha = dot(offset, u),
          beta = dot(offset, v)
        return fn(
          i.map((n, j) => n + x[j] * alpha + y[j] * beta),
          1 - t,
        )
      }
    },
    1.2,
    order(rank),
  )
}

// The sign tells which side of the short corner crease a point lies on.
function flapDistance(h, y, z) {
  const u = h * y,
    v = -z * Math.SQRT1_2
  return 2 * Math.min(u, v) + (Math.abs(u - v) - 1) * (1 - b)
}

function close(p, ears, reverse) {
  p.move(
    (q, c) => {
      const ear = ears[q.s]
      if (!q.under) {
        const fn = ear.motions[q.layer]
        return fn ? (v, t) => fn(v, t * t * (2 - t)) : null
      }
      const h = q.layer < 2 ? -1 : 1
      q.rank = h * (h * c[1] > -c[2] * Math.SQRT1_2 ? 2 : 1)
      const moving = reverse && flapDistance(h, c[1], c[2]) > 0
      q.reverse = moving
      return ([x, y, z], t) => {
        t = t * t * (2 - t)
        const R = ear.motions[1](flat(center(q.s)), t)
        const C = ear.motions[3](flat(corner(q.s)), t)

        const N = unit(sub(flat(knee(q.s)), R))
        const D = bisector(R, C, N, q.s, t)
        return rear(h, x, y, z, R, C, D, N, moving)
      }
    },
    1.7,
    order(rank),
  )
}

// The rear layers nest between the two inside panels of the ear.
// A reversed corner sits between its two parent layers.
function rank(q) {
  if (!q.under) return q.layer
  const inner = Math.abs(q.rank) === 1
  const depth = q.reverse ? (inner ? 2 : 3) : inner ? 1 : 4
  return 1.5 + 0.1 * Math.sign(q.rank) * depth
}

// R is the moving square center. The two rear triangles share the
// radius M, which must stay at 45 degrees to both boundary rays E, D.
// Reflect just the tucked corner in the plane of its moving crease.
function rear(h, x, y, z, R, C, D, N, moving) {
  const E = unit(sub(h < 0 ? flat(down) : C, R))
  const c = Math.max(0, Math.min(1, dot(E, D)))
  const M = E.map((v, i) => ((v + D[i]) * Math.SQRT1_2) / (1 + c) + N[i] * Math.sqrt(c / (1 + c)))
  const u = h * y,
    v = -z * Math.SQRT1_2,
    m = 2 * Math.min(u, v)
  const point = R.map(
    (r, i) => r + (u - m / 2) * Math.SQRT2 * E[i] + (v - m / 2) * Math.SQRT2 * D[i] + m * M[i],
  )
  if (!moving) return point
  const ridge = sub(
    E.map((x, i) => (x + D[i]) * Math.SQRT1_2),
    M.map((x) => x * (1 - b)),
  )
  const n = unit(cross(ridge, cross(N, unit(E.map((x, i) => x + D[i])))))
  return point.map((x, i) => x - 2 * dot(M, n) * n[i] * flapDistance(h, y, z))
}

// Open one pocket with two mirrored rabbit ears. The moving plane
// through the top, J and R reflects one half of the pocket into the
// other. Finally fan the four layers apart around their common spine.
function spread(p, s) {
  const H = [s * b, 0],
    F = [s * Math.SQRT1_2, 1 - Math.SQRT1_2]
  const ear = rabbit(H, up, down, F, center(s), 1)
  const swap = rotation(up, center(s), 180)
  for (const h of both) {
    const f = h < 0 ? flat : swap
    const select = (q) => !q.under && q.s === s && (q.layer < 2 ? -1 : 1) === h
    for (const end of [up, F, center(s), down]) p.divide(f(flat(H)), f(flat(end)), select)
  }
  function pose(t) {
    const R = ear.motions[1](flat(center(s)), t)
    const J = ear.motions[3](flat(F), t)
    const n =
      t < 1e-10
        ? unit([-s, -1, 0])
        : t === 1
          ? [s, 0, 0]
          : unit(cross(sub(J, flat(up)), sub(R, flat(up)))).map((x) => s * x)
    const reflect = (v) => v.map((x, i) => x - 2 * dot(sub(v, flat(up)), n) * n[i])
    const C = reflect(flat(down))
    const D = t < 1e-10 ? [0, 0, -1] : unit(C.map((v, i) => v + flat(down)[i] - 2 * R[i]))
    const N = cross(n, D).map((x) => s * x)
    return { R, C, D, N, reflect }
  }

  const motion = (q, c) => {
    if (q.s !== s) return (v) => v
    const h = q.layer < 2 ? -1 : 1
    q.h = h
    if (q.under) {
      return ([x, y, z], t) => {
        const { R, C, D, N } = pose(t)
        return rear(h, x, y, z, R, C, D, N, q.reverse)
      }
    }
    const f = h < 0 ? flat : swap
    const a = {}
    const fn = ear.motion(a, f(c)) ?? ((v) => v)
    q.n = a.layer
    if (h < 0) return fn
    return (v, t) => pose(t).reflect(fn(swap(v), t))
  }
  p.move(
    (q, c) => {
      const fn = motion(q, c)
      const angle = q.s !== s ? -45 : q.under ? 90 * q.h : q.h < 0 ? -180 : 0
      const fan = rotation(O, Y, angle * s)
      return (v, t) => (t < 0.72 ? fn(v, t / 0.72) : fan(fn(v, 1), (t - 0.72) / 0.28))
    },
    2.5,
    order((q) => (q.s !== s ? 20 : q.under ? q.h * rank(q) : q.h < 0 ? 15 - q.n : 5 + q.n)),
  )
}

// When the two rays are nearly opposite, their sum loses precision.
// Use the perpendicular in the moving plane at that end of the fold.
function bisector(R, C, N, s, t) {
  if (t > 0.5) return unit(C.map((v, i) => v + flat(down)[i] - 2 * R[i]))
  return unit(cross(N, sub(C, flat(down)))).map((v) => v * s)
}

// Close a page while reversing the shared point through its spine.
// The crease rises from pivot with slope m on both halves of the page.
export function reverseFlap(p, s, h, turn, pick, name, m, pivot = 0.025) {
  for (const k of both) {
    const line = [
      [0, h * pivot],
      [k, h * (pivot + m)],
    ]
    p.divide(...line, (q) => pick(q) && !!turn(q) === (k !== s))
  }
  p.tag(name, ([x, y], q) => pick(q) && h * y > pivot + m * Math.abs(x))
  p.move(
    (q) => {
      const near = turn(q)
      if (!near && !(pick(q) && q[name])) return
      return ([x, y], t) => {
        const a = ((1 - t) * Math.PI) / 2
        const c = Math.cos(a)
        const u = Math.abs(x) * c,
          z = (near ? 1 : -1) * Math.abs(x) * Math.sin(a)
        const d = q[name] ? (2 * (c * (h * y - pivot) - m * u)) / (c * c + m * m) : 0
        return rotation(O, Y, (-s * a) / rad)([s * (u + m * d), y - h * c * d, z])
      }
    },
    1.7,
    (ps) => [
      ...ps.filter((q) => !turn(q) && !(pick(q) && q[name])),
      ...ps.filter((q) => !turn(q) && pick(q) && q[name]).reverse(),
      ...ps.filter((q) => turn(q) && q[name]),
      ...ps.filter((q) => turn(q) && !q[name]).reverse(),
    ],
  )
}
