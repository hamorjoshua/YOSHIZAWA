import test from 'node:test'
import assert from 'node:assert/strict'
import { families } from '../src/folds/families.js'
import { frameFold } from '../src/folds/frame.js'
import { sheet } from '../src/folds/index.js'

const examples = (name) => families.find((f) => f.id === 'fold-' + name).steps

test('practice progress is independent of full models and other fold families', () => {
  const ids = new Set()
  for (const family of families) {
    assert.ok(family.title && family.purpose)
    assert.ok(!ids.has(family.id))
    ids.add(family.id)
    assert.equal(sheet(family.id), null)
    assert.ok(family.steps.length >= 2)
    assert.equal(new Set(family.steps.map((s) => s.title)).size, family.steps.length)
  }
})

for (const family of families) {
  test(
    family.title + ' examples scrub from a prepared sheet through a distinct checkpoint to a finish',
    () => {
      for (const { title, description, sample, pause, cue, poster } of family.steps) {
        assert.ok(title && description && cue)
        assert.ok(pause > 0 && pause < 1)
        const start = sample(0)
        const stop = sample(pause)
        const end = sample(1)
        assert.notDeepEqual(stop.vertices, start.vertices)
        assert.notDeepEqual(stop.vertices, end.vertices)
        assert.deepEqual(sample(pause), stop)
        assert.equal(poster.vertices.length, start.vertices.length)
        const frame = frameFold(sample)
        for (const t of [0, 0.2, pause, 0.8, 1]) {
          const pose = sample(t)
          assert.ok(pose.vertices.flat().every(Number.isFinite), title)
          assert.ok(frame(t).frame.every(Number.isFinite), title)
          assert.deepEqual(
            pose.faces.map((f) => f.indices),
            start.faces.map((f) => f.indices),
          )
        }
      }
    },
  )
}

test('examples stop before the turnover or unrelated work on the next layers', () => {
  const pair = examples('rabbit')[2]
  assert.deepEqual(pair.sample(0).vertices, sheet('kangaroo').sample(3, 1).vertices)
  assert.deepEqual(pair.sample(1).vertices, sheet('kangaroo').sample(5, 0.5).vertices)
  const hood = examples('crimp')[1]
  assert.deepEqual(hood.sample(1).vertices, sheet('nun').sample(13, 1.6 / 7.6).vertices)
})

test('an unsink retraces the entire sink, including the order of covered layers', () => {
  for (const [i, sink] of examples('sink').entries()) {
    const unsink = examples('unsink')[i]
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const pose = sink.sample(t)
      const back = unsink.sample(1 - t)
      assert.deepEqual(back.vertices, pose.vertices)
      assert.deepEqual(
        back.faces.map((f) => f.rank),
        pose.faces.map((f) => f.rank),
      )
    }
  }
})
