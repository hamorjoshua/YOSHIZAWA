import { crane } from './crane.js'
import { duck, mouse } from './bases.js'
import { fish } from './fish.js'
import { swan } from './swan.js'
import { mix } from './paper.js'

const recipes = { crane, duck, mouse, fish, swan }

// Each numbered step owns the motion that arrives at that drawing. The
// static drawings remain canonical, including their printed crease marks.
export function createFold({ id, steps }, index) {
  if (!Object.hasOwn(recipes, id)) return null
  const sample = recipes[id](steps, index + 1)
  if (!sample) return null
  const to = steps[index],
    from = steps[index - 1]
  return (t) => {
    if (t >= 1) return to
    if (t <= 0 && from) return from
    const view = from ? mix(from.view, to.view, t) : to.view
    return { ...sample(Math.max(0, t)), view }
  }
}
