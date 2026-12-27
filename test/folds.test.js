import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { createFold, sheet, buildGuide } from '../src/folds/index.js'
import { practice } from '../src/folds/practice.js'
import { frameFold } from '../src/folds/frame.js'
import { sub, side, middle, Paper, vertical, dot, rotation } from '../src/folds/paper.js'
import { draw, prepare, angles, fitView } from '../src/render.js'
const load = (id) => buildGuide(JSON.parse(readFileSync('guides/' + id + '.json')))
const distance = (a, b) => Math.hypot(...sub(a, b))
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-8, message)

const models = readdirSync('guides')
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.slice(0, -5))
  .filter(sheet)
// Use boundary functions independent of the fold programs. Each is
// 1 on the rim and less than 1 everywhere inside the starting sheet.
const square = {
  paper: 'Square',
  area: 2,
  perimeter: 4 * Math.SQRT2,
  onSheet: ([x, y]) => Math.abs(x) + Math.abs(y),
}
const triangle = {
  paper: 'Right triangle',
  area: 1,
  perimeter: 2 + 2 * Math.SQRT2,
  onSheet: ([x, y]) => Math.max(1 + y, Math.abs(x) - y),
}
const uprightSquare = {
  paper: 'Square',
  area: 4,
  perimeter: 8,
  onSheet: ([x, y]) => Math.max(Math.abs(x), Math.abs(y)),
}
const wideRectangle = {
  paper: '1:2 rectangular',
  area: 8,
  perimeter: 12,
  onSheet: ([x, y]) => Math.max(Math.abs(x) / 2, Math.abs(y)),
}
const outlines = {
  dragonfly: wideRectangle,
  baldEagle: wideRectangle,
  kingTut: uprightSquare,
  gerbil: {
    paper: 'Equilateral triangle',
    area: 4 / Math.sqrt(3),
    perimeter: 12 / Math.sqrt(3),
    onSheet: ([x, y]) => Math.max(-y, Math.sqrt(3) * Math.abs(x) + y),
  },
  seatedLady: {
    paper: '2:3 rectangular',
    area: 6,
    perimeter: 10,
    onSheet: ([x, y]) => Math.max(Math.abs(x) / 1.5, Math.abs(y)),
  },
  nun: {
    paper: 'US Letter',
    area: 88 / 17,
    perimeter: 4 + 88 / 17,
    onSheet: ([x, y]) => Math.max(Math.abs(x), Math.abs(17 * y + 5) / 22),
  },
  cap: {
    paper: '1:2 rectangular',
    area: 8,
    perimeter: 12,
    onSheet: ([x, y]) => Math.max(Math.abs(x), Math.abs(y) / 2),
  },
  kangaroo: triangle,
  songbird: triangle,
  vulture: { ...square, onSheet: ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) * Math.SQRT2 },
  rocket: uprightSquare,
}
for (const id of models) {
  const guide = load(id)
  const { uv, faces, sample } = sheet(id)
  const outline = outlines[id] ?? square
  const { onSheet } = outline
  test(id + ' preserves the area and boundary of its original sheet', () => {
    assert.equal(guide.paper, outline.paper)
    let area = 0,
      perimeter = 0
    for (const { indices, borders } of faces) {
      const polygon = indices.map((v) => uv[v])
      polygon.forEach((a, i) => {
        const b = polygon[(i + 1) % polygon.length]
        assert.ok(onSheet(a) <= 1 + 1e-9)
        area += side([0, 0], a, b) / 2
        if (borders[i].length === 1) {
          // The midpoint must be on the rim too. A slit into the sheet fails.
          const [x, y] = a.map((v, j) => (v + b[j]) / 2)
          near(onSheet([x, y]), 1, 'interior cut')
          perimeter += distance(a, b)
        }
      })
    }
    near(area, outline.area)
    near(perimeter, outline.perimeter)
    for (const p of sample(0, 0).vertices) near(p[2], 0)
  })
  test(id + ' keeps tips in frame at normal zoom after rotating the camera', () => {
    for (const i of guide.steps.keys()) {
      const fold = createFold(guide, i)
      const tracking = frameFold(fold)
      for (const t of [0, 0.15, 0.29, 0.4, 0.5, 0.63, 0.81, 0.94, 1]) {
        const pose = fold(t)
        const planned = tracking(t)
        for (const view of [pose.view, [90, 0], [180, 0], [0, 90], [48, -65], [-112, 23]]) {
          const camera = { ...planned, matrix: angles(...view), zoom: 1, pan: [0, 0] }
          const { frame, matrix, origin } = fitView(pose, camera)
          for (const point of pose.vertices) {
            const offset = sub(point, origin)
            for (const axis of [0, 1]) {
              const distance = Math.abs(dot(matrix[axis], offset) - frame[axis])
              assert.ok(distance <= frame[axis + 2] / 2 + 1e-8, id + ' step ' + (i + 1) + ' at ' + t)
            }
          }
        }
      }
    }
  })
  test(guide.title + ' scrubs through the same material without endpoint jumps', () => {
    for (const [i, step] of guide.steps.entries()) {
      const fold = createFold(guide, i)
      const frame = frameFold(fold)
      const message = id + ' step ' + (i + 1)
      if (i) assert.deepEqual(fold(0), sample(i - 1, 1), message)
      const pose = structuredClone(fold(0.342))
      assert.notDeepEqual(pose.vertices, step.vertices, message)
      assert.deepEqual(fold(1).vertices, step.vertices)
      for (const t of [0, 1]) {
        const expected = prepare(fold(t))
        const actual = frame(t)
        for (const key of ['origin', 'frame']) {
          assert.ok(
            actual[key].every((v, k) => Math.abs(v - expected[key][k]) < 1e-8),
            message,
          )
        }
        const limit = fold(t === 1 ? 0.99999 : 0.00001)
        for (const [j, v] of fold(t).vertices.entries())
          assert.ok(distance(v, limit.vertices[j]) < 1e-6, message)
      }
      fold(0.78)
      assert.deepEqual(fold(0.342), pose)
    }
  })
}
for (const id of [...models, ...Object.keys(practice)]) {
  const { keys, faces, uv } = practice[id] ?? sheet(id)
  test(id + ' has compatible hinges and rigid panels on every action', () => {
    for (const { step, start, motions, paths } of keys.slice(0, -1)) {
      for (const t of [0.001, 0.18, 0.4, 0.5, 0.72, 0.999, 1]) {
        const points = start.map((p, i) => motions[i](p, t))
        for (const [i, { indices }] of faces.entries()) {
          const message = 'step ' + (step + 1) + ' panel ' + i
          for (const [j, a] of indices.entries()) {
            // Check both sides independently before assembling shared vertices.
            near(distance(points[a], paths[i].fn(start[a], t)), 0, message + ' hinge')
            for (const b of indices.slice(j + 1)) {
              // Diagonals as well as edges rule out shear in quadrilaterals.
              near(distance(points[a], points[b]), distance(uv[a], uv[b]), message + ' length')
            }
          }
        }
      }
    }
  })
}

function contacts(id) {
  const { vertices } = load(id).steps.at(-1)
  const floor = Math.min(...vertices.map(([, y]) => y))
  return vertices.filter(([, y]) => y - floor < 1e-8)
}

test('the penguin opens its beak and spreads the two side corners into wings', () => {
  const { uv, sample, steps } = sheet('penguin')
  assert.equal(steps.length, 28)
  const { vertices } = sample(steps.length - 1, 1)
  const corner = (x, y) => vertices[uv.findIndex(([u, v]) => u === x && v === y)]
  const [billX, billY] = corner(0, 1)
  assert.ok(billX < -0.25 && billY > 0.35)
  assert.ok(vertices.some(([x, y]) => x < billX && y > billY + 0.03), 'missing upper beak')
  assert.ok(corner(0, -1)[0] > 0.4, 'tail should project behind the legs')

  const left = corner(-1, 0)
  const right = corner(1, 0)
  near(left[0], right[0])
  near(left[1], right[1])
  near(left[2], -right[2])
  assert.ok(Math.abs(left[2]) > 0.02)
})

test('the penguin rests on two separate level soles', () => {
  const floor = contacts('penguin')
  for (const s of [-1, 1]) {
    const sole = floor.filter(([, , z]) => s * z > 0.05)
    const xs = sole.map(([x]) => x)
    assert.ok(Math.max(...xs) - Math.min(...xs) > 0.04, 'missing flat sole on side ' + s)
  }
})

// Look through a flat stack from back to front. Identify material using
// its original side and whether it moved between two diagram positions.
function layersAt(sample, step, point) {
  return sample(step - 1, 1)
    .faces.filter(({ points, rank }) =>
      points.every((a, j) => Math.sign(rank) * side(a, points[(j + 1) % points.length], point) > 1e-8),
    )
    .sort((a, b) => Math.abs(a.rank) - Math.abs(b.rank))
}

// Compare a stack to its last flat pose by following the same pieces of
// paper. A rear tuck has the same outline as a sink, but leaves a moved
// layer exposed on the back.
function movedLayers(id, before, after, point) {
  const { sample } = practice[id] ?? sheet(id)
  const flat = sample(before - 1, 1).vertices
  return layersAt(sample, after, point).map(({ indices, points }) =>
    indices.some((i, j) => distance(flat[i], points[j]) > 1e-8),
  )
}

function assertEnclosed(id, before, after, point) {
  const moved = movedLayers(id, before, after, point)
  assert.ok(moved.includes(true))
  assert.equal(moved[0], false)
  assert.equal(moved.at(-1), false)
}

// Adjacent panels of the same packet count as one layer here.
function layerStack(id, before, step, point) {
  const { uv, sample } = sheet(id)
  const open = sample(before - 1, 1).vertices
  const layers = layersAt(sample, step, point).map(({ points, indices }) => {
    const far = middle(indices.map((i) => uv[i]))[1] < 0
    const folded = points.some((p, j) => distance(p, open[indices[j]]) > 1e-8)
    if (folded) return far ? 'far tip' : 'near tip'
    return far ? 'back' : 'front'
  })
  return layers.filter((layer, i) => layer !== layers[i - 1])
}

test('the fish reverses the chin between the sides and locks the far corner inside the near one', () => {
  const { uv, sample } = sheet('fish')
  const tip = (y) => uv.findIndex(([u, v]) => Math.hypot(u, v - y) < 1e-8)
  const front = tip(Math.SQRT2 - 1),
    back = tip(1 - Math.SQRT2)
  const chin = sample(10, 1).vertices
  assert.ok(chin[front][2] > 0.2 && chin[back][2] < -0.2)
  near(chin[tip(0)][2], 0)
  assert.ok(chin[tip(0)][1] > 0.1)
  assert.deepEqual(layerStack('fish', 10, 12, [0.05, 0.117]), ['back', 'far tip', 'near tip', 'front'])
  const open = sample(11, 1).vertices
  for (const i of [12, 13]) {
    const pocket = sample(i, 1).vertices
    near(distance(pocket[back], open[back]), 0)
    assert.ok(pocket[front][2] > 0.05)
  }
  for (const step of [15, 16, 17, 18]) {
    const closed = sample(step - 1, 1).vertices
    near(distance(closed[front], closed[back]), 0)
    assert.deepEqual(layerStack('fish', 10, step, [0.18, 0.17]), [
      'back',
      'front',
      'near tip',
      'far tip',
      'near tip',
      'front',
    ])
  }
})

test('the fish raises both tail points together before releasing the inner one', () => {
  const { uv, sample } = sheet('fish')
  const outer = uv.findIndex(([x]) => x === 1)
  const inner = uv.findIndex(([x]) => x === -1)
  for (const t of [0.25, 0.5, 0.75, 1]) {
    const { vertices } = sample(15, t)
    near(distance(vertices[outer], vertices[inner]), 0)
  }
  const raised = sample(15, 1).vertices[outer]
  assert.ok(raised[1] > 0.2)
  for (const i of [16, 17]) {
    const { vertices } = sample(i, 1)
    near(distance(vertices[outer], raised), 0)
    near(distance(vertices[inner], [1, 0, 0]), 0)
  }
})

test('the swan marks the neck by touching the long point to the tail', () => {
  const { uv, sample } = sheet('swan')
  const neck = uv.findIndex(([x]) => x === -1)
  const tail = uv.findIndex(([x]) => x === 1)
  const point = sample(9, 0.5).vertices[neck]
  near(point[2], 0)
  assert.ok(layersAt(sample, 9, point).some(({ indices }) => indices.includes(tail)))
  near(distance(sample(9, 1).vertices[neck], sample(9, 0).vertices[neck]), 0)
})

test('the duck and swan open both sides of the base for balance', () => {
  for (const id of ['duck', 'swan']) {
    const floor = contacts(id)
    for (const sign of [-1, 1]) assert.ok(floor.some(([, , z]) => sign * z > 0.01), id)
  }
  // The swan's base is already open before the wings fan out.
  const { sample } = sheet('swan')
  const before = sample(21, 1).vertices
  const after = sample(22, 1).vertices
  for (const sign of [-1, 1])
    assert.ok(before.some((p, i) => p[1] < -0.25 && sign * p[2] > 0.01 && distance(p, after[i]) < 1e-8))
})

test('the swan wraps the neck outside, reverses it inside and keeps the beak between the two sides', () => {
  const outside = ['far tip', 'back', 'front', 'near tip']
  const inside = ['back', 'far tip', 'near tip', 'front']
  assert.deepEqual(layerStack('swan', 11, 13, [-0.04, -0.07]), outside)
  assert.deepEqual(layerStack('swan', 13, 14, [-0.19, 0.25]), inside)
  assert.deepEqual(layerStack('swan', 13, 19, [-0.19, 0.25]), inside)
  assert.deepEqual(layerStack('swan', 19, 20, [-0.11, 0.28]), inside)
  assert.deepEqual(layerStack('swan', 20, 21, [-0.13, 0.35]), outside)
  const { uv, sample } = sheet('swan')
  const tip = uv.findIndex(([x]) => x === -1)
  const flat = sample(14, 1).vertices
  for (const [, , z] of flat) near(z, 0)
  for (const i of [15, 16, 17]) {
    const { vertices } = sample(i, 1)
    near(vertices[tip][1], 0)
    near(vertices[tip][2], 0)
  }
})

test('King Tut sinks the original center inside the rim and frees two separate ornaments', () => {
  const { sample, uv } = sheet('kingTut')
  const center = uv.findIndex(([x, y]) => x === 0 && y === 0)
  const rim = Math.SQRT1_2 - 1
  near(sample(11, 1).vertices[center][1], 2 * rim)
  for (const sign of [-1, 1]) assertEnclosed('kingTut', 10, 12, [sign * 0.043, -0.42])

  const tips = uv.flatMap(([x, y], i) =>
    Math.abs(x - 1) + Math.abs(y) < 1e-8 || Math.abs(y - 1) + Math.abs(x) < 1e-8 ? [i] : [],
  )
  assert.equal(tips.length, 2)
  const folded = sample(19, 1).vertices
  near(distance(folded[tips[0]], folded[tips[1]]), 0)
  const [a, b] = tips.map((i) => sample(21, 1).vertices[i])
  assert.ok(a[0] * b[0] < 0)
  for (const i of tips) assert.ok(sample(21, 1).vertices[i][1] < sample(20, 1).vertices[i][1])
})

test('King Tut opens a symmetric crown and lifts the face clear of the headdress', () => {
  const { sample } = sheet('kingTut')
  const crown = sample(10, 1).vertices
  for (const axis of [0, 2]) {
    const extent = crown.map((v) => v[axis])
    near(Math.max(...extent), -Math.min(...extent))
    assert.ok(Math.max(...extent) > 0.25)
  }
  for (const [, , z] of sample(22, 1).vertices) near(z, 0)
  const mask = sample(23, 1).vertices
  assert.ok(mask.some(([x, , z]) => Math.abs(x) < 1e-8 && z > 0.18))
  assert.ok(mask.every(([, , z]) => z >= -1e-8))
})

test('the gerbil reverses the tail and rests on both feet and its seat', () => {
  const { uv, sample } = sheet('gerbil')
  const tail = uv.findIndex(([, y]) => y === 1)
  near(sample(4, 1).vertices[tail][1], 1)
  near(sample(5, 1).vertices[tail][0], 1 / Math.sqrt(3) - 1)
  const raised = sample(10, 1).vertices[tail]
  assert.ok(raised[1] > 0.55)
  const nose = uv.findIndex(([x, y]) => x === 0 && y === -1)
  assert.ok(sample(12, 1).vertices[nose][1] < sample(11, 1).vertices[nose][1])
  const wrap = sample(13, 0.5).vertices
  for (const sign of [-1, 1]) assert.ok(wrap.some(([x, y, z]) => x < 0 && y > 0.4 && sign * z > 0.01))
  const bent = sample(13, 1).vertices[tail]
  assert.ok(bent[0] < raised[0] && bent[1] < raised[1])
  const floor = contacts('gerbil')
  assert.ok(floor.some(([x]) => x < 0))
  for (const sign of [-1, 1]) {
    assert.ok(floor.some(([x, , z]) => x > 0.65 && sign * z > 0.02))
  }
})

test('the dragonfly turns the four original corners into two raised pairs of wings', () => {
  const { uv, sample } = sheet('dragonfly')
  const flat = sample(19, 1).vertices
  const raised = sample(30, 1).vertices
  for (const s of [-1, 1]) {
    const tips = uv.flatMap(([x, y], i) => (x === 2 * s && Math.abs(y) === 1 ? [i] : []))
    assert.equal(tips.length, 2)
    for (const i of tips) {
      assert.ok(s * flat[i][0] > 0.6)
      assert.ok(uv[i][1] * flat[i][1] > 0.15)
      near(flat[i][2], 0)
      assert.ok(raised[i][2] > 0.08)
    }
    near(raised[tips[0]][2], raised[tips[1]][2])
  }
})

test('the bald eagle separates the talons while keeping the two tail layers together', () => {
  const { uv, sample } = sheet('baldEagle')
  const profile = sample(25, 1).vertices
  const final = sample(30, 1).vertices
  const point = (x, y) => uv.findIndex(([a, b]) => a === x && b === y)
  const feet = [point(-2, 1), point(2, 1)]
  near(distance(profile[feet[0]], profile[feet[1]]), 0)
  const [a, b] = feet.map((i) => final[i])
  near(a[0], b[0])
  near(a[1], b[1])
  assert.ok(a[2] * b[2] < 0)
  const tail = final[point(-2, -1)]
  near(distance(tail, final[point(2, -1)]), 0)
  const wing = final[point(0, -1)]
  const beak = final[point(0, 1)]
  assert.ok(wing[1] > 0 && tail[1] < 0 && tail[1] > a[1])
  assert.ok(tail[0] < 0 && beak[0] > a[0] && beak[1] < 0)
})

test('the vulture stretches point to point and separates its two feet', () => {
  const { uv, sample } = sheet('vulture')
  const corners = uv.flatMap(([x, y], i) => (Math.abs(x * y) > 0.499999 ? [i] : []))
  assert.equal(corners.length, 4)
  const { vertices } = sample(3, 1)
  const [bill, a, b, tail] = corners.sort((u, v) => vertices[u][0] - vertices[v][0])
  near(vertices[bill][0], -1)
  near(vertices[tail][0], 1)
  near(distance(vertices[a], vertices[b]), 0)
  const final = sample(11, 1).vertices
  near(final[a][1], final[b][1])
  assert.ok(final[a][2] * final[b][2] < 0)
})

test('the songbird opens the two wings and both feet independently of the tail', () => {
  const { uv, sample } = sheet('songbird')
  const { vertices: flat } = sample(9, 1)
  const { vertices: final } = sample(25, 1)
  const tail = uv.findIndex(([, y]) => y === -1)
  for (const span of [1, 0.5]) {
    const pair = uv.flatMap(([x, y], i) =>
      Math.abs(Math.abs(x) - span) < 1e-8 && Math.abs(y + 1 - span) < 1e-8 ? [i] : [],
    )
    assert.equal(pair.length, 2)
    const [a, b] = pair
    if (span === 0.5) for (const i of pair) near(distance(flat[i], flat[tail]), 0)
    near(final[a][0], final[b][0])
    near(final[a][1], final[b][1])
    assert.ok(final[a][2] * final[b][2] < 0)
    assert.ok(span === 1 ? final[a][0] < final[tail][0] : final[a][0] > final[tail][0])
  }
})

test('the seated lady releases all four corners into two matching pairs', () => {
  const { uv, sample } = sheet('seatedLady')
  const { vertices } = sample(8, 1)
  const corners = uv.flatMap(([x, y], i) => (Math.abs(x) === 1.5 && Math.abs(y) === 1 ? [vertices[i]] : []))
  assert.equal(corners.length, 4)
  for (const sign of [-1, 1]) {
    const pair = corners.filter(([x]) => Math.sign(x) === sign)
    assert.equal(pair.length, 2)
    for (const point of pair) near(distance(point, [sign, 0.5, 0]), 0)
  }
})

test('the nun reverses both sleeves inside before bowing the hood and tucking the arms', () => {
  const { uv, sample } = sheet('nun')
  assertEnclosed('nun', 12, 13, [-0.24, -0.27])
  for (const sign of [-1, 1]) {
    const corner = uv.findIndex(([x, y]) => x === sign && Math.abs(y - 0.5) < 1e-8)
    const hand = uv.findIndex(([x, y]) => x === sign && Math.abs(y - 11 / 12) < 1e-8)
    near(distance(sample(11, 1).vertices[corner], [0, -0.55, 0]), 0)
    near(distance(sample(12, 1).vertices[corner], [-0.4, -0.15, 0]), 0)
    assert.ok(sample(13, 1).vertices[hand][0] < -0.55)
  }
  const hood = uv.findIndex(([x, y]) => x === 0 && y === 1)
  assert.ok(sample(13, 1).vertices[hood][1] < sample(12, 1).vertices[hood][1] - 0.1)
})

test('the nun rests on the hem with both feet projecting to the left', () => {
  const floor = contacts('nun')
  assert.ok(
    floor.some(([x]) => x > 0.3),
    'rear hem is lifted',
  )
  assert.ok(floor.filter(([x]) => x < -0.65).length >= 2, 'toe tips are lifted')
})

test('the kangaroo turns back to the colored side before forming the diamond', () => {
  const { sample, uv } = sheet('kangaroo')
  const corner = uv.findIndex(([x]) => x === -1)
  near(sample(0, 1).vertices[corner][0], 1)
  near(sample(1, 1).vertices[corner][0], -1)
  assert.ok(sample(1, 1).faces.every((face) => face.white === 'front'))
})

test('the kangaroo stands on its tail and both feet', () => {
  const points = contacts('kangaroo')
  const stance = (side) => points.filter(([, , z]) => (Math.abs(z) < 1e-8 ? !side : Math.sign(z) === side))
  for (const side of [-1, 0, 1]) {
    const xs = stance(side).map(([x]) => x)
    assert.ok(Math.max(...xs) - Math.min(...xs) > 0.09, 'missing flat contact on side ' + side)
  }
})

test('the rocket tucks both pairs of center triangles inside the base', () => {
  const { sample, uv } = sheet('rocket')
  assertEnclosed('rocket', 7, 8, [0.011, -0.855])
  assertEnclosed('rocket', 10, 11, [0.012, -0.94])
  for (const sign of [-1, 1]) {
    const first = uv.findIndex(([x, y]) => x === 0 && y === sign)
    const second = uv.findIndex(([x, y]) => x === sign && y === 0)
    const turned = sample(7, 1).vertices
    assert.ok(turned[first][1] > -0.8)
    near(turned[second][1], -1)
    const closed = sample(10, 1).vertices
    near(distance(closed[first], turned[first]), 0)
    assert.ok(closed[second][1] > -0.92)
  }
})

test('the rocket stands on four separate tips surrounding the center', () => {
  const feet = contacts('rocket')
  assert.equal(feet.length, 4)
  const corners = new Set()
  for (const [x, , z] of feet) {
    assert.ok(Math.abs(x) > 0.1 && Math.abs(z) > 0.1)
    corners.add([Math.sign(x), Math.sign(z)].join(','))
  }
  assert.equal(corners.size, 4)
})

test('one half rotates through 90 degrees and meets the stationary half without welding', () => {
  const p = new Paper()
  p.fold(...vertical(0), [1, 0])
  p.step([0, 0])
  const { uv, sample } = p.compile()
  const left = uv.findIndex((v) => v[0] === -1),
    right = uv.findIndex((v) => v[0] === 1)
  near(sample(0, 0.5).vertices[right][2], 1)
  near(sample(0, 0.5).vertices[left][0], -1)
  near(distance(sample(0, 1).vertices[right], sample(0, 1).vertices[left]), 0)
  assert.notEqual(left, right)
})
test('a fold paused at an intermediate diagram resumes about the same off-center hinge', () => {
  const p = new Paper()
  const hinge = vertical(0.25)
  const turn = rotation(...hinge, -180)
  p.divide(...hinge)
  p.moveThrough((panel, [x]) => (x > 0.25 ? turn : null), undefined, { view: [0, 0], at: 1 / 3 })
  p.step([0, 0])
  const { uv, sample } = p.compile()
  const tip = uv.findIndex(([x]) => x === 1)
  near(distance(sample(0, 1).vertices[tip], turn(uv[tip], 1 / 3)), 0)
  near(distance(sample(1, 0.5).vertices[tip], turn(uv[tip], 2 / 3)), 0)
  near(distance(sample(1, 1).vertices[tip], turn(uv[tip])), 0)
})

test('a precrease lifts the paper and returns it flat', () => {
  const fold = createFold(load('duck'), 0)
  const height = (t) => Math.max(...fold(t).vertices.map((p) => Math.abs(p[2])))
  near(height(0), 0)
  // Each half swing covers 170 degrees. At the quarter points the
  // corner is 85 degrees above the table, moving at its fastest.
  near(height(0.25), Math.sin((85 * Math.PI) / 180))
  near(height(0.5), Math.sin((170 * Math.PI) / 180))
  near(height(0.75), height(0.25))
  near(height(1), 0)
})
test('static guides still work without trajectories', () => {
  assert.equal(createFold({ id: 'custom', steps: [{}] }, 0), null)
})

// When a panel lands flush, depth alone cannot decide which color to
// show. Compare the actual raster on both sides of every contact event.
test('folded layers do not flash their reverse color on contact', () => {
  const width = 135,
    height = 105
  let image
  const context = {
    createImageData: () => ({ data: new Uint8ClampedArray(width * height * 4), width, height }),
    putImageData: (value) => (image = value),
    beginPath() {},
    lineTo() {},
    moveTo() {},
    stroke() {},
  }
  const canvas = { getContext: () => context }
  function render(pose, back) {
    const camera = prepare(pose, back ? [157, 18] : pose.view)
    draw(canvas, pose, '#d83a26', camera, { width, height, ratio: 1, margin: 0.91 })
    return image.data.slice()
  }
  for (const id of models) {
    const { sample, keys, steps } = sheet(id)
    for (const [i, step] of steps.entries()) {
      let time = 0
      for (const { weight } of keys.slice(steps[i - 1]?.end ?? 0, step.end)) {
        const end = (time + weight) / step.duration
        for (const back of [false, true]) {
          for (const [a, b] of [
            [time / step.duration, time / step.duration + 0.001],
            [end - 0.001, end],
          ]) {
            const before = render(sample(i, a), back),
              after = render(sample(i, b), back)
            let changed = 0,
              covered = 0
            for (let k = 0; k < before.length; k += 4) {
              if (before[k + 3] && after[k + 3]) {
                covered++
                if (Math.abs(before[k + 1] - after[k + 1]) > 64) changed++
              }
            }
            assert.ok(changed < covered * 0.025, id + ' step ' + (i + 1) + ' at ' + a)
          }
        }
        time += weight
      }
    }
  }
})

test('precreases leave a trace only after bending', () => {
  const { sample, faces } = sheet('crane')
  function interior(t) {
    return sample(0, t).faces.flatMap((face, i) =>
      face.edges.filter((_, j) => faces[i].borders[j].length === 2),
    )
  }
  assert.ok(interior(1).some((v) => v > 0.1 && v < 0.3))
  assert.ok(interior(1).some((v) => v < 1e-8))
  assert.ok(interior(0).every((v) => v < 1e-8))
})

test('precrease marks fade on the following instruction and return on rewind', () => {
  const p = new Paper()
  p.mark(...vertical(0), [1, 0])
  p.step([0, 0])
  p.turn((v) => v)
  p.step([0, 0])
  const { faces, sample } = p.compile()
  const crease = faces[0].borders.findIndex((pair) => pair.length === 2)
  const trace = (t) => sample(1, t).faces[0].edges[crease]
  assert.ok(trace(0) > trace(0.2) && trace(0.2) > 0)
  near(trace(1), 0)
  near(trace(0), sample(0, 1).faces[0].edges[crease])
})

for (const id of ['waterLily', 'frogLily', 'whiteLily']) {
  test(id + ' opens the four original corners into evenly spaced petals', () => {
    const { uv, steps, sample } = sheet(id)
    const { vertices } = sample(steps.length - 1, 1)
    const petals = vertices.filter((_, i) => Math.max(...uv[i].map(Math.abs)) === 1)
    assert.equal(petals.length, 4)
    const [x, y, z] = petals[0]
    const radius = Math.hypot(x, z)
    assert.ok(radius > 0.25)
    const angles = petals.map(([a, b, c]) => {
      near(Math.hypot(a, c), radius)
      near(b, y)
      return Math.atan2(a, c)
    }).sort((a, b) => a - b)
    for (let i = 1; i < angles.length; i++) near(angles[i] - angles[i - 1], Math.PI / 2)
  })
}

test('the white-center lily sinks the middle above the bottom rim', () => {
  const { uv, steps, sample } = sheet('whiteLily')
  const { vertices, faces } = sample(steps.length - 1, 1)
  const center = vertices[uv.findIndex(([x, y]) => Math.hypot(x, y) < 1e-8)]
  assert.ok(center[1] > Math.min(...vertices.map((v) => v[1])) + 0.2)
  const white = faces.filter((face) => face.white === true).flatMap((face) => face.points)
  assert.ok(white.length > 0)
  assert.ok(white.every(([x, , z]) => Math.hypot(x, z) < 0.15))
})

test('the sea lion raises its muzzle and spreads the two original points into front flippers', () => {
  const { uv, steps, sample } = sheet('seaLion')
  assert.equal(steps.length, 39)
  const nose = uv.findIndex(([x]) => x === -1)
  const tips = uv.flatMap(([, y], i) => (Math.abs(y) === 1 ? [i] : []))
  assert.equal(tips.length, 2)
  const flat = sample(11, 1).vertices
  near(distance(flat[tips[0]], flat[tips[1]]), 0)
  assert.ok(flat[tips[0]][1] < -0.4)
  const final = sample(38, 1).vertices
  assert.ok(final[nose][1] > 0.15 && final[nose][0] > 0.45)
  for (const i of tips) assert.ok(Math.abs(final[i][2]) > 0.1)
})

test('the sea lion balances on four flippers in two symmetric pairs', () => {
  const points = contacts('seaLion')
  const xs = points.map(([x]) => x)
  const front = Math.max(...xs)
  const rear = Math.min(...xs)
  assert.ok(front - rear > 0.25)
  for (const x of [front, rear]) {
    const zs = points.filter(([u]) => Math.abs(u - x) < 1e-8).map(([, , z]) => z)
    assert.ok(Math.max(...zs) > 0.03)
    near(Math.min(...zs), -Math.max(...zs))
  }
})

test('the two practice reverses put the tip on opposite sides of the cover', () => {
  assert.deepEqual(movedLayers('inside', 1, 2, [0.4, -0.2]), [false, true, true, false])
  assert.deepEqual(movedLayers('outside', 1, 2, [0.2, -0.1]), [true, false, false, true])
})

test('the square-base sink conceals the tip from both sides', () => {
  assertEnclosed('openSink', 4, 6, [0.04, -0.45])
})
