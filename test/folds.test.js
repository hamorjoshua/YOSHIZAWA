import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createFold } from '../src/folds/index.js'
import { frameFold } from '../src/folds/frame.js'
import { hinge, vertices } from '../src/folds/paper.js'
import { prepare } from '../src/render.js'

const load = (id) => JSON.parse(readFileSync('guides/' + id + '.json'))
for (const id of ['crane', 'duck', 'fish', 'mouse', 'swan']) {
  const guide = load(id)
  test(guide.title + ' folds can be scrubbed in either direction', () => {
    const original = structuredClone(guide)
    for (const [i, step] of guide.steps.entries()) {
      const fold = createFold(guide, i)
      const message = id + ' step ' + (i + 1)
      assert.equal(typeof fold, 'function', message)
      const frame = frameFold(fold)
      if (i) assert.deepEqual(fold(0), guide.steps[i - 1], message)
      const pose = structuredClone(fold(0.342))
      const camera = frame(0.342)
      assert.ok([...camera.origin, ...camera.frame].every(Number.isFinite))
      assert.ok(camera.frame[2] > 0 && camera.frame[3] > 0)
      assert.ok(vertices(pose).flat().every(Number.isFinite))
      assert.notDeepEqual([pose.view, vertices(pose)], [step.view, vertices(step)], message)
      assert.deepEqual(fold(1), step, message)
      for (const t of [0, 1]) {
        const expected = prepare(fold(t))
        const actual = frame(t)
        for (const key of ['origin', 'frame']) {
          assert.ok(
            actual[key].every((v, k) => Math.abs(v - expected[key][k]) < 1e-8),
            message,
          )
        }
      }
      fold(0.78)
      assert.deepEqual(fold(0.342), pose, message)
      assert.deepEqual(frame(0.342), camera, message)
    }
    assert.deepEqual(guide, original)
  })
}
test('a square hinges at the crease and keeps its edge lengths through a half-turn', () => {
  const paper = load('crane').steps[0]
  const fold = hinge(
    paper,
    [
      [0, -1, 0],
      [0, 1, 0],
    ],
    1,
    180,
  )
  const half = fold(0.5)
  const [fixed, moving] = half.faces
  assert.deepEqual(fixed, fold(0).faces[0])
  assert.equal(moving.points.filter(([x, y, z]) => x === 0 && z === 0).length, 2)
  assert.equal(moving.points.filter(([x, y, z]) => Math.abs(x) < 1e-9 && Math.abs(z) > 0.99).length, 2)
  function lengths(pose) {
    return pose.faces.flatMap(({ points }) =>
      points.map((p, i) => Math.hypot(...p.map((v, j) => v - points[(i + 1) % points.length][j]))),
    )
  }
  const flat = lengths(fold(0))
  for (const t of [0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
    assert.ok(lengths(fold(t)).every((d, i) => Math.abs(flat[i] - d) < 1e-9))
  }
})
test('the opening diagonal actually lifts the paper and returns flat', () => {
  const fold = createFold(load('duck'), 0)
  const height = (t) => Math.max(...vertices(fold(t)).map((p) => Math.abs(p[2])))
  assert.equal(height(0), 0)
  assert.ok(height(0.18) > 1)
  assert.equal(height(1), 0)
})
test('static guides still work without trajectories', () => {
  assert.equal(createFold({ id: 'custom', steps: [{}] }, 0), null)
})
