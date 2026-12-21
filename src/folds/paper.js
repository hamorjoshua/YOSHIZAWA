// Motions are functions of fold progress only. No integration or screen-space
// interpolation: the same pose can be inspected from either side at any time.
export const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  O = [0, 0, 0]
const radians = Math.PI / 180
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
export const sub = (a, b) => a.map((x, i) => x - b[i])
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
const unit = (a) => {
  const length = Math.hypot(...a)
  return a.map((x) => x / length)
}
export const phase = (t, lo = 0, hi = 1) => Math.min(1, Math.max(0, (t - lo) / (hi - lo)))
export const sequence =
  (...parts) =>
  (t) => {
    const i = Math.min(parts.length - 1, Math.floor(t * parts.length))
    return parts[i](t * parts.length - i)
  }
export const reverse = (sample) => (t) => sample(1 - t)

// Rodrigues rotation around the line through origin, parallel to axis.
export function rotate(point, origin, axis, angle) {
  const u = unit(axis),
    v = sub(point, origin),
    w = cross(u, v)
  const c = Math.cos(angle * radians),
    s = Math.sin(angle * radians),
    d = dot(u, v)
  return origin.map((x, i) => x + c * v[i] + s * w[i] + (1 - c) * d * u[i])
}
export const transform = (step, fn) => ({
  ...step,
  faces: step.faces.map((f) => ({ ...f, points: f.points.map(fn) })),
  creases: step.creases?.map((line) => line.map(fn)) ?? [],
})
export const spin = (step, degrees) => transform(step, (p) => rotate(p, O, Z, degrees))

// Give common corners one trajectory even where the artist used different
// shading on the two panels. IDs are in first-appearance order in the guide.
export function mesh(step) {
  const ids = new Map(),
    vertices = []
  const faces = step.faces.map((face) => ({
    ...face,
    points: face.points.map((p) => {
      const key = p.join()
      if (!ids.has(key)) {
        ids.set(key, vertices.length)
        vertices.push(p)
      }
      return ids.get(key)
    }),
  }))
  return { vertices, faces }
}
export const vertices = (step) => mesh(step).vertices

// Some steps introduce a crease and thus extra vertices. Lay the newly
// subdivided panels down on their old positions before starting the turn.
// Each entry is an old corner ID or an explicit 3D point on the old paper.
export function motion(from, to, layout = {}) {
  const old = vertices(from)
  const { vertices: end, faces } = mesh(to)
  const start = end.map((p, i) => {
    const ref = layout[i]
    if (Array.isArray(ref)) return ref
    if (typeof ref === 'number') return old[ref]
    return p
  })
  const paths = end.map((p, i) => (t) => mix(start[i], p, t))
  function arc(ids, origin, axis, angle, lo = 0, hi = 1, finalOrigin = origin) {
    for (const i of ids) {
      // Interpolate the small residual in the unturned local frame. For
      // equal panels this is exactly rigid, including at a 180° fold.
      const a = start[i],
        b = rotate(end[i], finalOrigin, axis, -angle)
      paths[i] = (time) => {
        const t = phase(time, lo, hi)
        return rotate(mix(a, b, t), mix(origin, finalOrigin, t), axis, t * angle)
      }
    }
    return sample
  }
  function sample(t) {
    const points = paths.map((fn) => fn(t))
    return { faces: faces.map((f) => ({ ...f, points: f.points.map((i) => points[i]) })), creases: [] }
  }
  return Object.assign(sample, { arc, start, end, paths })
}

// Split convex panels along an actual crease, sharing intersection points
// between adjacent panels. Rotate one half, then unfold to leave a crease.
function split(face, a, normal, sign) {
  const points = [],
    light = []
  const d = face.points.map((p) => dot(sub(p, a), normal) * sign)
  for (let i = 0; i < d.length; i++) {
    const j = (i + 1) % d.length
    const p = face.points[i],
      q = face.points[j]
    const u = face.light?.[i] ?? 1,
      v = face.light?.[j] ?? 1
    if (d[i] >= -1e-8) {
      points.push(p)
      light.push(u)
    }
    if (d[i] * d[j] < 0 && Math.min(Math.abs(d[i]), Math.abs(d[j])) > 1e-8) {
      const t = d[i] / (d[i] - d[j])
      // Always interpolate from the same endpoint so adjacent panels
      // share bit-identical positions even with opposite winding.
      const startsPositive = d[i] * sign > 0
      points.push(startsPositive ? mix(p, q, t) : mix(q, p, d[j] / (d[j] - d[i])))
      light.push(u + (v - u) * t)
    }
  }
  return { ...face, points, light }
}
export function hinge(sheet, [a, b], side = 1, angle = 174) {
  const axis = unit(sub(b, a)),
    normal = cross(Z, axis)
  const fixed = [],
    moving = []
  for (const f of sheet.faces)
    for (const s of [-1, 1]) {
      const cut = split(f, a, normal, s * side)
      if (cut.points.length >= 3) (s > 0 ? moving : fixed).push(cut)
    }
  return (t) => {
    const turn = side * angle * t
    return {
      faces: [
        ...fixed,
        ...moving.map((f) => ({
          ...f,
          points: f.points.map((p) =>
            Math.abs(dot(sub(p, a), normal)) < 1e-8 ? p : rotate(p, a, axis, turn),
          ),
        })),
      ],
      creases: [],
    }
  }
}

export function crease(sheet, line, side, angle) {
  const fold = hinge(sheet, line, side, angle)
  return (t) => fold(Math.sin(Math.PI * t))
}
