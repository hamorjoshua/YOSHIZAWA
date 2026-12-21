// The two-finger midpoint anchors zoom and moves the model with both fingers.
export function gestures(element, { move, zoom, reset }) {
  const fingers = new Map()
  let anchor, lastTap
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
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
    if (fingers.size === 1) anchor = { pt, down: e.timeStamp }
    else anchor = lastTap = null
  }
  element.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    const before = fingers.size === 2 ? pair() : null
    const pt = local(e)
    const [a, b] = anchor?.pt ?? fingers.get(e.pointerId)
    fingers.set(e.pointerId, pt)
    // A slight shift on a tap or while lifting the second finger
    // should not start a new orbit or lock the animated camera.
    if (anchor && distance(pt, anchor.pt) <= 5) return
    anchor = lastTap = null
    if (before) {
      const [u, v, d] = pair()
      if (before[2] > 2 && d > 2) zoom(d / before[2], before[0], before[1])
      move(u - before[0], v - before[1], true)
    } else move(pt[0] - a, pt[1] - b, e.shiftKey)
  }
  function release(e, cancelled) {
    if (!fingers.delete(e.pointerId)) return
    const now = e.timeStamp
    if (!cancelled && anchor?.down != null && now - anchor.down < 300 && distance(local(e), anchor.pt) <= 5) {
      if (lastTap && now - lastTap.time < 300 && distance(anchor.pt, lastTap.pt) < 24) {
        reset()
        lastTap = null
      } else lastTap = { pt: anchor.pt, time: now }
    } else lastTap = null
    anchor = fingers.size ? { pt: fingers.values().next().value } : null
  }
  element.onpointercancel = element.onlostpointercapture = (e) => release(e, true)
  element.onpointerup = (e) => release(e, false)
  element.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      lastTap = null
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
