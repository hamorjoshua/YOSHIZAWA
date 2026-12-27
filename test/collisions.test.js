import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { sheet } from '../src/folds/index.js'
import { practice } from '../src/folds/practice.js'
import { Paper, vertical, cross, unit, dot, sub, mix, middle } from '../src/folds/paper.js'

const eps = 1e-8
function plane(loop) {
  const center = middle(loop)
  const normal = unit(cross(sub(loop[0], center), sub(loop[1], center)))
  const distance = (p) => dot(sub(p, center), normal)
  const inward = (i) => unit(cross(normal, sub(loop[(i + 1) % loop.length], loop[i])))
  return { loop, center, normal, distance, inward }
}

// A watertight mesh can still fold through itself. Intersect the edges
// with each convex panel's plane, allowing flush layers and shared rims.
function piercingEdge(points, faces, edges) {
  for (const [index, { indices }] of faces.entries()) {
    const panel = plane(indices.map((v) => points[v]))
    const depth = points.map(panel.distance)
    if (!depth.some((d) => d > eps) || !depth.some((d) => d < -eps)) continue
    const inward = indices.map((_, i) => panel.inward(i))
    for (const [a, b] of edges) {
      if (Math.min(depth[a], depth[b]) >= -eps || Math.max(depth[a], depth[b]) <= eps) continue
      const hit = mix(points[a], points[b], depth[a] / (depth[a] - depth[b]))
      if (panel.loop.every((v, i) => dot(inward[i], sub(hit, v)) > eps))
        return { edge: [a, b], through: index }
    }
  }
}

// For two stacked panels, clip A against B in the plane of contact.
// Carry each point's signed separation just before/after contact as a
// fourth coordinate. This lets us test the whole overlap, even where
// neither panel's original vertices lie inside the other.
function overlap(a, b, separation) {
  let polygon = a.loop.map((v, i) => [...v, separation[i]])
  for (const [i, origin] of b.loop.entries()) {
    const inward = b.inward(i)
    const distances = polygon.map((v) => dot(inward, sub(v.slice(0, 3), origin)))
    if (!distances.some((d) => d > eps)) return []
    if (!distances.some((d) => d < -eps)) continue
    const next = []
    for (let j = 0; j < polygon.length; j++) {
      const k = (j + 1) % polygon.length
      const from = distances[j],
        to = distances[k]
      if (from >= -eps) next.push(polygon[j])
      if (Math.min(from, to) < -eps && Math.max(from, to) > eps)
        next.push(mix(polygon[j], polygon[k], from / (from - to)))
    }
    polygon = next
  }
  return polygon
}

// A buried flap can jump through its cover before the first visible
// frame. Check the departure and landing sides against the layer order
// actually used by the renderer, independently of camera or frame rate.
function invertedLayer({ faces, keys }, j, end) {
  const { start, motions } = keys[j]
  const contact = keys[j + end]
  const probe = start.map((v, i) => motions[i](v, end ? 0.999 : 0.001))
  const panels = faces.map(({ indices }, i) => ({
    ...plane(indices.map((k) => contact.start[k])),
    probe: plane(indices.map((k) => probe[k])),
    rank: contact.paths[i].rank,
  }))
  for (const [i, a] of panels.entries()) {
    for (let k = i + 1; k < panels.length; k++) {
      const b = panels[k]
      const alignment = dot(a.normal, b.normal)
      if (Math.abs(alignment) < 1 - eps || Math.abs(b.distance(a.center)) > eps) continue
      const order = Math.sign(Math.sign(alignment) * a.rank - b.rank)
      const separation = a.probe.loop.map((p) => b.probe.distance(p) * order)
      if (!separation.some((d) => d < -eps)) continue
      const region = overlap(a, b, separation)
      if (region.some((p) => p[3] < -eps)) return { panels: [i, k], phase: end ? 'landing' : 'departure' }
    }
  }
}

const models = readdirSync('guides')
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5))
for (const id of [...Object.keys(practice), ...models]) {
  const model = practice[id] ?? sheet(id)
  if (!model) continue
  test(id + ' has no panel crossings or inverted contacts', () => {
    const { faces, keys } = model
    const edges = faces.flatMap(({ indices, borders }) =>
      indices
        .map((v, i) => [v, indices[(i + 1) % indices.length]])
        .filter(([a, b], i) => a < b || borders[i].length === 1),
    )
    for (const [j, { step, start, motions }] of keys.slice(0, -1).entries()) {
      const label = id + ' step ' + (step + 1) + ', motion ' + (j + 1)
      for (const end of [0, 1]) assert.equal(invertedLayer(model, j, end), undefined, label)
      for (let n = 1; n <= 32; n++) {
        const points = start.map((v, i) => motions[i](v, n / 32))
        assert.equal(piercingEdge(points, faces, edges), undefined, label + ' at ' + n + '/32')
      }
    }
  })
}

test('collision check distinguishes a puncture from touching the surface', () => {
  const square = [
    [-1, -1, 0],
    [1, -1, 0],
    [1, 1, 0],
    [-1, 1, 0],
  ]
  const probe = (z) => piercingEdge([...square, [0, 0, -1], [0, 0, z]], [{ indices: [0, 1, 2, 3] }], [[4, 5]])
  assert.equal(probe(0), undefined)
  assert.deepEqual(probe(1), { edge: [4, 5], through: 0 })
})

test('a flap can lift away from a stack but cannot pass through its cover', () => {
  function lift(angle) {
    const p = new Paper()
    p.fold(...vertical(0), [1, 0], 180, undefined, 1, 'top')
    p.fold(...vertical(0), [-1, 0], angle, (q) => q.top)
    p.step([0, 0])
    return invertedLayer(p.compile(), 1, 0)
  }
  assert.equal(lift(40), undefined)
  assert.equal(lift(-40).phase, 'departure')
})
