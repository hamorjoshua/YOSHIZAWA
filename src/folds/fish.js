import { around, vertical, rad, side, rotation, cross, unit, dot, sub, flat, O } from './paper.js'
import { start, left, right, up, down, b, both, view, shoulder, axis, reversePoint } from './bases.js'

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

// Both layers of each side rise together. The diagonal between the
// two 45° sectors keeps its angle with the moving bottom edge.
function raiseTail(p) {
  const pivot = [0.78, 0]
  const tail = axis(pivot, 45)
  const fan = axis(pivot, 135)
  p.divide(...tail)
  p.divide(...fan)
  p.tag('tail', (v) => side(...tail, v) < 0)
  p.tag('fan', (v) => side(...fan, v) < 0)
  const motion = (q) => {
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
  }
  // Keep the rest of the sheet in its locked order. At the second
  // landing the inner pair returns to its original place in the stack.
  const original = p.panels.slice()
  const stack = (raiseBoth) => () => {
    const raised = (q) => q.fan && (raiseBoth || !q.under)
    const panels = original.filter(raised)
    return [
      ...panels.filter((q) => q.far && !q.tail),
      ...panels.filter((q) => q.far && q.tail).reverse(),
      ...original.filter((q) => !raised(q)),
      ...panels.filter((q) => !q.far && q.tail).reverse(),
      ...panels.filter((q) => !q.far && !q.tail),
    ]
  }
  p.move(motion, 1.65, stack(true))
  p.step(view)
  // Reopen both halves to 45°, straighten the inner one, then
  // return the outer one to vertical once its path is clear.
  const phase = (t) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2
  p.move(
    (q) => {
      if (!q.fan) return
      const move = motion(q)
      return ([x, y], t) => {
        // Undo the reflection at the end of the first motion.
        const start = q.tail ? [pivot[0] + y, x - pivot[0]] : [x, y]
        const r = 1 - phase(3 * t) / 2 + (q.under ? -phase(3 * t - 1) : phase(3 * t - 2)) / 2
        return move(start, r)
      }
    },
    1.7,
    stack(false),
  )
}

// Open both sides around the long lower edge. As they close, the
// shared point is the reflection of the old corner across the
// lower diagonal projected into the plane between the sides.
function reverseChin(p, [c, d]) {
  const transform = (q) => {
    const sign = q.far ? -1 : 1
    return ([x, y], t) => {
      const a = Math.PI * (t - 0.5)
      const rise = Math.abs(Math.sin(a))
      const point = [x, y * rise, sign * y * Math.cos(a)]
      if (!q.chin || t <= 0.5) return point
      return reversePoint(point, d[0], (-c[1] * rise) / d[0])
    }
  }
  const order = (ps) => [
    ...ps.filter((q) => q.far && !q.chin),
    ...ps.filter((q) => q.far && q.chin).reverse(),
    ...ps.filter((q) => !q.far && q.chin).reverse(),
    ...ps.filter((q) => !q.far && !q.chin),
  ]
  p.moveThrough(transform, order, { at: 0.76, view: [24, 56] })
  p.step(view)
}

function lockSnout(p, snout) {
  const [c, corner] = snout
  const lip = [c, right]
  const angle = Math.atan2(right[1] - c[1], right[0] - c[0]) / rad
  const diagonal = Math.atan2(corner[1] - c[1], corner[0] - c[0]) / rad
  // Allow the narrow ends of both tips to bend while passing the lip.
  // The extra hinge mirrors the lip across the marked diagonal.
  const half = (diagonal - angle) * rad
  const relief = axis(c, 2 * diagonal - angle)
  const top = (q) => !q.far && !q.chin
  p.divide(...snout, (q) => q.far && !q.chin)
  p.tag('backCorner', (v, q) => q.far && !q.chin && side(...snout, v) > 0)
  p.divide(...relief, (q) => q.snout || q.backCorner)
  p.tag('rim', (v, q) => (q.snout || q.backCorner) && side(...relief, v) > 0)
  p.divide(...lip, (q) => top(q) && !q.under)
  p.tag('wall', (v, q) => top(q) && !q.under && side(...lip, v) > 0)
  const turn = rotation(...lip, 180)
  const from = rotation(c, [...c, 1], -angle)
  const to = rotation(c, [...c, 1], angle)
  const start = flat(c)
  // Work with the lip along +X in a frame that bisects the opening.
  // The two copies of the diagonal tilt by +/-a. Reflect +X about
  // their common projection to keep both triangles rigid as they meet.
  const sin = Math.sin(half),
    cos = Math.cos(half)
  const inside = (q) => {
    if (!q.snout) return q.wall ? turn : null
    return (v, t) => {
      const a = (Math.PI * t) / 2
      const s = Math.sin(a),
        co = Math.cos(a)
      const beta = 2 * Math.atan2(sin * co, cos)
      const [x, y] = sub(from(v), start)
      let u, w, z
      if (q.rim) {
        const twist = beta - 2 * half
        u = x * Math.cos(twist) - y * Math.sin(twist)
        w = x * Math.sin(twist) + y * Math.cos(twist)
        z = 0
      } else {
        // Resolve the point along the relief hinge and the diagonal.
        const k = (y * cos - x * sin) / sin
        const l = (x * Math.sin(2 * half) - y * Math.cos(2 * half)) / sin
        u = k * Math.cos(beta) + l * cos
        w = k * Math.sin(beta) + l * sin * co
        z = (q.under ? -1 : 1) * l * sin * s
      }
      return to([u, c[1] + w * co - z * s, w * s + z * co])
    }
  }
  // At full spread each half of the reversed corner lies on its own
  // wall. Leave the back corner free until this pocket is open.
  const stack = (ps) => [
    ...ps.filter((q) => !q.snout && !q.wall),
    ...ps.filter((q) => q.snout && q.under && !q.rim).reverse(),
    ...ps.filter((q) => q.wall && !q.snout).reverse(),
    ...ps.filter((q) => q.snout && !q.under && !q.rim),
    ...ps.filter((q) => q.snout && q.rim),
  ]
  p.moveThrough(inside, stack, { view: [18, 25], at: 0.55 })
  const rim = (q) => q.snout && q.rim
  const flap = (q) => q.wall || rim(q)
  const tuck = rotation(...lip, 90)
  p.move(
    (q) => (rim(q) ? tuck : null),
    0.5,
    (ps) => [...ps.filter((q) => !rim(q)), ...ps.filter(rim).reverse()],
  )
  p.move((q) => (flap(q) ? rotation(...lip, -70) : null), 0.6)
  p.step([10, 50], [snout])
  // Insert the second corner, then bring the cover down over it.
  p.fold(...relief, up, -180, (q) => q.backCorner && q.rim, 0.7)
  p.fold(...snout, up, 180, (q) => q.backCorner, 1.4)
  p.move(
    (q) => (flap(q) ? rotation(...lip, -110) : null),
    1.25,
    (ps) => [...ps.filter((q) => !flap(q)), ...ps.filter(flap).reverse()],
  )
  p.step(view)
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
  reverseChin(p, low)
  lockSnout(p, snout)
  raiseTail(p)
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
