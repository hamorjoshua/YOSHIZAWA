// A single clock only drives the range value. The camera has its own
// state and redraws the same 3D pose whether paused or playing.
export function playback(onSeek, playIcon, pauseIcon) {
  const play = document.getElementById('play')
  const slider = document.getElementById('scrub')
  const progress = document.getElementById('progress')
  const bar = document.getElementById('transport')
  let time = 0,
    request,
    duration
  function label() {
    const text = request ? 'Pause' : time > 0 && time < 1 ? 'Resume' : 'Play fold'
    if (play.textContent !== text) {
      play.replaceChildren(request ? pauseIcon : playIcon, text)
      play.title = text + ' (Space)'
    }
  }
  function set(t, moving) {
    time = t
    slider.value = Math.round(t * 1000)
    slider.style.setProperty('--at', t * 100 + '%')
    const percent = Math.round(t * 100) + '%'
    progress.textContent = percent
    slider.setAttribute('aria-valuetext', Math.round(t * 1000) / 10 + '%')
    label()
    onSeek(t, moving)
  }
  function pause() {
    cancelAnimationFrame(request)
    request = undefined
    label()
  }
  function toggle() {
    if (bar.hidden) return
    if (request) {
      pause()
      onSeek(time, false)
      return
    }
    const start = time === 1 ? 0 : time
    let offset
    function tick(now) {
      offset ??= now
      const t = Math.min(1, start + (now - offset) / duration)
      request = t < 1 ? requestAnimationFrame(tick) : undefined
      set(t, !!request)
    }
    request = requestAnimationFrame(tick)
    set(start, true)
  }
  play.onclick = toggle
  slider.onpointerdown = () => {
    if (request) toggle()
  }
  slider.oninput = () => {
    pause()
    set(slider.valueAsNumber / 1000, true)
  }
  slider.onchange = () => onSeek(time, false)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && request) toggle()
  })
  const dialogs = new MutationObserver(() => {
    if (request && document.querySelector('dialog[open]')) toggle()
  })
  for (const dialog of document.querySelectorAll('dialog'))
    dialogs.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  return {
    toggle,
    load(available, autoplay, ms = 3200) {
      pause()
      bar.hidden = !available
      duration = ms
      time = 0
      if (available && autoplay && !matchMedia('(prefers-reduced-motion: reduce)').matches) toggle()
      else set(time, false)
    },
    get playing() {
      return !!request
    },
  }
}
