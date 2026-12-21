import { around, vertical, rad, side, rotation, cross, unit, dot, sub, flat, O } from './paper.js'
import { start, left, right, up, down, b, both, view, shoulder, axis } from './bases.js'

// Open the kite flap before reversing a shoulder. At the vertex U,
// two rays stay fixed (L and R). The shoulder S turns around R. The
// fourth ray must keep both its sector angles, so it is the reflection
// of R in the plane of L and the moving shoulder.
function reverseShoulder(p, sign) {
  const U = [0, b * sign, 0],
    R = unit(sub(flat(right), U))
  const L = unit(sub(flat(left), U)),
    S = L.map((x) => -x)
  const select = (q) => !!q.north === sign > 0
  p.divide(U, right, select)
  p.tag('pocket', (v, q) => select(q) && side(U, right, v) * sign > 0)
  const open = around(U, left, right, 180)
  p.move((q) => (select(q) && q.kite ? open : null), 0.8)
  if (sign < 0) p.step([18, 22])
  const fold = rotation(O, R, 180 * sign)
  p.move(
    (q) => {
      if (!select(q) || (!q.kite && !q.pocket)) return
      const axis = q.pocket ? S : L
      const cosine = dot(axis, R)
      const denom = 1 - cosine * cosine
      return (v, t) => {
        if (t === 0) return v
        const moving = fold(S, t)
        // A half-turn is its own inverse. Express the material point
        // in the two original crease directions, then carry both rays.
        const w = sub(q.kite ? open(v) : v, U)
        const a = (dot(w, axis) - dot(w, R) * cosine) / denom
        const b = (dot(w, R) - dot(w, axis) * cosine) / denom
        const first = q.pocket ? moving : L
        const normal = unit(cross(L, moving))
        const reflection = 2 * dot(normal, R)
        const second = q.kite ? R.map((x, i) => x - reflection * normal[i]) : R
        return U.map((x, i) => x + a * first[i] + b * second[i])
      }
    },
    1.4,
    (ps) => {
      // Place the reversed pocket under the free flap for the fin.
      const depth = (q) => (!select(q) ? 0 : q.kite && !q.pocket ? 3 : q.kite ? 2 : q.pocket ? 1 : 0)
      return ps.sort((a, b) => depth(a) - depth(b))
    },
  )
}

// Leave the inner point straight. Two 45-degree sectors on each side
// open in opposite directions while their shared tail edge swings up.
// The moving diagonal makes a 45-degree angle with that edge at all times.
function raiseTail(p) {
  const pivot = [0.78, 0]
  const tail = axis(pivot, 45)
  const fan = axis(pivot, 135)
  const outer = (q) => !q.under
  p.divide(...tail, outer)
  p.divide(...fan, outer)
  p.tag('tail', (v, q) => outer(q) && side(...tail, v) < 0)
  p.tag('fan', (v, q) => outer(q) && side(...fan, v) < 0)
  p.move(
    (q) => {
      if (!q.fan) return
      const sign = q.far ? -1 : 1
      return ([x, y], t) => {
        const phi = ((1 - Math.cos(t * Math.PI)) * Math.PI) / 4
        const c = Math.cos(phi),
          s = Math.sin(phi),
          k = 1 / (c + s)
        const h = sign * Math.sqrt(Math.max(0, 1 - k * k))
        const u = x - pivot[0]
        if (q.tail) return [pivot[0] + (u - y) * c + y * k, y * k + (u - y) * s, y * h * Math.SQRT2]
        const a = (u + y) * Math.SQRT1_2,
          b = (y - u) * Math.SQRT1_2
        return [pivot[0] + (k * a - b) * Math.SQRT1_2, (k * a + b) * Math.SQRT1_2, a * h]
      }
    },
    1.65,
    (ps) => [
      ...ps.filter((q) => !q.under && q.far && !q.tail),
      ...ps.filter((q) => q.tail && q.far).reverse(),
      ...ps.filter((q) => q.under),
      ...ps.filter((q) => q.tail && !q.far).reverse(),
      ...ps.filter((q) => !q.under && !q.far && !q.tail),
    ],
  )
}

export function fish() {
  const p = start(true, 0)
  const lines = both.map((s) => [right, [0, s * b]])
  for (const s of both) p.mark(right, [0, s * b], shoulder(s))
  p.step(view, lines)
  p.tag('north', ([, y]) => y > 0)
  reverseShoulder(p, 1)
  reverseShoulder(p, -1)
  p.step(view)
  p.fold(...vertical(0), left, -180, undefined, 1, 'under')
  p.step([16, 15])
  p.fold(left, right, down, -180, undefined, 1, 'far')
  p.step(view)
  // Reflect the top corner onto the base directly below the point
  // where the crease meets the sloping back.
  const x = b / (1 / Math.cos(22.5 * rad) + b)
  const corner = [x, b * (1 - x)],
    chin = [0, corner[1] - x * Math.tan(33.75 * rad)]
  const snout = [chin, corner],
    low = [chin, [chin[1] / Math.tan(28.125 * rad), 0]]
  p.fold(...snout, up, 180, (q) => !q.far, 1, 'snout')
  p.step([12, 16])
  p.fold(...low, down, 180, undefined, 1, 'chin')
  p.step(view)
  p.fold(...low, up, 180, (q) => q.chin)
  p.fold(...snout, down, 180, (q) => q.snout)
  p.step([12, 14], [snout, low])
  p.fold(...low, down, -102, undefined, 1, 'tuck')
  p.step([20, -22])
  p.move((q) => (q.tuck ? around(...low, down, -78) : null))
  p.step(view)
  p.fold(...snout, up, 138, (q) => !q.far, 1, 'front')
  p.step([-16, 20])
  p.move((q) => (q.front ? around(...snout, up, 42) : null))
  p.step([-35, 42])
  p.fold(...snout, up, -180, (q) => q.far)
  p.step(view)
  raiseTail(p)
  p.step(view)
  const fin = [
    [0.288, 0],
    [b, 0.17],
  ]
  for (const s of both)
    p.fold(...fin, right, s * 180, (q) => q.kite && !q.under && !!q.far === s < 0, 0.6, 'fin')
  p.step([20, 18])
  p.move((q) => (q.fin ? around(...fin, up, q.far ? -27 : 27) : null))
  p.step(view)
  return p
}
