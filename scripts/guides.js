// Source geometry for the built-in snapshots. Coordinates are right, up,
// toward the reader. Keep successive layers slightly separated for inspection.
import { diagrams } from './diagrams.js'
import { writeFileSync } from 'node:fs'
const face = (points, light, white = false) => ({ points, light, ...(white ? { white } : {}) })
const plane = (z, ...points) => points.map(([x, y]) => [x, y, z])
const flat = (z, points, light, white) => face(plane(z, ...points), light, white)
const step = (title, description, faces, view = [-14, 16], creases = []) => ({
  title,
  description,
  faces,
  view,
  creases,
})
const sides = [-1, 1]
function save(id, title, difficulty, color, steps, source) {
  if (source) steps.forEach((step, i) => (step.diagram = diagrams[id][i]))
  writeFileSync(
    'guides/' + id + '.json',
    JSON.stringify({ id, title, difficulty, color, paper: 'Square', source, steps }, (k, v) =>
      typeof v === 'number' ? +v.toFixed(4) : v,
    ) + '\n',
  )
}
const top = [0, 2],
  left = [-2, 0],
  right = [2, 0],
  bottom = [0, -2]
const diamond = [top, right, bottom, left]
const square = [
  [-1, 1],
  [1, 1],
  [1, -1],
  [-1, -1],
]
function raisedSquare(fold) {
  return sides.flatMap((s) =>
    sides.map((t) => {
      const corner = [s, t, 0],
        mid = [0, t, fold],
        side = [s, 0, fold]
      return face([corner, side, [0, 0, 0], mid], [1.05, 0.95, 0.93, 1])
    }),
  )
}
function collapse(open) {
  return sides.flatMap((s) =>
    sides.flatMap((t) => {
      const apex = [0, 1, 0],
        base = [0, -1, s * open],
        outer = [t, 0, s * open * 0.45]
      return [
        face([apex, outer, base], [1.1, s * t > 0 ? 0.93 : 1.04, 1]),
        face([apex, outer, [t * 0.08, -0.93, 0]], [0.84, 0.8, 0.56]),
      ]
    }),
  )
}
function bird(stage) {
  return sides.flatMap((s) =>
    sides.flatMap((t) => {
      const side = [t * 0.79, 0.15, 0],
        toe = [t * 0.04, -1.82, 0],
        peak = [0, 1.2, s * 0.04]
      const center = [0, 0.15, s * 0.13]
      const base = [0, -1.82, s * 0.2]
      const tip = stage === 1 && s === 1 ? [0, -0.77, 1.5] : [0, 1.99, s * 0.22]
      const slim = stage >= 3
      const mid = [t * (slim ? 0.39 : 0.79), slim ? -0.89 : 0.15, s * 0.06]
      const wing = [t * (slim ? 0.39 : 0.79), slim ? 0.15 : 0.15, s * 0.22]
      const bend = [t * 0.01, 0.15, s * 0.3]
      const faces = [face([toe, mid, center], [0.93, 1.05, 0.72]), face([side, peak, center], [0.9, 1, 0.73])]
      if (slim)
        faces.push(face([mid, side, bend], [0.88, 0.9, 1.09]), face([mid, toe, bend], [0.88, 1.12, 0.99]))
      if (stage < 2 && s < 0) return [...faces, face([side, peak, base], [0.86, 0.9, 1])]
      return [...faces, face([wing, tip, bend], [0.91, 1.11, t === 1 ? 0.91 : 1.02])]
    }),
  )
}
function crane(stage) {
  const open = stage >= 11,
    head = stage >= 10,
    inflated = stage === 12
  const faces = []
  for (const s of sides) {
    const base = [0, -0.76, 0],
      l = [-0.72, 0.09, 0.29 * s],
      r = [0.72, 0.09, 0.29 * s]
    const ridge = [0, inflated ? 0.89 : 1.02, 0],
      middle = [0, 0.18, s * (inflated ? 0.74 : 0.48)]
    const tail = [2.88, 1.18, 0],
      back = [0.73, -0.03, 0.105 * s]
    const neck = [-1.76, 2.15, 0.035 * s],
      throat = [-1.48, 1.78, 0.086 * s]
    const beak = head ? [-2.78, 1.57, 0] : [-2.06, 2.62, 0]
    faces.push(
      face([base, l, middle], [0.98, 0.61, 0.76]),
      face([base, middle, r], [0.92, 0.76, 0.6]),
      face([ridge, l, middle], [1.21, 0.74, 1]),
      face([ridge, middle, r], [1.07, 0.68, 0.72]),
      face([base, back, tail], [0.77, 0.92, 1.1]),
      face([base, tail, [0.48, 0.41, 0]], [0.56, 1.2, 0.83]),
      face([base, [-0.51, 0.48, 0], neck], [0.6, 0.89, 1]),
      face([base, [-0.51, 0.48, 0], l], [0.73, 0.68, 0.75]),
      face([base, [0.48, 0.41, 0], r], [0.72, 0.63, 0.8]),
      face([base, neck, throat], [0.76, 1.16, 1.21]),
      face([base, throat, [-0.84, -0.08, 0.088 * s]], [0.68, 0.85, 0.96]),
      face([neck, [-1.76, 1.69, 0.056 * s], [-0.84, -0.08, 0.088 * s], base], [1.02, 1.15, 0.78, 0.69]),
      face([neck, beak, throat], [1.13, 1.05, 0.82]),
      ...(head ? [face([beak, [-1.94, 1.79, 0.048 * s], throat], [1, 0.83, 0.67])] : []),
    )
    const tip = open ? [0.82, inflated ? 0.08 : 0.42, s * 3.56] : [0, 2.98, s * 0.53]
    const a = open ? [-0.96, 0.09, s * 0.58] : [-0.92, 0.93, s * 0.4]
    const b = open ? [0.96, 0.09, s * 0.58] : [0.92, 0.93, s * 0.4]
    const root = open ? [0, -0.24, s * 0.89] : [0, 0.12, s * 0.58]
    faces.push(
      face([base, [-0.83, 0.04, 0.14 * s], l], [1, 0.94, 0.68]),
      face([base, r, [0.83, 0.04, 0.14 * s]], [1, 0.78, 0.91]),
      face([base, l, root], [1.05, 0.96, 0.77]),
      face([base, root, r], [0.98, 0.78, 0.71]),
      face([l, middle, root], [0.69, 0.56, 0.83]),
      face([r, root, middle], [0.53, 0.7, 0.72]),
      face([l, root, a], [0.96, 0.76, 1.06]),
      face([r, b, root], [0.72, 0.94, 0.66]),
      face([tip, a, root], [1.17, 1.04, 0.78]),
      face([tip, root, b], [1.02, 0.66, 0.9]),
    )
  }
  return faces
}
const craneView = [24, 29]
save('crane', 'Paper Crane', 'Intermediate', '#e33926', [
  step(
    'Crease both diagonals',
    'Start with a square. Match opposite corners, crease, and unfold. Repeat on the other diagonal.',
    [flat(0, square, [1.08, 1, 0.9, 0.99])],
    [-12, 16],
    [plane(0, square[0], square[2]), plane(0, square[1], square[3])],
  ),
  step(
    'Fold in half twice',
    'Turn the paper over. Fold edge to edge in both directions, opening the sheet after each fold.',
    raisedSquare(0.12),
    [12, 21],
    [plane(0.12, [0, 1], [0, -1]), plane(0.12, [-1, 0], [1, 0])],
  ),
  step(
    'Collapse the square',
    'Bring the side corners down to the bottom corner. Push the top down and flatten into a diamond.',
    collapse(0.88),
    [43, 28],
  ),
  step(
    'Make the square base',
    'Keep the open ends at the bottom. Fold the two lower edges of the front layer to the center.',
    [
      ...collapse(0.09),
      ...sides.map((s) =>
        face(
          [
            [0, 0, 0.12],
            [s * 0.71, 0.3, 0.12],
            [0, -1, 0.09],
          ],
          [0.89, 1.08, 1],
        ),
      ),
    ],
    [-16, 14],
  ),
  step(
    'Set the top crease',
    'Fold the upper triangle down over the flaps. Crease firmly, then open all three folds.',
    [
      ...collapse(0.1),
      ...sides.map((s) =>
        face(
          [
            [0, 0, 0.14],
            [s * 0.71, 0.3, 0.13],
            [0, -1, 0.1],
          ],
          [0.9, 1.08, 1],
        ),
      ),
      face(
        [
          [-0.71, 0.3, 0.13],
          [0.71, 0.3, 0.13],
          [0, -0.4, 0.37],
        ],
        [0.94, 1.04, 1.1],
      ),
    ],
  ),
  step(
    'Lift the first flap',
    'Lift the top layer from the bottom. Let the sides fold inward along your creases, then flatten the long point upward.',
    bird(1),
    [-32, 28],
  ),
  step(
    'Complete the bird base',
    'Turn over and repeat the petal fold. You should have two separate narrow points at the bottom.',
    bird(2),
    [-30, 12],
  ),
  step(
    'Narrow the points',
    'Fold the lower edges to the center on both sides. Leave a hairline gap along the middle.',
    bird(3),
    [22, 15],
  ),
  step(
    'Raise the neck and tail',
    'Crease the split points upward and outward. Open each point and reverse its fold inside the body.',
    crane(9),
    [26, 19],
  ),
  step(
    'Shape the head',
    'Open the tip of the left point and reverse it inward to make a short, downward-facing beak.',
    crane(10),
    [25, 14],
  ),
  step(
    'Spread the wings',
    'Gently pull the wings apart and fold them down on either side of the body.',
    crane(11),
    craneView,
  ),
  step(
    'Shape the body',
    'Hold the wings near their bases and ease them apart until the back opens. Adjust the wings to balance your crane.',
    crane(12),
    [42, 18],
  ),
])

// Lang, chapter 2. The same kite fold appears with different starting
// orientations. A white face is a visible patch of the reverse of the sheet.
const sheet = (mirror = false, white = false) =>
  step(
    'Mark the diagonal',
    'Bring opposite corners together, crease the diagonal, then open the square.' +
      (white ? ' Begin white side up.' : ''),
    [flat(0, square, [1.06, 1, 0.91, 1], white), flat(-0.012, square, [1.05, 0.98, 0.94, 1])],
    [-10, 14],
    [mirror ? plane(0, square[1], square[3]) : plane(0, square[0], square[2])],
  )
const tip = [-2, 0],
  blunt = [2, 0],
  joint = [0.828, 0]
const kite = (white = false) => [
  ...(white ? [flat(-0.012, [tip, [0.828, 1.172], blunt, [0.828, -1.172]], [1.05, 0.92, 0.98, 1])] : []),
  flat(0, [tip, [0.828, 1.172], blunt, [0.828, -1.172]], [0.96, 0.88, 1, 0.88], white),
  ...sides.map((s) =>
    face(
      [
        [-2, 0, 0],
        [0.828, 1.172 * s, 0],
        [0.812, 0.012 * s, 0.086],
      ],
      [1.07, 1, 0.88],
    ),
  ),
]
const turn = (faces, degrees) => {
  const a = (degrees * Math.PI) / 180
  return faces.map((f) => ({
    ...f,
    points: f.points.map(([x, y, z]) => [
      x * Math.cos(a) - y * Math.sin(a),
      x * Math.sin(a) + y * Math.cos(a),
      z,
    ]),
  }))
}
const kiteStep = (a, white = false) =>
  step(
    'Form a kite',
    'Bring the two edges beside the lower ' +
      (a === 45 ? 'left' : 'right') +
      ' corner to the diagonal. Keep the flaps separate.',
    turn(kite(white), a),
    [12, 15],
  )
function mouseFlat(n) {
  const base = flat(0, [tip, [0.828, 1.172], [0.828, -1.172]], [1, 0.96, 0.86])
  const front = face(
    [
      [0.828, 1.172, 0],
      [0.828, -1.172, 0],
      [-0.344, 0, -0.045],
    ],
    [1, 0.96, 0.87],
    true,
  )
  if (n <= 5) return turn([base, front, ...kite(true).slice(-2)], n === 4 ? 45 : 135)
  const nose = n === 6 ? [0.828, 0] : [0.64, 0]
  return turn(
    sides.flatMap((s) => {
      const corner = [0.343, 0.687 * s]
      const cheek = [0.828, 0.485 * s]
      const ear = n === 6 ? [-0.344, 0, 0.095] : [-0.3, 0.73 * s, 0.26]
      return [
        flat(0, [tip, corner, cheek, nose], [1, 0.94, 0.9, 0.96]),
        flat(-0.04, [corner, cheek, nose, [-0.344, 0]], [1, 1, 0.96, 0.94], true),
        face(
          [
            [-2, 0, 0],
            [...corner, 0],
            [-0.344, 0.012 * s, 0.065],
          ],
          [1, 0.84, 1.02],
        ),
        face(
          [
            [...corner, 0],
            [...cheek, 0],
            [0.12, 0.02 * s, 0.072],
          ],
          [1.05, 1, 0.94],
        ),
        face([[...corner, 0.03], [0.12, 0.02 * s, 0.075], ear], [0.87, 1, 1.16]),
        ...(n > 6
          ? [
              flat(
                0.085,
                [
                  [0.64, 0],
                  [0.64, s * 0.18],
                  [0.46, 0],
                ],
                [0.96, 1, 0.84],
              ),
            ]
          : []),
      ]
    }),
    n === 6 ? 135 : 45,
  )
}
function mouse(n) {
  const spread = n === 10 ? 0.42 : 0.085
  return sides.flatMap((s) => {
    const ridge = [-0.62, 0.28, 0],
      hip = [-0.88, -0.42, s * spread],
      foot = [0.33, -0.86, s * spread]
    const forehead = [0.81, 0.28, 0],
      nose = [1.48, 0.12, s * 0.04]
    const ear = [0.32, 0.75, s * spread * 1.2],
      cheek = [0.79, -0.5, s * spread]
    const end = n === 8 ? [-3.05, 0.28, 0] : [-3.05, -0.93, 0.65]
    const tail = [-1.84, n === 8 ? -0.1 : -0.44, n === 8 ? s * 0.04 : 0.41 + s * 0.06]
    return [
      face([ridge, hip, foot, forehead], [1.02, 0.94, 0.74, 0.96]),
      face([ridge, hip, tail, end], [0.92, 1.08, 0.82, 1]),
      face([hip, [-1.84, n === 8 ? 0.25 : -0.27, n === 8 ? 0 : 0.32], end], [1, 1.05, 0.8]),
      face([hip, foot, [0.25, -0.68, 0]], [0.91, 0.65, 0.5]),
      face([foot, cheek, forehead], [0.86, 0.77, 0.99]),
      face([forehead, cheek, nose], [0.98, 0.79, 1.12], true),
      face([[0.26, 0.28, 0.15 * s], forehead, cheek], [0.83, 1, 0.92], true),
      face([ear, [0.25, -0.22, s * spread * 1.06], cheek], [1.17, 0.94, 0.72]),
      face([nose, [1.28, 0.28, 0], forehead], [0.91, 0.98, 0.86], true),
      face([nose, [1.28, 0.28, 0], [1.36, 0.07, s * 0.135]], [1, 0.87, 1.09]),
    ]
  })
}
save(
  'mouse',
  'White-faced Mouse',
  'Beginner',
  '#bd7944',
  [
    sheet(false, true),
    kiteStep(135, true),
    step(
      'Turn the kite over',
      'Flip left to right. The smooth colored side faces you and the long tip points down to the left.',
      turn(kite(true), 135),
      [168, 14],
    ),
    step(
      'Fold the short corner',
      'Bring the upper right point down and left. Crease between the two wide corners of the kite.',
      mouseFlat(4),
      [190, 12],
    ),
    step(
      'Return to the flaps',
      'Turn the paper back over. Keep the short white triangle folded on the reverse.',
      mouseFlat(5),
      [11, 20],
    ),
    step(
      'Narrow the face',
      'Fold the two short edges in toward the center crease. Let the loose points rest on top.',
      mouseFlat(6),
    ),
    step(
      'Shape the nose and ears',
      'Turn down the tiny nose point. Lift the two free flaps away from the center for the ears, then turn over.',
      mouseFlat(7),
      [162, 18],
    ),
    step(
      'Close the body',
      'Fold along the first diagonal with the white face outside. Keep the ears free and the long tail to the left.',
      mouse(8),
      [-13, 26],
    ),
    step(
      'Bend the tail',
      'Fold the long point out to one side at the back of the body so the tail rests beside the mouse.',
      mouse(9),
      [-28, 35],
    ),
    step(
      'Stand the mouse',
      'Ease the two sides apart at the base. Separate the ears slightly and balance the mouse on its lower edges.',
      mouse(10),
      [32, 18],
    ),
  ],
  { page: 14 },
)

// Duck, p. 8. A pleat at the end of the folded kite becomes the head.
function duckBase(n) {
  const L = [-1.25, 0.82],
    R = [1.68, 0],
    H = [-0.25, 1.22]
  const tipCenter = n === 4 ? R : n === 5 ? [0.17, 0] : n === 6 ? [1.37, 0] : [-1.22, 0]
  return sides.flatMap((s) => {
    const p = ([x, y], z = 0) => [x, y * s, z]
    const outer = n === 4 || n === 7 ? [0.17, 0.67] : [0.93, 0.44]
    return [
      ...(n === 4
        ? [face([p(L), p(H), p(R), p([-1.25, 0])], [1.08, 0.98, 0.87, 0.97])]
        : [
            face([p(L), p(H), p(outer), p([outer[0], 0]), p([-1.25, 0])], [1.08, 0.98, 0.87, 0.92, 0.97]),
            ...(n === 7 ? [face([p(H), p(R), p([0.17, 0])], [0.98, 1.07, 0.8])] : []),
          ]),
      face([p(L), p(outer, 0.055), p([outer[0], 0], 0.09), p([-1.25, 0], 0.04)], [0.94, 1.03, 0.87, 1.05]),
      face(
        [p([0.17, 0.67], 0.06), p(outer, 0.06), p([outer[0], 0], 0.09), p([0.17, 0], 0.1)],
        [1, 0.99, 0.89, 0.92],
      ),
      face([p(outer, 0.08), p([outer[0], 0], 0.09), p(tipCenter, 0.18)], [0.93, 0.7, 1.1]),
      ...(n === 6
        ? [face([p([0.58, 0.13], 0.18), p([0.58, 0], 0.2), p(tipCenter, 0.21)], [0.9, 0.96, 1.05])]
        : []),
      ...(n === 7
        ? [
            face(
              [p([0.17, 0.67], 0.07), p([-0.56, 0.31], 0.24), p([-0.56, 0], 0.25), p([0.17, 0], 0.11)],
              [0.98, 1.13, 0.97, 0.85],
            ),
          ]
        : []),
    ]
  })
}
function duck(n) {
  const spread = n === 12 ? 0.4 : 0.08
  return sides.flatMap((s) => {
    const p = ([x, y], w = 1) => [x, y, spread * s * w]
    const tail = p([2.1, n === 12 ? 0.32 : 0], 0.06),
      back = p([0.2, 0], 0)
    const chest = p(n === 8 ? [-1.8, -1.12] : [-1.68, 0.04], 0.3)
    const belly = p([-1.05, -1.02]),
      rear = p([0.97, -1.02])
    const headBase = p(n === 8 ? [-1.8, 0] : [-1.07, 0.77], 0.14)
    const nape = p(n === 8 ? [0.2, 0] : [-0.21, 0.83], 0.02)
    const crown = p(n === 8 ? [-0.34, -0.64] : n === 9 ? [-0.79, 1.51] : [-0.72, 1.46], 0.31)
    const bill = p(n === 8 ? [-1.72, 0] : n === 9 ? [-1.75, 0.29] : [-2.05, 0.78], 0.02)
    const corner = p(n === 8 ? [-0.84, -0.22] : n === 9 ? [-1.26, 0.98] : [-1.39, 1.12], 0.44)
    const lower = p([-0.2, -1.45])
    return [
      face([chest, headBase, nape, belly], [0.9, 1, 0.84, 1.03]),
      face([headBase, crown, nape], [0.96, 1.14, 0.89]),
      face([headBase, corner, crown], [0.92, 0.91, 1.14]),
      face([headBase, bill, corner], [0.7, 1.1, 0.91]),
      face([belly, nape, back], [0.92, 1, 0.72]),
      face([belly, back, tail, n <= 10 ? lower : rear], [0.99, 0.8, 1.11, 0.9]),
      ...(n <= 10
        ? []
        : [
            face([belly, p([0.26, 0.02], 0.85), p([-0.07, -1.02], 1.15)], [0.94, 1.15, 0.95]),
            face([p([0.26, 0.02], 0.85), rear, tail], [1, 0.8, 1.19]),
            face([p([0.26, 0.02], 0.85), p([-0.07, -1.02], 1.15), rear], [0.74, 1.04, 0.9], true),
          ]),
    ]
  })
}
save(
  'duck',
  'Duck',
  'Beginner',
  '#db9422',
  [
    sheet(true),
    kiteStep(45),
    step(
      'Fold the long point behind',
      'Match the narrow tip to the opposite corner behind the kite. Turn the model over and point the folded triangle to the right.',
      [
        flat(
          0,
          [
            [-1.25, 0.82],
            [-0.25, 1.22],
            [1.68, 0],
            [-0.25, -1.22],
            [-1.25, -0.82],
          ],
          [0.87, 1, 1.07, 0.95, 1],
        ),
        ...sides.map((s) =>
          face(
            [
              [-1.25, 0.82 * s, 0],
              [1.68, 0, 0.05],
              [-1.25, 0.015 * s, 0.09],
            ],
            [1, 1, 0.82],
          ),
        ),
      ],
      [10, 17],
    ),
    step(
      'Mark the neck',
      'Bring the right point to the middle of the left edge. Crease the layers together and unfold.',
      duckBase(4),
      [-10, 15],
      [plane(0.095, [0.17, 0.68], [0.17, -0.68])],
    ),
    step(
      'Fold the tip inward',
      'Fold the point back until it meets the vertical crease you just made.',
      duckBase(5),
    ),
    step(
      'Pleat the beak',
      'Turn most of this small triangle back to the right. Leave a narrow strip at the fold.',
      duckBase(6),
    ),
    step(
      'Bring the head across',
      'Fold the pleated end to the left on the neck crease. Keep the little beak pointing left.',
      duckBase(7),
      [11, 19],
    ),
    step(
      'Fold in half',
      'Fold the upper half behind the lower half. Keep the pleated head on the outside.',
      duck(8),
      [-15, 17],
    ),
    step(
      'Lift the neck',
      'Hold the lower body in place. Swing the layered neck upward about 45 degrees and flatten its base.',
      duck(9),
    ),
    step(
      'Level the head',
      'Hold the neck and pivot the head upward until the beak is parallel to the back. Press the new folds flat.',
      duck(10),
    ),
    step(
      'Fold both wings',
      'Lift one lower flap until its edge meets the back. Repeat on the far side, leaving the triangular patch visible.',
      duck(11),
      [15, 18],
    ),
    step(
      'Balance the duck',
      'Separate the bottom edges just enough to stand. Adjust the tail and check that the beak stays level.',
      duck(12),
      [-26, 17],
    ),
  ],
  { page: 15 },
)

function fishBase(n) {
  return sides.flatMap((s) => {
    const edge = [0.02, 0.836 * s, 0],
      valley = [0.828, 1.172 * s, 0]
    const point = [2, 0, 0],
      hinge = [0.828, 0.015 * s, 0.075]
    const corner = n === 4 ? [0.6, 0.15 * s, 0.46] : [0.828, 0.025 * s, 0.075]
    const moving = n === 4 || (n === 5 && s < 0)
    const reverse = n > 3 && !moving
    const leftPoint = n <= 5 ? [-2, 0, 0] : [0, 0, 0]
    const layers = [
      face([leftPoint, edge, hinge], [1.04, 0.99, 0.83]),
      face([edge, point, hinge], [0.99, 1, 0.84]),
      ...(n < 6
        ? [face([leftPoint, point, edge], [1, 0.94, 0.81], true)]
        : [
            face([edge, [2, 0, -0.13], leftPoint], [0.92, 1.07, 0.77]),
            face([edge, point, [2, 0, -0.13]], [0.92, 0.89, 0.8]),
          ]),
    ]
    if (!reverse) {
      layers.push(
        face([point, edge, valley], [0.96, 1, 1.08], true),
        face([edge, valley, moving ? [0.75, 0.05 * s, 0.62] : corner], [0.86, 0.98, 1.12]),
      )
    }
    if (moving)
      layers.push(
        face([point, [1.12, 0.54 * s, 0.29], [0.75, 0.05 * s, 0.62], hinge], [0.79, 1.03, 1.15, 0.78]),
      )
    if (reverse) layers.push(face([edge, point, [0.67, 0.02 * s, 0.024]], [0.8, 0.78, 0.93], true))
    return layers
  })
}
function fishBody(n) {
  return sides.flatMap((s) => {
    const gap = n === 18 ? 0.255 : 0.068
    const p = ([x, y], z = 1) => [x, y, z * gap * s]
    const top = p([0, 1.65], 0),
      lower = p([0, 0], 0.6),
      bottomCorner = p([0.94, 0])
    const nose = p([0, 0.49], 0.3),
      peak = p([1.22, 1.15], 0.05)
    const seam = p([1.58, 1]),
      base = p([1.58, 0])
    const reversed = n === 16 || (n >= 17 && s < 0)
    const tail = p(reversed ? [3.52, 0.78] : [4, 0], 0)
    const fold = p([3.55, 0.19], 0.08)
    const topLeft = n === 14 && s > 0 ? p([-0.12, 0.97], 6) : top
    const layers = [
      face([nose, peak, seam, base], [0.94, 1.08, 0.98, 0.82]),
      face([nose, base, bottomCorner], [0.92, 0.8, 1.03]),
      face([seam, p([3.55, 0.19], 0.06), p([3.11, 0], 0.4), base], [0.87, 1.13, 0.94, 0.98]),
      face([fold, p([3.11, 0], 0.4), tail], [0.83, 0.94, 1.05]),
      face([peak, fold, seam], [0.88, 1.06, 0.94]),
    ]
    if (n < 11) {
      if (n !== 9 || s < 0) layers.push(face([nose, lower, bottomCorner], [0.93, 0.98, 1.02]))
      else layers.push(face([nose, p([0.39, 0.67], 1.8), bottomCorner], [1.08, 1, 0.8], true))
    } else if (n === 11 || n === 12) {
      const corner = n === 11 ? p([0.16, 0.18], 4) : p([0.21, 0.76], 4)
      layers.push(
        face([nose, corner, bottomCorner], [0.8, 1, 0.9]),
        face([bottomCorner, corner, p([0.47, 0.56], 1.6)], [0.91, 1.06, 0.8], true),
      )
    } else layers.push(face([nose, p([0.39, 0.67], 0.25), bottomCorner], [0.81, 0.85, 0.82]))
    if (n < 13 || (n === 14 && s > 0)) {
      if ((n === 8 || n === 9) && s > 0) {
        layers.push(face([nose, peak, p([1.19, 0.025], 2)], [1.04, 0.96, 0.84], true))
      } else layers.push(face([nose, topLeft, peak], [0.8, 1.11, 0.98]))
    } else {
      const lock = n === 13 || n === 14 ? [1.2, 0.14] : [0.34, 0.44]
      layers.push(face([nose, peak, p(lock, 0.1)], [0.96, 0.86, 0.87]))
    }
    if (n === 14 && s > 0)
      layers.push(
        face([topLeft, p([1.21, 0.41], 5), p([1.2, 0.01], 5), nose], [1.06, 0.91, 0.77, 0.95], true),
      )
    if (n >= 17) {
      layers.push(face([bottomCorner, p([1.54, 0.84], 1.85), p([1, 0.48], 2.1)], [0.97, 1, 0.84], true))
    }
    return layers
  })
}
const fishSteps = [
  step(
    'Find the center',
    'Start white side up with a point facing you. Bring bottom to top and open the sheet.',
    [flat(0, diamond, [1.1, 1, 0.97, 1], true), flat(-0.012, diamond, [1, 0.94, 1, 1.08])],
    [-10, 14],
    [plane(0, left, right)],
  ),
  step(
    'Make the kite',
    'Bring the two left edges in to meet the center crease. Leave the short point at the right.',
    kite(true),
  ),
  step(
    'Crease the short end',
    'Fold the two right edges to the center and open them again. These creases guide the next fold.',
    fishBase(3),
    [9, 16],
    sides.map((s) => plane(0.05, [0.02, 0.836 * s], right)),
  ),
  step(
    'Open the layers',
    'Ease apart the layers at each shoulder. Push the old edge between them, reversing the new crease on the upper layer.',
    fishBase(4),
    [32, 20],
  ),
  step(
    'Finish the reverses',
    'Compare the closed upper pocket with the open lower one. Tuck the lower ridge inside and flatten both sides.',
    fishBase(5),
    [-26, 29],
  ),
  step(
    'Fold the left half behind',
    'Fold on the vertical line through the widest points. Align the left tip behind the right tip.',
    fishBase(6),
    [27, 14],
  ),
  step(
    'Close lengthwise',
    'Fold the lower half away from you. Keep the long straight edge below and the narrow point at the right.',
    fishBody(7),
  ),
  step(
    'Mark the snout',
    'Fold the upper left corner down to the base so the folded edge stands upright. Crease the near layer only.',
    fishBody(8),
    [13, 16],
  ),
  step(
    'Mark the chin',
    'Bring the lower left corner up. Align the short left edge with the diagonal fold above it.',
    fishBody(9),
  ),
  step(
    'Open both corners',
    'Undo the last two folds, keeping both diagonal creases visible.',
    fishBody(10),
    [10, 15],
    [plane(0.09, [0, 0.49], [1.22, 1.15]), plane(0.09, [0, 0.49], [0.94, 0])],
  ),
  step(
    'Reverse the chin',
    'Open the bottom corner and push its folded edge inward along the lower diagonal.',
    fishBody(11),
    [24, -28],
  ),
  step(
    'Flatten the pocket',
    'Ease the lower tip up between the layers. Bring the two sides together to close the pocket.',
    fishBody(12),
    [28, 20],
  ),
  step(
    'Tuck the upper corner',
    'Separate only the first two layers at the top. Reverse the upper corner between them.',
    fishBody(13),
    [-18, 21],
  ),
  step(
    'Inspect the opening',
    'Check the pocket from above. The inner fold should hold the first corner and leave a space for the second.',
    fishBody(14),
    [-46, 39],
  ),
  step(
    'Lock the front',
    'Slide the remaining upper corner into that pocket. Press the sloping top edge flat.',
    fishBody(15),
  ),
  step(
    'Raise the tail',
    'Open the narrow end and reverse both layers upward together until the new tail edge is upright.',
    fishBody(16),
  ),
  step(
    'Add fins and split the tail',
    'Turn the side flaps up on both sides to form fins. Unfold just one of the two tail layers.',
    fishBody(17),
    [28, 24],
  ),
  step(
    'Set the fins',
    'Angle the fins out slightly. Check that one tail tip points up and the other extends straight back.',
    fishBody(18),
    [-21, 19],
  ),
]
fishSteps.slice(9).forEach((step) => (step.page = 17))
save('fish', 'Fish', 'Beginner', '#3277ae', fishSteps, { page: 16 })

// Swan, pp. 11–12. After step 7 the model is viewed edge-on to the
// original crease. The body is mirrored across z=0, then fanned open.
function swanFlat(n) {
  const start = [-1, 1],
    L = [-0.17, -1],
    R = [1, 0.17],
    C = [-0.17, 0.17]
  const layers = [
    flat(0, [start, L, R], [1, 0.89, 1.02]),
    face(
      [
        [-1, 1, 0],
        [...L, 0],
        [...C, 0.07],
      ],
      [1.12, 0.92, 0.84],
    ),
    face(
      [
        [-1, 1, 0],
        [...C, 0.08],
        [...R, 0],
      ],
      [1.05, 0.95, 0.87],
    ),
  ]
  if (n === 3) return [...layers, flat(0.002, [L, [1, -1], R], [0.84, 0.96, 1], true)]
  const apex = n === 4 ? [-0.17, 0.17] : n === 5 ? [0.415, -0.415] : [0.71, -0.71]
  if (n === 4)
    return [
      ...layers,
      face(
        [
          [...L, 0],
          [...R, 0],
          [...apex, 0.11],
        ],
        [0.92, 0.99, 1.07],
        true,
      ),
    ]
  const A = n === 5 ? [-0.17, -0.415] : [-0.17, -0.12],
    B = n === 5 ? [0.415, 0.17] : [0.12, 0.17]
  return [
    ...layers,
    face(
      [
        [...L, 0],
        [...R, 0],
        [...B, 0.09],
        [...A, 0.09],
      ],
      [0.9, 1, 0.94, 0.97],
      true,
    ),
    face(
      [
        [...A, 0.09],
        [...B, 0.09],
        [...apex, 0.18],
      ],
      [1.04, 0.95, 1.06],
    ),
  ]
}
function swan(n) {
  const fan = n === 23
  return sides.flatMap((s) => {
    const gap = fan ? 0.36 : 0.065
    const p = ([x, y], w = 1) => [x, y, w * s * gap]
    const tail = p(n === 7 ? [1.2, -0.43] : [1.83, 0.46], 0)
    const root = p([0.32, -0.58], 1)
    const shoulder = p([1.14, 0.02], 0.62),
      top = p([1.2, 0.91], 0.24)
    const heel = p([1.21, -0.42], 0.8)
    const breast = p(n <= 11 ? [-1.1, -0.29] : [-1.06, -0.52], 0.76)
    const front = p(n <= 14 ? [-1.1, 0.93] : [-1.16, 0.45], 0.23)
    const point = p([-3.84, 0.93], 0.01)
    const body = [
      face([root, shoulder, heel], [1.04, 0.83, 0.95]),
      face([root, top, shoulder], [0.83, 1.16, 0.99]),
      face([top, tail, heel], [0.87, 1.15, 0.89]),
      face([top, heel, shoulder], [0.9, 0.85, 0.91]),
      face([front, root, breast], [1.05, 0.95, 0.88]),
      face([front, shoulder, root], [0.96, 0.92, 1.04]),
      face([front, top, shoulder], [0.98, 0.8, 0.84]),
    ]
    if (n === 7 || n === 8)
      return [
        face([point, top, root], [1, 0.92, 0.88]),
        face([root, top, heel], [0.84, 0.93, 1.02]),
        face([shoulder, tail, top], [0.91, 1.07, 0.88]),
      ]
    if (n <= 11)
      return [
        face([point, top, heel], [1, 0.95, 0.82]),
        face([shoulder, tail, top], [0.85, 1.08, 0.9]),
        face([point, root, heel], [1, 0.84, 0.97]),
        face([point, p([0.35, 0.55], 1.65), root], [1.09, 1.06, 0.93]),
        face([root, p([0.35, 0.55], 1.65), top], [0.74, 0.86, 1.13]),
      ]
    if (n <= 14) {
      const tip = p(n === 12 ? [-2.7, 2.22] : n === 13 ? [-1.62, 3.67] : [-3.42, 2.63], 0)
      const elbow = p(n === 13 ? [-1.53, -0.08] : [-1.78, 0.02], 1.4)
      return [
        ...body,
        face([elbow, front, tip], [1, 0.89, 1.07]),
        face([elbow, breast, front], [0.93, 0.87, 0.74]),
        face([breast, root, front], [0.79, 0.85, 1.14]),
      ]
    }
    if (n <= 19) {
      const spread = n < 19 ? 0.61 : 0.07
      const collar = [-0.97, 0.56, spread * s],
        spine = [-1.06, 0.69, 0]
      const crease = [-0.26, 0.83, spread * 0.78 * s],
        center = [-0.26, 0.91, 0]
      const end = [2.28, 1.32, 0]
      const layers = [
        face([front, collar, spine], [0.83, 1, 0.94]),
        face([collar, spine, center, crease], [0.93, 1.04, 1.07, 0.87]),
        face([front, collar, breast], [0.93, 0.92, 0.73]),
      ]
      if (n === 15) return [...body, ...layers, face([crease, center, end], [0.93, 1.07, 1.06])]
      const turn = [-0.72, 0.77, spread * 0.65 * s],
        inner = [-0.72, 0.84, 0]
      layers.push(face([turn, inner, center, crease], [1.05, 1.09, 0.97, 0.91]))
      if (n === 16) layers.push(face([turn, inner, [-2.63, 0.53, 0]], [1.05, 1.09, 0.95]))
      else {
        const base = [0.96, 1.14, spread * 0.18 * s]
        const bill = n === 17 ? [1.57, 1.36, 0] : [1.4, 1.29, 0]
        layers.push(face([turn, inner, bill, base], [0.93, 1.14, 1.1, 0.9]))
        if (n !== 17) layers.push(face([base, bill, [1.22, 1.14, spread * 0.23 * s]], [0.97, 1, 0.79], true))
      }
      return [...body, ...layers]
    }
    const bend = p([0.01, 1.08], 0.23),
      throat = p([-0.12, 1.45], 0.08)
    const crown = p(n === 20 ? [-0.07, 2.51] : [-0.64, 1.98], 0.08)
    const beak = p(n === 20 ? [-0.26, 2.85] : [-1.62, 1.53], 0)
    const bridge = p(n === 20 ? [-0.48, 2.11] : [-0.94, 1.98], 0.13)
    const chin = p(n === 20 ? [-0.28, 1.7] : [-0.79, 1.75], 0.36)
    const neck = [
      face([front, bend, throat], [0.81, 1, 0.91]),
      face([front, p([-1.04, 0.1], 0.6), bend], [1.1, 0.89, 0.82]),
      face([bend, throat, crown, chin], [0.89, 1, 1.07, 0.77]),
      face([chin, bridge, crown], [0.92, 1.1, 0.87]),
      face([bridge, beak, chin], [0.98, 1.15, 0.78]),
      face([p([-1.35, 1.71], 0.19), beak, p([-1.33, 1.58], 0.19)], [0.7, 0.8, 0.74], true),
    ]
    if (n === 20) return [...body, ...neck.slice(0, -1)]
    const wingTip = p(n === 21 ? [1.25, -0.13] : n === 22 ? [1.35, -0.93] : [1.87, 0.28], fan ? 2.9 : 1.65)
    const mid = p(fan ? [1.5, 0.74] : [1.15, 0.35], fan ? 1.78 : 1.28)
    const wingRoot = p([-0.63, 0.03], 0.8)
    const wings = [
      face([wingRoot, top, mid], [0.78, 1.09, 0.94]),
      face([wingRoot, mid, wingTip], [1.07, 1.14, 0.87]),
      face([root, wingTip, wingRoot], [0.89, 1.04, 0.69]),
      face([root, heel, wingTip], [0.83, 0.81, 1.08]),
    ]
    return [...body.slice(0, 5), ...neck, ...wings]
  })
}
const swanSteps = [
  step(
    'Fold the diagonal',
    'Start white side up. Fold the upper right corner onto the lower left corner to make a triangle.',
    [
      flat(0, [square[0], square[3], square[2]], [0.92, 1, 0.87]),
      face(
        [
          [-1, 1, 0],
          [-1, -1, 0.12],
          [1, -1, 0],
        ],
        [1.08, 0.99, 0.93],
      ),
    ],
  ),
  step(
    'Narrow the triangle',
    'Fold the left edge to the diagonal. Repeat on the other side, keeping the two folds symmetrical.',
    [
      flat(
        0,
        [
          [-1, 1],
          [-0.17, -1],
          [1, -1],
        ],
        [1, 0.9, 0.91],
      ),
      face(
        [
          [-1, 1, 0],
          [-0.17, -1, 0],
          [0.41, -0.41, 0.12],
        ],
        [1.1, 1, 0.84],
      ),
    ],
  ),
  step(
    'Reopen the center',
    'Open the diagonal fold. Keep the two narrow folds in place to reveal a kite.',
    swanFlat(3),
  ),
  step(
    'Fold the wide end',
    'Bring the lower right point to the center seam, creasing across the two wide corners.',
    swanFlat(4),
  ),
  step(
    'Mark the halfway point',
    'Touch the tip of the white flap to the new crease and open it again.',
    swanFlat(4),
    [12, 18],
    [plane(0.11, [-0.17, -0.415], [0.415, 0.17])],
  ),
  step(
    'Fold past the crease',
    'Fold the tip down again. Match the crease from the previous fold with the bottom edge of the flap.',
    swanFlat(6),
  ),
  step(
    'Close the kite',
    'Fold the model in half along the first diagonal. Rotate the long point to the left.',
    swan(7),
  ),
  step(
    'Swing the tail down',
    'Pivot the little triangle on the right downward about 30 degrees, then flatten the layers.',
    swan(8),
    [13, 26],
  ),
  step(
    'Slim the neck',
    'Fold one lower edge to the upper edge. Turn over and repeat, keeping both long edges aligned.',
    swan(9),
  ),
  step(
    'Mark the neck length',
    'Touch the long tip to the tail, press the fold, and open it again.',
    swan(10),
    [10, 19],
    [plane(0.1, [-1, 0.93], [-1.1, 0.12])],
  ),
  step(
    'Set a diagonal crease',
    'Mark a diagonal from the top of that crease to the inner corner at the lower flap. Unfold.',
    swan(11),
    [-10, 14],
    [plane(0.11, [-1, 0.93], [0.32, -0.58])],
  ),
  step(
    'Wrap the neck outside',
    'Spread the long point and lift it up, wrapping the edges around the body on the diagonal fold.',
    swan(12),
  ),
  step(
    'Close the reverse fold',
    'Guide the old ridge inside the outer layers. Flatten the raised neck on both sides.',
    swan(13),
    [24, 20],
  ),
  step(
    'Turn the neck back',
    'Reverse the long point inside so that it lies along the back, pointing toward the tail.',
    swan(14),
  ),
  step(
    'Open the front',
    'Spread the two sides of the neck at the front and flatten the exposed folds.',
    swan(15),
    [-14, 48],
  ),
  step(
    'Double back the tip',
    'Fold most of the long neck back toward its base, leaving about a quarter straight.',
    swan(16),
    [-8, 45],
  ),
  step(
    'Make the beak pleat',
    'Fold about three quarters of the flap back toward the point to make a small pleat.',
    swan(17),
    [19, 27],
  ),
  step(
    'Blunt the beak',
    'Tuck a small amount of the very end down to soften the sharp point.',
    swan(18),
    [14, 32],
  ),
  step(
    'Close the neck',
    'Fold the spread neck in half down its length, keeping the pleats aligned.',
    swan(19),
  ),
  step(
    'Lift the head',
    'Reverse the folded head forward inside the neck until it rises at a right angle to the back.',
    swan(20),
  ),
  step(
    'Bend the head',
    'Wrap the head down over the neck in an outside reverse fold. Fold the near and far wing tips down.',
    swan(21),
  ),
  step(
    'Fold the wing layers',
    'Fold the next flap down on each side. Keep the central point upright, then ease the base open.',
    swan(22),
    [-21, 23],
  ),
  step(
    'Fan the feathers',
    'Spread the layers at the back into a fan. Set the swan upright and adjust the neck and beak.',
    swan(23),
    [25, 21],
  ),
]
swanSteps.slice(11).forEach((step) => (step.page = 19))
save('swan', 'Swan', 'Intermediate', '#228e7c', swanSteps, { page: 18 })
