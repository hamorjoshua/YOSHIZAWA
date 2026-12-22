import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { diagrams } from '../scripts/diagrams.js'
import { buildGuide } from '../src/folds/index.js'
import { prepare, orbit, draw } from '../src/render.js'
import { gestures, scaleAt } from '../src/gestures.js'

const read = (name) => buildGuide(JSON.parse(readFileSync('guides/' + name, 'utf8')))
for (const file of readdirSync('guides').filter((name) => name.endsWith('.json'))) {
  test(file + ' has complete, renderable steps', () => {
    const guide = read(file)
    assert.equal(file, guide.id + '.json')
    assert.match(guide.color, /^#[0-9a-f]{6}$/i)
    assert.ok(guide.steps.length)
    if (guide.source) assert.deepEqual(guide.steps.map((step) => step.diagram), diagrams[guide.id])
    for (const step of guide.steps) {
      assert.ok(step.title && step.description)
      if ('animation' in step) {
        assert.ok((guide.source || guide.credit?.trim()) && step.animation.trim())
        assert.notEqual(step.animation.trim(), step.description.trim())
      }
      if ('animationTitle' in step) {
        assert.ok(step.animation && step.animationTitle.trim())
        assert.notEqual(step.animationTitle.trim(), step.title.trim())
      }
      if (guide.source) {
        const [x, y, w] = step.diagram
        assert.ok(x > 0 && x < 762 && y > 0 && y < 1050 && w > 0)
        const page = step.page ?? guide.source.page
        assert.ok(page > 0 && page <= 161)
      }
      for (const { points, light } of step.faces) {
        assert.ok(points.length >= 3)
        assert.ok(!light || light.length === points.length)
        for (const point of points) assert.ok(point.length === 3 && point.every(Number.isFinite))
      }
      // Inspect the default pose and the opposite side using the real depth buffer.
      const camera = prepare(step)
      for (let i = 0; i < 2; i++) {
        let pixels
        const context = {
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (image) => (pixels = image.data),
          beginPath() {},
          lineTo() {},
          moveTo() {},
          stroke() {},
        }
        draw({ getContext: () => context }, step, guide.color, camera, { width: 160, height: 120, ratio: 1 })
        assert.ok(pixels.filter((v, k) => k % 4 === 3 && v === 255).length > 150, step.title)
        camera.matrix = orbit(camera.matrix, 180, 0)
      }
    }
  })
}
test('orbit composes small turns without scaling', () => {
  let m = prepare(read('crane.json').steps[10]).matrix
  const initial = m
  for (let i = 0; i < 360; i++) m = orbit(m, 1, 0)
  m.flat().forEach((v, i) => assert.ok(Math.abs(v - initial.flat()[i]) < 1e-10))
})
test('zoom holds the pinch center fixed, even at its limits', () => {
  const state = { pan: [12, 9], zoom: 1 }
  for (const factor of [1.7, 0.6, 100, 0.00001]) {
    scaleAt(state, factor, 53, -6)
    assert.ok(state.zoom <= 8 && state.zoom >= 0.35)
    assert.ok(Math.abs((53 - state.pan[0]) / state.zoom - 41) < 1e-9)
    assert.ok(Math.abs((-6 - state.pan[1]) / state.zoom + 15) < 1e-9)
  }
})

test('pinch release and cancelled touches do not reset or rotate the viewer', () => {
  const surface = {
    setPointerCapture() {},
    addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
  }
  const orbits = []
  let resets = 0,
    zoom = 1,
    timeStamp = 0
  gestures(surface, {
    move: (x, y, pan) => {
      if (!pan) orbits.push([x, y])
    },
    zoom: (factor) => {
      zoom *= factor
    },
    reset: () => resets++,
  })
  function touch(type, pointerId, clientX) {
    timeStamp += 15
    surface['onpointer' + type]({ button: 0, pointerId, clientX, clientY: 120, timeStamp })
  }
  const tap = (x) => {
    touch('down', 1, x)
    touch('up', 1, x)
  }
  tap(100)
  touch('down', 1, 100)
  touch('down', 2, 200)
  touch('move', 2, 250)
  touch('up', 2, 250)
  touch('move', 1, 103)
  touch('up', 1, 103)
  tap(100)
  tap(200)
  touch('down', 1, 200)
  touch('cancel', 1, 200)
  tap(200)
  assert.equal(resets, 0)
  assert.equal(zoom, 1.5)
  assert.deepEqual(orbits, [])
  tap(202)
  assert.equal(resets, 1)
  touch('down', 1, 200)
  touch('move', 1, 230)
  assert.deepEqual(orbits, [[30, 0]])
})
