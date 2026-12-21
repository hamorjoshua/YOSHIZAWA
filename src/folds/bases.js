import { O, X, Y, Z, crease, motion, phase, spin, sub, transform, vertices } from './paper.js'

// A square, cut only along the two kite creases. Lift one free corner at a
// time. The two crease endpoints stay fixed relative to the center panel.
export function kite(to, degrees) {
  const unit = degrees ? Math.SQRT1_2 : 1
  const flat = spin(to, -degrees)
  const fold = motion(flat, flat, { 4: [0, -2, 0], 5: [0, 2, 0] })
  fold
    .arc([4], [-2, 0, 0], [2.828, -1.172, 0], -176, 0, 0.64)
    .arc([5], [-2, 0, 0], [2.828, 1.172, 0], 176, 0.36, 1)
  return (t) => {
    const pose = fold(t)
    if (flat.faces[0].white) {
      pose.faces[1].white = 'front'
      pose.faces[2].white = 'back'
    }
    return transform(spin(pose, degrees), (p) => p.map((x) => x * (unit + (1 - unit) * t)))
  }
}

export function mouse(steps, n) {
  const from = steps[n - 2],
    to = steps[n - 1]
  switch (n) {
    case 1:
      return crease(to, to.creases[0])
    case 2:
      return kite(to, 135)
    // The authored view turns to the reverse side on steps 3 and 5.
    case 3:
      return () => to
    case 4: {
      const fold = motion(spin(from, -90), to, [0, 1, 3, 2, 4, 5])
      fold.arc([3], fold.end[1], sub(fold.end[2], fold.end[1]), 177, 0, 0.87)
      return (t) => {
        const p = spin(fold(t), 90 * (1 - t))
        p.faces[1].white = 'back'
        return p
      }
    }
    case 5:
      return (t) => spin(from, 90 * t)
    case 6: {
      const f = motion(from, to, {
        1: [0.536, 0.707, 0],
        4: 2,
        5: 5,
        6: 5,
        7: 2,
        8: 3,
        9: [-0.707, -0.536, 0],
        11: 1,
        12: 4,
        13: 4,
        14: 1,
        15: 3,
      })
      f.arc([4, 6, 7], f.end[1], sub(f.end[2], f.end[1]), -171, 0, 0.63).arc(
        [11, 13, 14],
        f.end[9],
        sub(f.end[10], f.end[9]),
        171,
        0.37,
        1,
      )
      return f
    }
    case 7: {
      const flat = spin(to, 90)
      const f = motion(from, flat, { 6: 6, 10: 3, 16: 13 })
      f.arc([10], f.end[3], sub(f.end[13], f.end[3]), -153, 0, 0.4)
        .arc([6], f.end[1], sub(f.end[4], f.end[1]), -154, 0.23, 0.76)
        .arc([16], f.end[11], sub(f.end[14], f.end[11]), 154, 0.23, 0.76)
      return (t) => spin(f(t), -90 * phase(t, 0.67))
    }
    case 8: {
      const flat = spin(from, -45)
      const f = motion(flat, to, [
        [-0.48, 0, 0],
        11,
        12,
        [0.34, 0, 0],
        [-1.15, 0.38, 0],
        0,
        [-1.2, 0.12, 0.02],
        18,
        13,
        9,
        10,
        14,
        16,
        17,
        1,
        2,
        [-1.15, -0.38, 0],
        [-1.2, -0.12, 0.02],
        8,
        3,
        4,
        6,
        7,
      ])
      f.arc([1, 2, 4, 6, 7, 8, 11, 12, 13], O, X, -172, 0.15, 1, [0, 0.28, 0])
      return (t) => spin(f(t), 45 * (1 - t))
    }
    case 9:
      return motion(from, to, { 4: 4, 5: 5, 6: 6, 16: 16, 17: 17 }).arc(
        [4, 5, 6, 16, 17],
        [-0.74, 0, 0],
        [0, 1, -1.7],
        -39,
      )
    case 10:
      return motion(
        from,
        to,
        vertices(to).map((_, i) => i),
      )
  }
}

export function duck(steps, n) {
  const from = steps[n - 2],
    to = steps[n - 1]
  switch (n) {
    case 1:
      return crease(to, to.creases[0])
    case 2:
      return kite(to, 45)
    case 3: {
      // Fold the long tip behind the kite and turn it around for the pleat.
      const f = motion(spin(from, -45), to, [
        [0, 0, 0],
        [0, -0.828, 0],
        [0.43, -0.99, 0],
        3,
        [0.43, -0.99, 0.02],
        [0.35, -0.016, 0.06],
        4,
        2,
        0,
        [0, 0.828, 0],
        [0.43, 0.99, 0],
        1,
        [0.43, 0.99, 0.02],
        [0.35, 0.016, 0.06],
        5,
        0,
      ])
      f.arc([8, 15], O, Y, -176, 0, 1, [-1.25, 0, 0])
      return (t) => spin(f(t), 45 * (1 - t))
    }
    case 4:
      return crease(from, to.creases[0], 1)
    case 5: {
      const f = motion(from, to, { 8: [0.93, -0.34, 0.06], 10: 8, 17: [0.93, 0.34, 0.06], 19: 15 })
      return f.arc([10, 19], [0.93, 0, 0.09], Y, -172)
    }
    case 6: {
      const f = motion(from, to, { 12: 10, 23: 19 })
      return f.arc([12, 23], [0.58, 0, 0.17], Y, 174)
    }
    case 7: {
      const f = motion(from, to, { 7: 7, 8: 8, 9: 9, 10: 12, 17: 19, 18: 20, 19: 23 })
      return f.arc([8, 9, 10, 17, 18, 19], [0.17, 0, 0.12], Y, -170)
    }
    case 8: {
      const f = motion(from, to, [
        11,
        16,
        5,
        [-0.74, 1.024, 0],
        17,
        18,
        19,
        15,
        7,
        13,
        1,
        6,
        [-0.74, -1.024, 0],
        3,
      ])
      return f.arc([0, 1, 3, 9], O, X, -176)
    }
    case 9:
      return motion(
        from,
        to,
        vertices(to).map((_, i) => i),
      ).arc([0, 1, 2, 4, 5, 6, 10, 11], [0.12, -0.72, 0], Z, -49)
    case 10:
      return motion(from, to, { 4: 4, 5: 5, 6: 6 }).arc([4, 5, 6], [-1.07, 0.77, 0], Z, -34)
    case 11: {
      const f = motion(from, to, {
        8: 9,
        10: [0.88, -0.77, -0.06],
        11: [-0.24, -1.13, -0.07],
        15: 13,
        16: [0.88, -0.77, 0.06],
        17: [-0.24, -1.13, 0.07],
      })
      f.arc([8], [-1.05, -1.02, -0.08], [1, 0.1, 0], 166, 0, 0.62).arc(
        [15],
        [-1.05, -1.02, 0.08],
        [1, 0.1, 0],
        -166,
        0.38,
        1,
      )
      return (t) => {
        const pose = f(t)
        pose.faces[9].white = pose.faces[19].white = 'back'
        return pose
      }
    }
    case 12:
      return motion(
        from,
        to,
        vertices(to).map((_, i) => i),
      )
        .arc([0, 1, 3, 8, 10, 11], O, X, 17)
        .arc([12, 13, 14, 15, 16, 17], O, X, -17)
  }
}
