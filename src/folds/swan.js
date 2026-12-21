import { Paper, O, X, vertical, rotation, around, rad } from './paper.js'
import { b, left, right, up, down, view, shoulder, both, along, axis } from './bases.js'
export function swan() {
  const p = new Paper('#75bdae')
  p.fold(left, right, up, 180, undefined, 1, 'north')
  p.step(view, [], -45)
  for (const s of both) p.fold(left, shoulder(-1), down, 180 * s, (q) => !!q.north === s > 0, 1, 'kite')
  p.step(view, [], -45)
  p.move(
    (q) => (q.north ? rotation(O, X, -180) : null),
    1,
    (ps) => [...ps.filter((q) => !q.north), ...ps.filter((q) => q.north).reverse()],
  )
  p.step(view, [], -45)
  p.fold(...vertical(b), right, 180, undefined, 1, 'end')
  p.step(view, [], -45)
  const mid = b - (1 - b) / 2,
    pleat = b - (1 - b) / 4
  p.mark(...vertical(mid), left, 170, (q) => q.end)
  p.step(
    view,
    [
      [
        [mid, -(b - mid)],
        [mid, b - mid],
      ],
    ],
    -45,
  )
  p.fold(...vertical(pleat), left, 180, (q) => q.end, 1, 'tail')
  p.step(view, [], -45)
  p.fold(left, right, up, 180)
  p.step(view)
  // Pivot the tail by shifting the pleat through fifteen degrees.
  p.fold(...vertical(b), right, 180, (q) => q.tail, 0.65, 'pivot')
  p.fold(...axis([b, 0], 75), left, 180, (q) => q.pivot)
  p.step([16, 18])
  const slope = Math.tan(11.25 * rad)
  for (const s of both) p.fold(left, [0, -slope], down, 180 * s, (q) => !!q.north === s > 0, 1, 'slim')
  p.step(view)
  const base = [-0.2, 0]
  p.mark(...vertical(base[0]), left)
  p.step(view, [[base, [base[0], -0.8 * slope]]])
  const crease = axis(base, -36)
  p.mark(...crease, left)
  p.step(view, [[base, along(base, -36, 0.374)]])
  p.fold(...crease, left, 98, undefined, 1, 'neck')
  p.step([-18, 23])
  p.move((q) => (q.neck ? around(...crease, left, 82) : null))
  p.step([10, 21])
  const fold = along(base, 108, 0.2)
  const heading = 12
  p.fold(...axis(fold, 60), up, 180, (q) => q.neck, 1, 'long')
  p.step(view)
  p.hold(axis(fold, 60), (q) => q.long, 42)
  p.step([-12, 36])
  const at = (x) => along(fold, heading, x)
  const across = (x) => axis(at(x), heading + 90)
  p.fold(...across(0.18), at(0.6), 180, (q) => q.long, 1, 'tip')
  p.step([-10, 39])
  p.fold(...across(0.08), at(-0.24), 180, (q) => q.tip, 1, 'bill')
  p.step([12, 29])
  p.fold(...across(0.362), at(0.4), 180, (q) => q.bill)
  p.step([12, 30])
  p.release()
  p.step(view)
  const rise = at(0.115)
  p.fold(...axis(rise, 52), right, 180, (q) => q.long, 1, 'head')
  p.step(view)
  const crown = along(rise, 92, 0.155)
  p.fold(...axis(crown, 148), up, 180, (q) => q.head)
  const secondary = [base, [b, -0.1]]
  for (const s of both)
    p.fold(...secondary, up, 180 * s, (q) => q.slim && !q.neck && !!q.north === s > 0, 0.75, 'second')
  p.step(view)
  const wing = [base, [b, -0.19]]
  for (const s of both)
    p.fold(...wing, up, 180 * s, (q) => q.kite && !q.slim && !q.neck && !!q.north === s > 0, 0.75, 'wing')
  p.step([-17, 26])
  p.move((q) =>
    q.wing
      ? rotation(...wing, q.north ? -106 : 106)
      : q.second
        ? rotation(...secondary, q.north ? -134 : 134)
        : null,
  )
  p.step([25, 25])
  return p
}
