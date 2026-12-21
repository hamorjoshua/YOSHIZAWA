// Keep the book coordinates alongside the instructions. Geometry is
// derived at runtime from the same fold program as the animations.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { diagrams } from './diagrams.js'
import { buildGuide } from '../src/folds/index.js'
for (const file of readdirSync('guides').filter((f) => f.endsWith('.json'))) {
  const path = 'guides/' + file
  const data = JSON.parse(readFileSync(path, 'utf8'))
  const positions = diagrams[data.id]
  if (positions) {
    if (positions.length !== data.steps.length) throw Error('Diagram count mismatch: ' + file)
    data.steps.forEach((s, i) => (s.diagram = positions[i]))
  }
  buildGuide(data)
  if (positions) writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
}
