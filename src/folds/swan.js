import { X, Z, crease, hinge, motion, mix, reverse, spin, sub, vertices } from './paper.js'

const diagonal = [
  [-1, 1, 0],
  [1, -1, 0],
]

export function swan(steps, n) {
  const from = steps[n - 2],
    to = steps[n - 1]
  switch (n) {
    case 1: {
      const fold = motion(to, to, { 3: [1, 1, 0] }).arc([3], diagonal[0], [1, -1, 0], 176)
      return (t) => {
        const p = fold(t)
        p.faces[0].white = 'back'
        p.faces[1].white = 'front'
        return p
      }
    }
    case 2:
      return motion(from, to, { 3: 1 }).arc([3], diagonal[0], [0.83, -2, 0], -172)
    case 3: {
      const open = reverse(hinge(to, diagonal, 1, 175))
      return (t) => {
        const pose = open(t)
        pose.faces.at(-1).white = 'back'
        return pose
      }
    }
    case 4: {
      const f = motion(from, to, { 5: 5 })
      return f.arc([5], f.end[1], sub(f.end[2], f.end[1]), -174)
    }
    case 5: {
      const fold = crease({ faces: from.faces.slice(-1) }, to.creases[0])
      return (t) => ({ faces: [...from.faces.slice(0, -1), ...fold(t).faces], creases: [] })
    }
    case 6: {
      const f = motion(from, to, { 7: 5 })
      return f.arc([7], f.end[6], sub(f.end[5], f.end[6]), 170)
    }
    case 7: {
      const flat = spin(from, 45)
      const f = motion(flat, to, [2, [0.585, 0, 0], 5, 7, 0, 1, 6])
      f.arc([0, 2], [0, 0, 0], X, -176, 0, 1, [0, 0.93, 0])
      return (t) => {
        const pose = spin(f(t), -45 * (1 - t))
        pose.faces[0].white = 'front'
        pose.faces[3].white = 'back'
        return pose
      }
    }
    case 8:
      return motion(from, to, { 3: 3 }).arc([3], [1.2, 0.91, 0], Z, 53)
    case 9: {
      const f = motion(from, to, { 5: [0.24, -0.54, -0.063], 6: 2, 9: [0.24, -0.54, 0.063], 10: 6 })
      const axis = sub(f.end[0], f.end[4])
      return f.arc([5, 6], f.end[4], axis, -165, 0, 0.62).arc([9, 10], f.end[4], axis, 165, 0.38, 1)
    }
    case 10:
    case 11:
      return crease(from, to.creases[0], -1)
    case 12: {
      const f = motion(from, to, {
        5: [-1.06, -0.08, -0.045],
        6: [-2, 0.26, -0.05],
        7: 4,
        10: [-1.06, -0.08, 0.045],
        11: [-2, 0.26, 0.05],
      })
      return f.arc([7], f.end[4], Z, -40).arc([6], f.end[4], X, 50).arc([11], f.end[4], X, -50)
    }
    case 13:
    case 14: {
      const f = motion(from, to, { 6: 6, 7: 7, 11: 11 })
      return f.arc([7], f.end[4], Z, n === 13 ? -41 : 43)
    }
    case 15: {
      const f = motion(from, to, {
        4: 4,
        6: 6,
        7: 4,
        8: [-1.92, 1.53, 0],
        9: [-2, 0.95, -0.064],
        10: 7,
        14: 11,
        15: [-2, 0.95, 0.064],
      })
      return f.arc([8, 9, 10, 15], f.start[4], Z, -132, 0, 1, f.end[4])
    }
    case 16: {
      const v = vertices(from)
      const f = motion(from, to, {
        10: mix(v[9], v[10], 0.19),
        11: mix(v[8], v[10], 0.19),
        12: 10,
        18: mix(v[15], v[10], 0.19),
      })
      return f.arc([10, 11, 12, 18], f.end[8], Z, 177)
    }
    case 17: {
      const v = vertices(from)
      const f = motion(from, to, { 12: 12, 13: mix(v[10], v[12], 0.71), 20: mix(v[18], v[12], 0.71) })
      return f.arc([12, 13, 20], f.end[11], Z, -177)
    }
    case 18: {
      const f = motion(from, to, { 14: 12, 22: 12 })
      return f.arc([14, 22], f.end[12], [0, 1, 0], -160)
    }
    case 19:
      return motion(
        from,
        to,
        vertices(to).map((_, i) => i),
      )
        .arc([6, 9, 10, 13, 14], [-1, 0.74, 0], X, -69)
        .arc([18, 19, 20, 21, 22], [-1, 0.74, 0], X, 69)
    case 20: {
      const f = motion(from, to, { 6: 6, 7: 9, 8: 8, 9: 13, 10: 10, 11: 11, 12: 12, 16: 18, 17: 19, 18: 20 })
      return f.arc([7, 8, 9, 10, 11, 12, 17, 18], f.end[4], Z, 56)
    }
    case 21: {
      const f = motion(from, to, {
        9: 9,
        10: 10,
        11: 11,
        12: [-0.2, 2.54, 0],
        13: 9,
        14: 12,
        15: [-0.63, 0.03, -0.052],
        16: 1,
        17: [1.2, 0.84, -0.01],
        18: [1.2, 0.73, -0.02],
        24: 18,
        25: 9,
        27: 1,
        28: [1.2, 0.84, 0.01],
        29: [1.2, 0.73, 0.02],
      })
      return f
        .arc([9, 10, 11, 12, 13, 14, 24, 25], f.end[8], Z, 80, 0, 0.65)
        .arc([17, 18], [0.15, 0.47, -0.05], [1, 0.4, 0], -137, 0.52, 1)
        .arc([28, 29], [0.15, 0.47, 0.05], [1, 0.4, 0], 137, 0.52, 1)
    }
    case 22:
      return motion(from, to, { 18: 18, 29: 29 })
        .arc([18], [1.15, -0.53, -0.1], X, -152)
        .arc([29], [1.15, -0.53, 0.1], X, 152)
    case 23:
      return motion(
        from,
        to,
        vertices(to).map((_, i) => i),
      )
        .arc([17, 18], [1.15, 0.35, 0], X, 108)
        .arc([28, 29], [1.15, 0.35, 0], X, -108)
  }
}
