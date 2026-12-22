import { crane } from './crane.js'
import { duck, mouse } from './bases.js'
import { fish } from './fish.js'
import { swan } from './swan.js'
import { seaLion } from './seaLion.js'
import { cap } from './cap.js'
import { shark } from './shark.js'
import { kangaroo } from './kangaroo.js'
import { rocket } from './rocket.js'
import { seatedLady } from './seatedLady.js'
import { nun } from './nun.js'
import { vulture } from './vulture.js'
import { songbird } from './songbird.js'
import { kingTut } from './kingTut.js'
import { gerbil } from './gerbil.js'
import { dragonfly } from './dragonfly.js'
import { baldEagle } from './baldEagle.js'
import { penguin } from './penguin.js'

import { waterLily, frogLily, whiteLily } from './lilies.js'

const recipes = {
  waterLily,
  frogLily,
  whiteLily,
  crane,
  penguin,
  duck,
  mouse,
  fish,
  swan,
  seaLion,
  cap,
  shark,
  kangaroo,
  rocket,
  seatedLady,
  nun,
  vulture,
  songbird,
  kingTut,
  gerbil,
  dragonfly,
  baldEagle,
}
const cache = new Map()
export function sheet(id) {
  if (!Object.hasOwn(recipes, id)) return null
  if (!cache.has(id)) cache.set(id, recipes[id]().compile())
  return cache.get(id)
}
export function createFold({ id }, index) {
  const model = sheet(id)
  return model ? (t) => model.sample(index, t) : null
}
export function buildGuide(data) {
  const model = sheet(data.id)
  if (!model) return data
  if (data.steps.length !== model.steps.length) throw Error('Instruction count mismatch: ' + data.id)
  return {
    ...data,
    steps: data.steps.map((step, i) => ({
      ...step,
      duration: model.steps[i].duration,
      ...model.sample(i, 1),
    })),
  }
}
