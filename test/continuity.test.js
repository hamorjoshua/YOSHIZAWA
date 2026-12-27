import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { createFold, buildGuide, sheet } from '../src/folds/index.js'
import { practice } from '../src/folds/practice.js'
import { draw, prepare } from '../src/render.js'

// The two sides of a fold may be exactly coincident in space.
// Topology belongs to the original plane, where they are distinct.
function checkSheet(step) {
  const vertices = new Set()
  const edges = new Map()
  const neighbors = []
  for (const { indices, points } of step.faces) {
    const index = neighbors.push([]) - 1
    for (let i = 0; i < indices.length; i++) {
      const id = indices[i]
      assert.equal(points[i], step.vertices[id], 'copies of a shared point diverged')
      const ends = [id, indices[(i + 1) % indices.length]].sort()
      vertices.add(id)
      const key = ends.join('|')
      if (!edges.has(key)) edges.set(key, { ends, faces: [] })
      edges.get(key).faces.push(index)
    }
  }
  const rim = new Map()
  for (const { ends, faces } of edges.values()) {
    assert.ok(faces.length <= 2, 'more than two panels on a crease')
    if (faces.length === 1) {
      for (const id of ends) rim.set(id, (rim.get(id) ?? 0) + 1)
    } else {
      const [a, b] = faces
      neighbors[a].push(b)
      neighbors[b].push(a)
    }
  }
  const reached = new Set([0])
  for (const i of reached) for (const other of neighbors[i]) reached.add(other)
  assert.equal(reached.size, neighbors.length, 'detached panel')
  assert.ok(rim.size > 0 && [...rim.values()].every((d) => d === 2), 'split or missing boundary')
  // The Euler characteristic of one uncut sheet is 1, even when folded.
  assert.equal(vertices.size - edges.size + neighbors.length, 1, 'hole in sheet')
}

function checkSilhouette(step, view) {
  const width = 160,
    height = 120
  let pixels
  const ctx = {
    createImageData: () => ({ data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: (image) => (pixels = image.data),
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
  }
  draw({ getContext: () => ctx }, step, '#d54830', prepare(step, view), { width, height, ratio: 1 })
  const start = pixels.findIndex((v, i) => i % 4 === 3 && v)
  assert.notEqual(start, -1, 'sheet vanished')
  // Flood only occupied pixels, including diagonal neighbors for thin edges.
  const pending = [(start - 3) / 4]
  pixels[start] = 0
  while (pending.length) {
    const at = pending.pop()
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const alpha = (at + dy * width + dx) * 4 + 3
        if (pixels[alpha]) {
          pixels[alpha] = 0
          pending.push((alpha - 3) / 4)
        }
      }
  }
  assert.ok(!pixels.some((v, i) => i % 4 === 3 && v), 'disconnected pixels at ' + view)
}

for (const name of readdirSync('guides').filter((f) => f.endsWith('.json'))) {
  const guide = buildGuide(JSON.parse(readFileSync('guides/' + name)))
  test(guide.title + ' is a continuous sheet in every step', () => {
    for (const [index, step] of guide.steps.entries()) {
      try {
        if (sheet(guide.id)) checkSheet(step)
        for (const view of [
          step.view,
          [0, 0],
          [90, 0],
          [180, 0],
          [-90, 0],
          [0, 90],
          [0, -90],
          [33, 78],
          [-38, -56],
        ])
          checkSilhouette(step, view)
      } catch (error) {
        error.message = 'Step ' + (index + 1) + ' (' + step.title + '): ' + error.message
        throw error
      }
    }
  })
  test(guide.title + ' stays connected while folding', () => {
    for (const [index, step] of guide.steps.entries()) {
      const fold = createFold(guide, index)
      if (!fold) continue
      for (const t of [0.03, 0.18, 0.37, 0.5, 0.68, 0.86, 0.97]) {
        try {
          const pose = fold(t)
          checkSheet(pose)
          for (const view of [pose.view, [40, -37], [147, 53]]) checkSilhouette(pose, view)
        } catch (error) {
          error.message = 'Step ' + (index + 1) + ' (' + step.title + ') at ' + t + ': ' + error.message
          throw error
        }
      }
    }
  })
}

for (const [id, model] of Object.entries(practice)) {
  test(id + ' practice keeps a single sheet throughout', () => {
    for (const i of model.steps.keys()) {
      for (const t of [0, 0.18, 0.5, 0.72, 1]) {
        const pose = model.sample(i, t)
        checkSheet(pose)
        checkSilhouette(pose, pose.view)
      }
    }
  })
}
