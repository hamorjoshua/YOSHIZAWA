// Positions in the original sheet are permanent. Two points that meet
// after a fold may be different corners, even at precisely the same XYZ.
export const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  O = [0, 0, 0]
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
export const sub = (a, b) => a.map((x, i) => x - b[i])
export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0)
export const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
export const unit = (v) => {
  const d = Math.hypot(...v)
  return v.map((x) => x / d)
}
export const rad = Math.PI / 180
export const flat = ([x, y, z = 0]) => [x, y, z]
const eps = 1e-8
const still = (p) => p
const smooth = (t) => t * t * (3 - 2 * t)
const all = () => true
export const middle = (points) => points.reduce((a, b, i) => mix(a, b, 1 / (i + 1)))
export const side = ([x, y], [u, v], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x)
export function rotation(a, b, degrees) {
  const origin = flat(a),
    axis = unit(sub(flat(b), origin))
  return (p, t = 1) => {
    const d = degrees * t * rad,
      c = Math.cos(d),
      s = Math.sin(d)
    const v = sub(p, origin),
      w = cross(axis, v),
      k = dot(axis, v) * (1 - c)
    return origin.map((x, i) => x + c * v[i] + s * w[i] + k * axis[i])
  }
}
export const around = (a, b, point, angle) => rotation(a, b, Math.sign(side(a, b, point)) * angle)
export const spin = (degrees) => rotation(O, Z, degrees)
export const vertical = (x) => [
  [x, 0],
  [x, 1],
]
export const horizontal = (y) => [
  [0, y],
  [1, y],
]

function split(panel, a, b) {
  const { points, uv } = panel
  const offset = points.map((p) => side(a, b, p))
  if (!offset.some((v) => v > eps) || !offset.some((v) => v < -eps)) return [panel]
  return [-1, 1].map((sign) => {
    const next = { ...panel, points: [], uv: [] }
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      if (sign * offset[i] >= -eps) {
        next.points.push(points[i])
        next.uv.push(uv[i])
      }
      if (Math.min(offset[i], offset[j]) < -eps && Math.max(offset[i], offset[j]) > eps) {
        const t = offset[i] / (offset[i] - offset[j])
        next.points.push(mix(points[i], points[j], t))
        next.uv.push(mix(uv[i], uv[j], t))
      }
    }
    return next
  })
}

const winding = (points) =>
  Math.sign(points.reduce((s, p, i) => s + side(O, p, points[(i + 1) % points.length]), 0))
const key = (p) =>
  p
    .slice(0, 2)
    .map((x) => Math.round(x / eps))
    .join(',')
const edgeKey = (i, j) => (i < j ? i + '-' + j : j + '-' + i)

// Refine the adjoining edge too when a crease terminates against it.
// The resulting index buffer is shared by every step, including frame 0.
function topology(panels) {
  const ids = new Map(),
    uv = []
  for (const panel of panels)
    for (const p of panel.uv) {
      if (!ids.has(key(p))) {
        ids.set(key(p), uv.length)
        uv.push(p)
      }
    }
  const edges = new Map()
  const faces = panels.map(({ uv: loop }, face) => {
    const indices = []
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        b = loop[(i + 1) % loop.length],
        d = sub(b, a)
      const extra = []
      for (const [j, p] of uv.entries()) {
        if (Math.abs(side(a, b, p)) > eps * Math.hypot(...d)) continue
        const u = dot(sub(p, a), d) / dot(d, d)
        if (u > eps && u < 1 - eps) extra.push([u, j])
      }
      indices.push(ids.get(key(a)), ...extra.sort(([u], [v]) => u - v).map((x) => x[1]))
    }
    const borders = indices.map((a, i) => {
      const k = edgeKey(a, indices[(i + 1) % indices.length])
      if (!edges.has(k)) edges.set(k, [])
      edges.get(k).push(face)
      return edges.get(k)
    })
    return { indices, borders }
  })
  return { uv, faces }
}

// Compile once. Subdivisions inherit all earlier transforms, so even a
// vertex introduced for a late fold can be traced to the original sheet.
export class Paper {
  constructor(
    twoTone = false,
    outline = [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ],
  ) {
    const uv = outline.map(flat)
    this.panels = [{ uv, points: uv, history: [] }]
    this.twoTone = twoTone
    this.colorSideUp = false
    this.actions = []
    this.steps = []
  }
  divide(a, b, filter = all) {
    this.panels = this.panels.flatMap((p) => (filter(p) ? split(p, a, b) : [p]))
  }
  // A material label follows a layer, even after it turns over.
  tag(name, select) {
    for (const p of this.panels) if (select(middle(p.points), p)) p[name] = true
  }
  rank(p, i) {
    // A lifted stack carries its relative order with it as it turns
    // edge-on. Only assign a fresh stack number upon laying it flat.
    if (p.points.some((v) => Math.abs(v[2]) > eps)) return p.history.at(-1).rank
    return (i + 1) * winding(p.points)
  }
  move(transform, weight = 1, order, timing = smooth) {
    const motions = this.panels.map((p) => transform(p, middle(p.points)) ?? still)
    this.panels.forEach((p, i) => {
      const fn = motions[i]
      p.history = [...p.history, { fn, rank: this.rank(p, i) }]
      p.points = p.points.map((v) => fn(v, 1))
    })
    if (order) this.panels = order(this.panels)
    this.actions.push({ weight, step: this.steps.length, timing })
  }
  // Some diagrams stop partway through a single rigid motion. For
  // each panel starting in the XY plane, keep its local X and Y axes
  // at the stop so the next step can resume in material coordinates.
  moveThrough(transform, order, { view, at = 0.5, roll = 0 }) {
    const resume = new Map()
    this.move((panel, center) => {
      const fn = transform(panel, center)
      if (!fn) return
      const origin = fn(O, at)
      const u = sub(fn(X, at), origin),
        v = sub(fn(Y, at), origin)
      resume.set(panel, (point, t) => {
        const offset = sub(point, origin)
        return fn([dot(offset, u), dot(offset, v), 0], at + (1 - at) * t)
      })
      return (point, t) => fn(point, at * t)
    })
    this.step(view, [], roll)
    this.move((panel) => resume.get(panel), 1, order)
  }
  // Fold toward (+) or away from (-) the printed face. Only the
  // requested material may travel, and the hinge itself is stationary.
  fold(a, b, inside, angle = 180, filter = all, weight = 1, tag) {
    this.divide(a, b, filter)
    const moving = this.panels.filter(
      (p) => filter(p) && side(a, b, inside) * side(a, b, middle(p.points)) > 0,
    )
    if (!moving.length) throw Error('Empty flap in step ' + (this.steps.length + 1))
    if (tag) for (const p of moving) p[tag] = true
    const turn = around(a, b, inside, angle)
    this.move(
      (p) => (moving.includes(p) ? turn : null),
      weight,
      Math.abs(angle) <= 90
        ? null
        : (panels) => {
            const rest = panels.filter((p) => !moving.includes(p))
            return angle > 0 ? [...rest, ...moving.reverse()] : [...moving.reverse(), ...rest]
          },
    )
  }
  mark(a, b, inside, angle = 170, filter = all, weight = 1.45) {
    this.divide(a, b, filter)
    const turn = around(a, b, inside, angle)
    this.move(
      (p, c) =>
        filter(p) && side(a, b, inside) * side(a, b, c) > 0
          ? (v, t) => turn(v, Math.sin(Math.PI * t) ** 2)
          : null,
      weight,
      // The sine curve already eases both halves of the precrease.
      // Easing its clock again made the tip rush through each swing.
      undefined,
      (t) => t,
    )
  }
  turn(fn, weight = 0.55, flip = false) {
    this.move(() => fn, weight, flip ? (ps) => ps.reverse() : null)
    this.actions.at(-1).turn = true
  }
  // Keep a folded section lifted while operating in its local plane.
  // Conjugate each intervening hinge by the lift, then close the section.
  hold(line, select, angle) {
    this.raised = { start: this.actions.length, line, select, angle }
    this.move(() => null)
  }
  release() {
    const { start, line, select, angle } = this.raised
    this.move(() => null)
    const open = rotation(...line, angle),
      close = rotation(...line, -angle)
    for (const q of this.panels.filter(select)) {
      q.history[start].fn = open
      q.history.at(-1).fn = close
      for (let i = start + 1; i < q.history.length - 1; i++) {
        const action = q.history[i]
        const fn = action.fn
        q.history[i] = { ...action, fn: (v, t) => open(fn(close(v), t)) }
      }
    }
    this.raised = null
  }
  step(view, creases = [], roll = 0) {
    const duration = this.actions.slice(this.steps.at(-1)?.end ?? 0).reduce((s, a) => s + a.weight, 0)
    this.steps.push({
      end: this.actions.length,
      view,
      roll,
      duration,
      creases: creases.map((line) => line.map(flat)),
    })
  }
  compile() {
    const { uv, faces } = topology(this.panels)
    const owners = []
    for (const [i, f] of faces.entries()) for (const id of f.indices) owners[id] ??= i
    const panels = this.panels
    let points = uv
    const keys = this.actions.map((action, j) => {
      const paths = panels.map((p) => p.history[j])
      const start = points
      const motions = owners.map((i) => paths[i].fn)
      points = start.map((p, i) => motions[i](p, 1))
      return { ...action, paths, start, motions }
    })
    keys.push({ start: points, paths: panels.map((p, i) => ({ rank: this.rank(p, i) })) })
    // A precrease stays visible for its instruction, then fades away.
    // Derive this from the playhead so reverse scrubbing is identical.
    const normal = (points) => {
      const c = middle(points)
      return unit(cross(sub(points[0], c), sub(points[1], c)))
    }
    const bend = ([a, b], normals) => {
      const cosine = dot(normals[a], normals[b])
      // Keep an edge visible where a folded layer rests flush on
      // another of the same color. Flat, unbent seams stay invisible.
      return Math.min(1, Math.max(0, 1 - cosine) * 3, 0.72 + 1.4 * (1 + cosine))
    }
    const firstBend = new Map()
    for (const [j, { start, motions }] of keys.slice(0, -1).entries()) {
      const halfway = start.map((v, i) => motions[i](v, 0.5))
      const normals = faces.map((f) => normal(f.indices.map((id) => halfway[id])))
      for (const { borders } of faces)
        for (const pair of borders) {
          if (pair.length === 2 && !firstBend.has(pair) && bend(pair, normals) > 0.01)
            firstBend.set(pair, { start: j + 0.5, end: this.steps[keys[j].step].end })
        }
    }
    const evaluate = (j, t, view, roll, creases = []) => {
      const { start, motions } = keys[j]
      // Resolve coincident layers using the nearer stack order. This
      // prevents a final flash of the underside on contact.
      const { paths } = keys[t > 0.5 ? j + 1 : j]
      const posed = t === 0 ? start : start.map((p, i) => motions[i](p, t))
      const turn = spin(roll)
      const vertices = roll ? posed.map((p) => turn(p)) : posed
      if (roll) creases = creases.map((line) => line.map((p) => turn(p)))
      const geometry = faces.map(({ indices }, i) => ({
        indices,
        points: indices.map((id) => vertices[id]),
        rank: paths[i].rank,
        reverseColor: typeof this.twoTone === 'string' ? this.twoTone : null,
        white: panels[i].undyed || (this.twoTone && (this.colorSideUp ? 'front' : 'back')),
      }))
      const normals = geometry.map((f) => normal(f.points))
      for (const [i, { borders }] of faces.entries()) {
        geometry[i].edges = borders.map((pair) => {
          if (pair.length === 1) return 0.64
          const mark = firstBend.get(pair)
          const age = mark && j + t >= mark.start ? Math.max(0, j + t - mark.end) : 1
          const impression = 0.18 * Math.max(0, 1 - 3 * age)
          return Math.max(impression, bend(pair, normals))
        })
      }
      return { vertices, faces: geometry, view, creases }
    }
    const sample = (i, t) => {
      const step = this.steps[i],
        prev = this.steps[i - 1]
      const start = prev?.end ?? 0
      if (t <= 0) return evaluate(start, 0, prev?.view ?? step.view, prev?.roll ?? step.roll, prev?.creases)
      if (t >= 1) return evaluate(step.end, 0, step.view, step.roll, step.creases)
      const view = mix(prev?.view ?? step.view, step.view, smooth(t))
      // When the instruction ends with turning the sheet over, keep
      // earlier detail work steady until that turn actually begins.
      const last = keys[step.end - 1]
      const turnTime = last?.turn ? Math.max(0, 1 - ((1 - t) * step.duration) / last.weight) : t
      const roll = step.roll + ((prev?.roll ?? step.roll) - step.roll) * (1 - smooth(turnTime))
      if (start === step.end) return evaluate(start, 0, view, roll)
      let time = step.duration * t,
        j = start
      while (j < step.end - 1 && time >= keys[j].weight) time -= keys[j++].weight
      const { timing, weight } = keys[j]
      return evaluate(j, timing(Math.min(1, time / weight)), view, roll)
    }
    return { uv, faces, keys, sample, steps: this.steps }
  }
}
