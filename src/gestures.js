// The two-finger midpoint anchors zoom and moves the model with both fingers.
export function gestures(element, { move, zoom, reset }) {
  const fingers = new Map()
  let tap,
    lastTap = 0
  const pair = () => {
    const [[x, y], [a, b]] = fingers.values()
    return [(x + a) / 2, (y + b) / 2, Math.hypot(x - a, y - b)]
  }
  function local(e) {
    const rect = element.getBoundingClientRect()
    return [e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2]
  }
  element.onpointerdown = (e) => {
    if (e.button !== 0 || fingers.size >= 2) return
    element.setPointerCapture(e.pointerId)
    const pt = local(e)
    fingers.set(e.pointerId, pt)
    tap = fingers.size === 1 ? pt : null
  }
  element.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    const before = fingers.size === 2 ? pair() : null
    const [x, y] = local(e),
      [a, b] = fingers.get(e.pointerId)
    fingers.set(e.pointerId, [x, y])
    if (tap && Math.hypot(x - tap[0], y - tap[1]) > 5) tap = null
    if (before) {
      const [u, v, d] = pair()
      if (before[2] > 2 && d > 2) zoom(d / before[2], before[0], before[1])
      move(u - before[0], v - before[1], true)
    } else move(x - a, y - b, e.shiftKey)
  }
  element.onlostpointercapture = (e) => fingers.delete(e.pointerId)
  element.onpointerup = (e) => {
    if (tap && fingers.has(e.pointerId)) {
      const now = Date.now()
      if (now - lastTap < 300) reset()
      lastTap = now
    }
    fingers.delete(e.pointerId)
  }
  element.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(
        Math.exp(-Math.sign(e.deltaY) * Math.min(0.35, Math.abs(e.deltaY) * (e.ctrlKey ? 0.01 : 0.0016))),
        ...local(e),
      )
    },
    { passive: false },
  )
}
export function scaleAt(state, factor, x = 0, y = 0) {
  const next = Math.max(0.35, Math.min(8, state.zoom * factor))
  state.pan = [x, y].map((p, i) => p + ((state.pan[i] - p) * next) / state.zoom)
  state.zoom = next
}
