import {
  X,
  Y,
  Z,
  O,
  crease,
  motion,
  mix,
  phase,
  reverse,
  sequence,
  spin,
  transform,
  vertices,
} from './paper.js'

function topFold(from, to) {
  const fold = motion(from, to, { 3: 0, 14: 9, 16: 11 })
  return fold.arc([3, 14, 16], [0, 0.293, 0.1], X, 165)
}

export function crane(steps, n) {
  const from = steps[n - 2],
    to = steps[n - 1]
  switch (n) {
    case 1:
      return sequence(...to.creases.map((line) => crease(to, line)))
    case 2: {
      const halves = sequence(
        ...to.creases.map((line) =>
          crease(
            from,
            line.map(([x, y]) => [x, y, 0]),
          ),
        ),
      )
      return (t) =>
        t < 0.92 ? halves(t / 0.92) : transform(to, ([x, y, z]) => [x, y, z * phase(t, 0.92, 1)])
    }
    case 3: {
      // The four corners descend around the original center. The two side
      // points go between the outer layers as the square collapses.
      const flat = spin(from, 45)
      const fold = motion(flat, to, [2, 5, 4, 8, 7, 6, 1, 0, 3])
      const apex = fold.end[0]
      fold
        .arc([3], O, X, -148, 0, 1, apex)
        .arc([2], O, Z, 86, 0, 1, apex)
        .arc([5], O, Z, -86, 0, 1, apex)
        .arc([1, 4], O, X, -102, 0, 1, apex)
        .arc([6, 7, 8], O, X, -24, 0, 1, apex)
      return (t) => spin(fold(t), -45 * (1 - t))
    }
    case 4: {
      const old = vertices(from)
      const fold = motion(from, to, {
        1: 1,
        3: 3,
        4: 4,
        6: mix(old[0], old[6], 0.707),
        7: mix(old[0], old[7], 0.3535),
        8: 7,
        9: 6,
        10: mix(old[0], old[8], 0.707),
        11: 8,
      })
      return fold
        .arc([9], [0, -1, 0.88], [-0.707, 1.293, -0.34], 172, 0.15, 0.83, [0, -1, 0.09])
        .arc([11], [0, -1, 0.88], [0.707, 1.293, -0.34], -172, 0.29, 1, [0, -1, 0.09])
    }
    case 5:
      return topFold(from, to)
    case 6: {
      const open = reverse(topFold(steps[3], from))
      const lift = motion(steps[3], to, [6, 0, [0, 0.293, -0.06], 1, 3, 2, 10, 4, 5, 7, 6, 8, 2, 10, 5])
      lift.arc([11], [0, 0.293, 0.115], X, -59, 0, 1, [0, 0.15, 0.14])
      return (t) => (t < 0.3 ? open(t / 0.3) : lift(phase(t, 0.3)))
    }
    case 7: {
      const fold = motion(from, to, { 4: 4, 11: 11 })
      return fold.arc([11], fold.start[9], X, -119, 0, 0.53).arc([4], fold.start[2], X, 172, 0.45, 1)
    }
    case 8: {
      const v = vertices(from)
      const fold = motion(from, to, {
        3: 3,
        5: mix(v[0], v[5], 0.53),
        8: 7,
        9: mix(v[6], v[8], 0.53),
        12: 10,
        14: mix(v[0], v[12], 0.53),
        16: 13,
        17: mix(v[6], v[14], 0.53),
      })
      return fold
        .arc([12], [-0.585, 0.15, 0.22], Y, 157, 0, 0.55)
        .arc([16], [0.585, 0.15, 0.22], Y, -157, 0, 0.55)
        .arc([3], [-0.585, 0.15, -0.22], Y, -157, 0.45, 1)
        .arc([8], [0.585, 0.15, -0.22], Y, 157, 0.45, 1)
    }
    case 9: {
      // The feet of the bird base become the two tips, while the folded
      // wings stay vertical. Spread the left and right points separately.
      const fold = motion(from, to, [
        [-0.025, 0.15, 0],
        [-0.035, -1.82, 0],
        5,
        [-0.62, -0.32, -0.07],
        0,
        1,
        2,
        7,
        [0.025, 0.15, 0],
        9,
        [0.035, -1.82, 0],
        [-0.02, -0.93, -0.04],
        [0.02, -0.93, -0.04],
        [0, 0.15, -0.19],
        [-0.39, 0.15, -0.17],
        [0.39, 0.15, -0.17],
        3,
        8,
        4,
        14,
        [-0.62, -0.32, 0.07],
        0,
        11,
        7,
        17,
        [-0.02, -0.93, 0.04],
        [0.02, -0.93, 0.04],
        [0, 0.15, 0.19],
        [-0.39, 0.15, 0.17],
        [0.39, 0.15, 0.17],
        12,
        16,
        13,
      ])
      return fold
        .arc([1, 2, 19], fold.start[0], Z, -144, 0, 0.67, fold.end[0])
        .arc([9, 10, 24], fold.start[8], Z, 111, 0.33, 1, fold.end[8])
    }
    case 10: {
      const v = vertices(from)
      const fold = motion(from, to, {
        1: mix(v[0], v[1], 0.7),
        2: 2,
        4: 1,
        5: mix(v[2], v[1], 0.6),
        21: 19,
        23: mix(v[19], v[1], 0.6),
      })
      return fold.arc([4, 5, 23], fold.start[1], Z, 93, 0, 1, fold.end[1])
    }
    case 11: {
      const fold = motion(from, to, { 15: 15, 18: 18, 19: 19, 20: 20, 30: 30, 33: 33, 34: 34, 35: 35 })
      return fold
        .arc([18, 19, 20], [0, 0.09, -0.29], X, -80)
        .arc([33, 34, 35], [0, 0.09, 0.29], X, 80)
        .arc([15], [0, 0.09, -0.29], X, -55)
        .arc([30], [0, 0.09, 0.29], X, 55)
    }
    case 12:
      return motion(from, to, { 7: 7, 8: 8, 20: 20, 26: 26, 35: 35 })
        .arc([20], [0, 0.09, -0.29], X, -6)
        .arc([35], [0, 0.09, 0.29], X, 6)
  }
}
