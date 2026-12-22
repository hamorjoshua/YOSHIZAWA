import { doubleBird, reverseFlap } from './doubleBird.js'
import { O, Y, horizontal, vertical, rotation, spin, rad } from './paper.js'
import { both, up, down, b, axis, view } from './bases.js'

export function dragonfly() {
  const p = doubleBird('dragonfly')
  for (const s of both) wings(p, s)
  p.step(view)
  p.turn(rotation(O, Y, 180), 1, true)
  p.step(view)
  for (const s of [1, -1]) body(p, s)
  finish(p)
  return p
}

function wings(p, s) {
  const step = (v = view) => {
    if (s < 0) p.step(v)
  }
  const outer = (q) => q.s === s && q.under && q.h < 0
  const inner = (q) => q.s === s && q.h > 0
  const top = (q) => q.s === s && q.under && q.h > 0
  p.fold(...vertical(0), [s, 0], 180, outer)
  step()
  p.fold(...vertical(0), [s, 0], 180, top)
  step()
  reverseFlap(p, s, -1, top, inner, 'fore', slope)
  step()
  // Keep the fold at the base of the wing clear.
  p.fold(...axis([s * 0.787, 0.24], -s * 69), [s, 0], 180, (q) => q.fore && q.s === s)
  step()
  const edge = [-s * reach, pivot + slope * reach]
  p.fold(...vertical(s * reach), [s, 0], 180, (q) => top(q) && !q.fore)
  p.fold(down, edge, [-s, 0], 180, outer)
  step()
  reverseFlap(p, s, 1, outer, (q) => q.s === s && q.raised, 'hind', slope)
  step()
  p.fold(...axis([s * 0.787, -0.24], s * 69), [s, 0], 180, (q) => q.hind && q.s === s)
  step()
  p.fold(...axis([s * 0.765, -0.24], s * 44), [s, -1], 180, (q) => q.s === s && q.hind)
  step()
}

const pivot = 0.025
const slope = Math.tan(35 * rad)
const reach = (b * (1 - pivot)) / (1 + b * slope)
function body(p, s) {
  const cover = (q) => q.s === -s && !q.under && q.h < 0
  const step = () => {
    if (s > 0) p.step(view)
  }
  p.fold(...vertical(0), [s, 0], 180, cover)
  step()
  p.fold(
    up,
    [s * reach, -pivot - slope * reach],
    [s, 0],
    180,
    (q) => q.s === -s && !q.under && q.h > 0 && !q.fore,
  )
  step()
  p.fold(down, [-s * 0.199, 0], [-s, 0], 180, cover)
  step()
  p.fold(...vertical(0), [-s, 0], 180, cover)
  if (s < 0) p.step(view)
}

function finish(p) {
  for (const s of both) p.fold(up, [s * 0.195, 0], [s, 0], 180, (q) => q.s === -s && !q.under && q.h < 0)
  p.step(view)
  p.fold(...horizontal(0.365), up, -180, undefined, 1, 'head')
  p.fold(...horizontal(0.295), down, -180, (q) => q.head)
  p.step(view)
  p.mark(...horizontal(0.5), up, 165)
  p.step(view)
  p.fold(...horizontal(0.5), up, -180)
  p.step(view)
  for (const s of both) p.fold(...axis([s * 0.084, 0.5], -s * 38), [s, 1], -180, (q) => q.head)
  p.step(view)
  for (const s of both) p.fold(...vertical(s * 0.34), [s, 0], 18)
  p.turn(spin(-34), 1)
  p.step([-12, 28])
}
