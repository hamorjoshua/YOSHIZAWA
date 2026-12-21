// Orthographic paper renderer. A depth buffer keeps overlapping flaps in order
// from either side, including in browsers with no hardware acceleration.
const rad = Math.PI / 180
export function angles(yaw, pitch) {
  const a = Math.cos(yaw * rad),
    b = Math.sin(yaw * rad)
  const c = Math.cos(pitch * rad),
    d = Math.sin(pitch * rad)
  return [
    [a, 0, b],
    [b * d, c, -a * d],
    [-b * c, d, a * c],
  ]
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const transform = (m, p) => m.map((row) => dot(row, p))
export function orbit(m, dx, dy) {
  return compose(angles(dx, dy), m)
}
export function compose(turn, m) {
  return turn.map((row) =>
    [0, 1, 2].map((i) =>
      dot(
        row,
        m.map((axis) => axis[i]),
      ),
    ),
  )
}
function bounds(points) {
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1])
  const l = Math.min(...x),
    r = Math.max(...x),
    t = Math.max(...y),
    b = Math.min(...y)
  return [(l + r) / 2, (t + b) / 2, r - l, t - b]
}
function center(points) {
  return [0, 1, 2].map((i) => {
    const values = points.map((p) => p[i])
    return (Math.min(...values) + Math.max(...values)) / 2
  })
}
const sub = (a, b) => a.map((v, i) => v - b[i])
export function prepare(step, view = step.view) {
  const points = step.vertices ?? step.faces.flatMap((f) => f.points)
  const origin = center(points)
  const matrix = angles(...view)
  const frame = bounds(points.map((p) => transform(matrix, sub(p, origin))))
  return { origin, matrix, frame, zoom: 1, pan: [0, 0] }
}
// The animated frame follows the guide's camera. A manual orbit can
// project the same tip well outside it. Retain the planned scale and
// center whenever they fit, correcting only the overflowing axes.
// Apply the user's pan and zoom afterwards so inspection stays unrestricted.
export function fitView(step, camera) {
  const { origin, matrix } = camera
  const points = step.vertices ?? step.faces.flatMap((f) => f.points)
  const box = bounds(points.map((p) => transform(matrix, sub(p, origin))))
  const frame = camera.frame.slice()
  for (let i = 0; i < 2; i++) {
    frame[i + 2] = Math.max(frame[i + 2], box[i + 2])
    const room = (frame[i + 2] - box[i + 2]) / 2
    frame[i] = Math.max(box[i] - room, Math.min(box[i] + room, frame[i]))
  }
  return { ...camera, frame }
}
const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))

// Retain one raster per live canvas to avoid allocating full-screen buffers
// on every pointer movement. Weak keys allow old guide strips to be collected.
const rasters = new WeakMap()
// Supersample within the viewer's pixel budget.
export function draw(canvas, step, color, camera = prepare(step), options = {}) {
  const { width = canvas.clientWidth, height = canvas.clientHeight, ratio = 2, margin = 0.88 } = options
  const W = Math.round(width * ratio),
    H = Math.round(height * ratio)
  if (!W || !H) return
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  const ctx = canvas.getContext('2d')
  const {
    frame: [cx, cy, w, h],
    matrix,
    pan,
    zoom,
    origin,
  } = camera
  const scale = margin * Math.min(W / w, H / h) * zoom
  function project(p) {
    const [x, y, z] = transform(matrix, sub(p, origin))
    return [(x - cx) * scale + W / 2 + pan[0] * ratio, (cy - y) * scale + H / 2 + pan[1] * ratio, z * scale]
  }
  let raster = rasters.get(canvas)
  if (raster?.image.width !== W || raster.image.height !== H) {
    raster = {
      image: ctx.createImageData(W, H),
      depth: new Float32Array(W * H),
      layer: new Int16Array(W * H),
    }
    rasters.set(canvas, raster)
  }
  const { image, depth, layer } = raster
  const data = image.data
  data.fill(0)
  depth.fill(-Infinity)
  const ink = rgb(color),
    ivory = [248, 244, 231]
  const pixels = step.vertices?.map(project)
  const surfaces = step.faces.map((face) => {
    const projected = pixels ? face.indices.map((i) => pixels[i]) : face.points.map(project)
    // A two-tone sheet has one surface; pick the visible side by winding.
    // Collinear edge vertices are normal where another crease ends.
    const area = projected.reduce((sum, [x, y], i) => {
      const [u, v] = projected[(i + 1) % projected.length]
      return sum + x * v - y * u
    }, 0)
    const front = area > 0
    const rank = face.rank ?? 0
    return { face, projected, front, edgeOn: Math.abs(area) < 1e-5, priority: front ? -rank : rank }
  })
  // Test the outermost layers first. Most hidden pixels then need no
  // shading, even on a many-layer fold magnified to fill the screen.
  surfaces.sort((a, b) => b.priority - a.priority)
  for (const { face, projected, front, edgeOn, priority } of surfaces) {
    const { points, light, white, reverseColor, edges } = face
    const isWhite = white === 'front' ? front : white === 'back' ? !front : white
    const [r, g, bl] = isWhite && !edgeOn ? (reverseColor ? rgb(reverseColor) : ivory) : ink
    // Exactly side-on, rounding can flip the winding from frame to
    // frame. Give the silhouette a consistent one-CSS-pixel ink line.
    const thickness = edgeOn ? Math.max(1, Math.round(ratio)) : 1
    // Cover subpixel paper edges even when just one panel is edge-on.
    // Leave depth untouched so every solid face takes priority over this line.
    for (let j = 0; j < projected.length; j++) {
      if (edges && edges[j] < 0.001) continue
      const [x, y] = projected[j],
        [x1, y1] = projected[(j + 1) % projected.length]
      const dx = x1 - x,
        dy = y1 - y
      const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))))
      for (let i = 0; i <= count; i++) {
        const px = Math.round(x + (dx * i) / count),
          py = Math.round(y + (dy * i) / count)
        for (let k = 0; k < thickness; k++) {
          const x = px + (Math.abs(dx) < Math.abs(dy) ? k : 0)
          const y = py + (Math.abs(dx) < Math.abs(dy) ? 0 : k)
          if (x < 0 || x >= W || y < 0 || y >= H) continue
          const index = (y * W + x) * 4
          if (data[index + 3]) continue
          data[index] = r * 0.8
          data[index + 1] = g * 0.8
          data[index + 2] = bl * 0.8
          data[index + 3] = 255
        }
      }
    }
    for (let i = 1; i < points.length - 1; i++) {
      const [a, b, c] = [projected[0], projected[i], projected[i + 1]]
      const [ux, uy, uz] = sub(b, a),
        [vx, vy, vz] = sub(c, a)
      const det = ux * vy - uy * vx
      if (Math.abs(det) < 0.01) continue
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz
      const sun = ((-0.38 * nx - 0.65 * ny + 0.69 * det) * Math.sign(det)) / Math.hypot(nx, ny, det)
      const intensity = 0.85 + sun * 0.21
      const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])))
      const right = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])))
      const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])))
      const bottom = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])))
      const l0 = light?.[0] ?? 1,
        l1 = light?.[i] ?? 1,
        l2 = light?.[i + 1] ?? 1
      const edge1 = Math.abs(det) / Math.hypot(vx, vy),
        edge2 = Math.abs(det) / Math.hypot(ux, uy)
      const edge3 = Math.abs(det) / Math.hypot(vx - ux, vy - uy)
      const crease1 = i === points.length - 2 ? (edges?.at(-1) ?? 1) : 0
      const crease2 = i === 1 ? (edges?.[0] ?? 1) : 0
      const crease3 = edges?.[i] ?? 1
      // Intersect each scan line with the three half-planes once.
      // Narrow folds often occupy a small fraction of their bounds.
      const du = vy / det,
        dv = -uy / det,
        ds = -du - dv
      for (let y = top; y <= bottom; y++) {
        const u0 = ((left - a[0]) * vy - (y - a[1]) * vx) / det
        const v0 = (ux * (y - a[1]) - uy * (left - a[0])) / det
        const s0 = 1 - u0 - v0
        let lo = 0,
          hi = right - left
        if (du > 0) lo = Math.max(lo, (-0.00002 - u0) / du)
        if (dv > 0) lo = Math.max(lo, (-0.00002 - v0) / dv)
        if (ds > 0) lo = Math.max(lo, (-0.00002 - s0) / ds)
        if (du < 0) hi = Math.min(hi, (-0.00002 - u0) / du)
        if (dv < 0) hi = Math.min(hi, (-0.00002 - v0) / dv)
        if (ds < 0) hi = Math.min(hi, (-0.00002 - s0) / ds)
        if ((du === 0 && u0 < -0.00002) || (dv === 0 && v0 < -0.00002) || (ds === 0 && s0 < -0.00002))
          continue
        for (let x = left + Math.ceil(lo); x <= left + hi; x++) {
          const u = u0 + (x - left) * du
          const v = v0 + (x - left) * dv
          const s = 1 - u - v
          const z = a[2] + uz * u + vz * v,
            k = y * W + x
          // Coplanar stacks have zero thickness. Resolve numerical ties
          // using the folded order, reversed when seen from behind.
          const gap = z - depth[k]
          if (gap < -0.0005 || (gap <= 0.0005 && priority < layer[k])) continue
          layer[k] = priority
          depth[k] = z
          const lightness = intensity * (l0 * s + l1 * u + l2 * v)
          const d1 = crease1 > 0.001 ? u * edge1 : 100
          const d2 = crease2 > 0.001 ? v * edge2 : 100
          const d3 = crease3 > 0.001 ? s * edge3 : 100
          const edge = Math.min(d1, d2, d3)
          const strength = edge === d1 ? crease1 : edge === d2 ? crease2 : crease3
          // Cellulose grain is fixed to the pixel lattice, without flicker.
          let noise = Math.imul(x, 374761393) + Math.imul(y, 668265263)
          noise = Math.imul(noise ^ (noise >>> 13), 1274126177)
          const grain = (noise >> 24) * 0.032
          const sheen =
            grain +
            Math.max(0, lightness - 1) * 125 +
            strength *
              (edge < ratio * 0.5
                ? isWhite
                  ? -42
                  : 34 * strength
                : -Math.max(0, 1 - edge / (ratio * 3.5)) * (isWhite ? 22 : 28))
          data[k * 4] = r * lightness + sheen
          data[k * 4 + 1] = g * lightness * (isWhite ? 1 : lightness) + sheen
          data[k * 4 + 2] = bl * lightness + sheen
          data[k * 4 + 3] = 255
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0)
  // Crease marks are clipped against any nearer layers.
  for (const [from, to] of step.creases ?? []) {
    const a = project(from),
      b = project(to)
    const delta = sub(b, a),
      n = Math.ceil(Math.hypot(delta[0], delta[1]))
    ctx.strokeStyle = '#492823a0'
    ctx.lineWidth = 1.25 * ratio
    ctx.beginPath()
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = a.map((v, j) => v + (delta[j] * i) / n)
      if ((i / ratio) % 10 > 6 || depth[Math.round(y) * W + Math.round(x)] > z + ratio * 2) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
}
