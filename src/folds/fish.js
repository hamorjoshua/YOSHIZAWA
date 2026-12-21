import {
  X,
  Y,
  O,
  crease,
  motion,
  reverse,
  sequence,
  sub,
  vertices,
  mix,
  hinge,
  transform,
  rotate,
} from './paper.js'
import { kite } from './bases.js'

function snout(flat, folded) {
  const f = motion(flat, folded, { 16: 9 })
  f.arc([16], f.end[10], sub(f.end[1], f.end[10]), 165)
  return (t) => {
    const pose = f(t)
    pose.faces[13].white = 'front'
    return pose
  }
}
function chin(flat, folded) {
  const f = motion(flat, folded, { 15: 15 })
  f.arc([15], f.end[10], sub(f.end[13], f.end[10]), -162)
  return (t) => {
    const pose = f(t)
    pose.faces[12].white = 'front'
    return pose
  }
}
export function fish(steps, n) {
  const from = steps[n - 2],
    to = steps[n - 1]
  switch (n) {
    case 1:
      return crease(to, to.creases[0], -1)
    case 2:
      return kite(to, 0)
    case 3:
      return sequence(...to.creases.map((line, i) => crease(from, line, i ? 1 : -1)))
    case 4: {
      const f = motion(from, to, { 4: 4, 7: 3, 10: 9, 13: 8 })
      return f.arc([4], f.start[2], Y, -38).arc([10], f.start[8], Y, -38)
    }
    case 5: {
      const f = motion(from, to, { 9: 9, 10: 10 })
      return f.arc([9], f.end[8], sub(f.end[1], f.end[8]), 170).arc([10], f.end[8], Y, 36)
    }
    case 6: {
      // Close the second pocket before folding the entire left half back.
      const closed = vertices(to)
      const tuck = motion(from, from, {})
      const [a, b] = [closed[2], closed[1]]
      tuck.paths[3] = (t) =>
        rotate(mix(tuck.start[3], rotate(closed[3], a, sub(b, a), 170), t), a, sub(b, a), -170 * t)
      tuck.paths[4] = (t) => mix(tuck.start[4], closed[4], t)
      tuck.paths[7] = (t) => mix(tuck.start[7], closed[4], t * 0.998)
      const folded = tuck(1)
      for (const face of folded.faces) face.white = false
      const fold = hinge(
        folded,
        [
          [0.02, 0, 0],
          [0.02, 1, 0],
        ],
        1,
        -176,
      )
      return (t) => (t < 0.42 ? tuck(t / 0.42) : fold((t - 0.42) / 0.58))
    }
    case 7: {
      // Bring the bottom half behind the upper one. The long straight
      // edge is the axis; both layers then share the same outline.
      const fold = hinge(from, [O, X], -1, -178)
      return (t) => transform(fold(t), (p) => p.map((x) => x * (1 + t)))
    }
    case 8:
      return snout(from, to)
    case 9:
      return chin(from, to)
    case 10:
      return reverse(sequence(snout(to, steps[7]), chin(steps[7], from)))
    case 11: {
      const f = motion(from, to, { 8: 8, 9: [0.47, 0, -0.05], 16: 15, 17: [0.47, 0, 0.05] })
      return f
        .arc([8, 9], f.start[0], sub(f.start[4], f.start[0]), 57)
        .arc([16, 17], f.start[11], sub(f.start[14], f.start[11]), -57)
    }
    case 12: {
      const f = motion(from, to, { 8: 8, 16: 16 })
      return f
        .arc([8], f.start[0], sub(f.start[4], f.start[0]), 92)
        .arc([16], f.start[11], sub(f.start[14], f.start[11]), -92)
    }
    case 13: {
      const f = motion(from, to, { 8: 8, 9: 10, 15: 16, 16: 10 })
      return f
        .arc([9], f.end[0], sub(f.end[1], f.end[0]), -173)
        .arc([16], f.end[10], sub(f.end[1], f.end[10]), 173)
    }
    case 14: {
      const f = motion(from, to, { 16: 16, 17: 1, 18: 16 })
      return f.arc([16, 18], f.end[10], sub(f.end[1], f.end[10]), -116)
    }
    case 15: {
      const f = motion(to, from, {
        0: 0,
        9: [1.2, 0.14, 0],
        10: 0,
        16: [1.2, 0.14, 0],
        17: [1.21, 0.41, 0],
        18: [1.2, 0.1, 0],
      })
      return reverse(f.arc([16, 17, 18], f.start[10], sub(f.start[1], f.start[10]), -105))
    }
    case 16: {
      const f = motion(from, to, { 7: 7 })
      return f.arc([7], [3.11, 0, 0], [0.44, 0.19, 0], 168)
    }
    case 17: {
      const f = motion(from, to, {
        9: [1.54, 0.84, -0.059],
        10: [1, 0.48, -0.056],
        15: 7,
        17: [1.54, 0.84, 0.059],
        18: [1, 0.48, 0.056],
      })
      f.arc([15], [3.11, 0, 0], [0.44, 0.19, 0], -168, 0.36, 1)
      // First free the small side pockets, then swing the fins up.
      for (const [id, s] of [
        [9, -1],
        [10, -1],
        [17, 1],
        [18, 1],
      ]) {
        const a = f.start[id],
          b = f.end[id]
        f.paths[id] = (t) => {
          const p = mix(a, b, t)
          p[2] += s * 0.36 * Math.sin(Math.PI * t)
          p[1] -= 0.44 * Math.sin(Math.PI * t)
          return p
        }
      }
      return f
    }
    case 18:
      return motion(
        from,
        to,
        vertices(to).map((_, i) => i),
      )
        .arc([9, 10], [0.94, 0, -0.068], X, -29)
        .arc([17, 18], [0.94, 0, 0.068], X, 29)
  }
}
