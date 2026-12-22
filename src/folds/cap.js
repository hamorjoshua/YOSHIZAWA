import { Paper, rotation, horizontal, vertical, side, O, Y, around } from './paper.js'
import { both, up, down, left, right, view } from './bases.js'

const flip = rotation(O, Y, 180)
const diagonal = [O, [-1, -1]]
const band = horizontal(-1)

// The two layers share the folded top edge. As the near half turns a
// page, carry that edge on the unit sphere, keeping it at 45 degrees
// to both the moving diagonal and the stationary one.
function squash(p, first) {
  const select = (q) => !!q.first === first
  const moving = (q) => !!q.back !== first
  p.divide(...diagonal, select)
  p.tag('inside', (c, q) => select(q) && side(...diagonal, c) < 0)
  const motion = (q) => {
    if (!select(q) || (!moving(q) && !q.inside)) return
    if (!q.inside) return flip
    return ([x, y], t) => {
      const c = Math.cos(t * Math.PI),
        s = Math.sin(t * Math.PI)
      const a = (2 * (1 + c)) / (3 + c)
      const edge = [-a, a - 1, (2 * s) / (3 + c)]
      const d = moving(q) ? [-c, -1, s] : [-1, -1, 0]
      return d.map((value, i) => -y * value + (y - x) * edge[i])
    }
  }
  const order = (ps) => {
    const rank = (q) => (!select(q) ? 0 : moving(q) ? (q.inside ? 3 : 2) : q.inside ? 1 : 0)
    return ps.sort((a, b) => rank(a) - rank(b))
  }
  if (first) p.moveThrough(motion, order, { view: [22, 23] })
  else p.move(motion, 1.65, order)
}

const front = (q) => !q.back
const brim = (q) => q.back
function narrow(p, select) {
  for (const s of both) p.fold(...vertical(s / 2), [s, 0], 180, select, 0.8, 'side')
}

// The front and back roof panels tilt apart about their horizontal
// edges. The two inner triangles on each side share a ridge O–M–Q.
// Carry the band with the roof corner R, keeping its bottom corner S
// one unit from both R and Q. Use half the sheet width as two units.
function openCrown(p) {
  p.divide(...horizontal(-0.5), (q) => !q.bill)
  for (const s of both) p.divide([0, -1], [s / 2, -0.5], (q) => q.inside && !q.side)
  p.move((panel, [cx, cy]) => {
    const f = panel.back ? 1 : -1
    const h = Math.sign(cx)
    const inside = panel.inside && !panel.side
    return ([x, y, z], t) => {
      // First open the roof flat, then swing the lower half of
      // each ridge down to square off the sides of the crown.
      const open = Math.min(t / 0.625, 1)
      const drop = Math.max(0, (t - 0.625) / 0.375)
      const alpha = (Math.sin((open * Math.PI) / 2) * Math.PI) / 2
      const c = Math.cos(alpha),
        s = Math.sin(alpha)
      const mx = (s * s) / (1 + c * c),
        my = (-2 * c) / (1 + c * c)
      const beta = ((1 - Math.cos((drop * Math.PI) / 2)) * Math.PI) / 2
      const qx = mx * (1 + Math.cos(beta)),
        qy = 2 * my - Math.sin(beta)
      // The side triangle RQS is right-angled at S. Solve for
      // the tilt of RS in the vertical plane of the band.
      const reach = -c - qy
      const tilt = Math.atan2(s, reach) - Math.acos(Math.min(1, 1 / Math.hypot(reach, s)))
      const u = Math.cos(tilt),
        v = Math.sin(tilt)
      const local = (a, b, d) => [(h * a) / 2, b / 2, (f * d) / 2]
      const X = 2 * x * h,
        Y = -2 * y
      if (panel.bill) return [x, (-c - u) / 2 - z * v, (s - v) / 2 + z * u]
      if (!inside) {
        if (cy > -0.5) return local(X, -Y * c, Y * s)
        return local(X, -c - (Y - 1) * u, s - (Y - 1) * v)
      }
      if (cy > -0.5) return local(X + (Y - X) * mx, -X * c + (Y - X) * my, X * s)
      if (Math.abs(cx) - cy < 1)
        return local(X + (2 - Y - X) * mx + (Y - 1) * qx, -X * c + (2 - Y - X) * my + (Y - 1) * qy, X * s)
      return local(X + (1 - X) * qx, -X * c - (X + Y - 2) * u + (1 - X) * qy, X * s - (X + Y - 2) * v)
    }
  }, 2.5)
}

export function cap() {
  const p = new Paper(false, [
    [-1, -2],
    [1, -2],
    [1, 2],
    [-1, 2],
  ])
  p.mark(...vertical(0), left)
  p.step(view, [
    [
      [0, -2],
      [0, 2],
    ],
  ])
  p.tag('first', ([x]) => x < 0)
  p.fold(...horizontal(0), up, -180, undefined, 1, 'back')
  p.step(view)
  p.mark(...diagonal, left)
  p.step(view, [diagonal])
  squash(p, true)
  p.step(view)
  p.turn(flip, 1, true)
  p.step(view)
  squash(p, false)
  p.step([11, 16])
  p.fold(...vertical(0), left, 180, (q) => !q.first && front(q))
  p.fold(...vertical(0), right, -180, (q) => q.first && brim(q))
  p.step(view)
  narrow(p, front)
  p.tag('right', ([x]) => x > 0)
  p.step(view)
  p.mark(...horizontal(-1.5), [0, -2], 170, front)
  p.step(view, [
    [
      [-0.5, -1.5],
      [0.5, -1.5],
    ],
  ])
  // Open the side pockets to get the doubled hem underneath them.
  for (const s of both)
    p.fold(...vertical(s / 2), O, 180, (q) => front(q) && q.side && !!q.right === s > 0, 0.6)
  p.fold(...horizontal(-1.5), [0, -2], 180, front)
  p.fold(...band, [0, -2], 100, front, 1, 'hem')
  p.step([-25, 28])
  p.move(
    (q) => (q.hem ? around(...band, [0, -2], 80) : null),
    0.7,
    (ps) => [...ps.filter((q) => !q.hem), ...ps.filter((q) => q.hem).reverse()],
  )
  narrow(p, front)
  p.step(view)
  p.turn(flip, 1, true)
  p.step(view)
  narrow(p, brim)
  p.step(view)
  p.fold(...band, [0, -2], 180, brim, 1, 'bill')
  p.step(view)
  const bill = (q) => q.bill
  for (const s of both) p.fold(O, [s / 2, -0.5], [s, 0], 180, bill)
  p.step(view)
  p.hold(band, bill, 55)
  p.fold(...horizontal(-1 / 6), up, -180, bill)
  p.fold(...horizontal(-1 / 3), up, 180, bill)
  p.release()
  p.step(view)
  p.fold(...band, up, 90, bill)
  p.step([24, 23])
  openCrown(p)
  p.step([39, 25])
  return p
}
