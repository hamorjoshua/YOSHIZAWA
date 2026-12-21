import { gestures, scaleAt } from './gestures.js'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// One-based PDF indices, checked against the scans (including front matter).
export const sections = [
  [1, 'Cover'],
  [7, 'Table of contents'],
  [8, 'Introduction'],
  [12, 'Introductory folds'],
  [13, 'Symbols and terminology'],
  [14, 'White-faced Mouse'],
  [15, 'Duck'],
  [16, 'Fish'],
  [18, 'Swan'],
  [20, 'Cap'],
  [22, 'Shark'],
  [24, 'Kangaroo'],
  [26, 'Rocket'],
  [27, 'Seated Lady'],
  [29, 'Nun'],
  [31, 'Vulture'],
  [32, 'Songbird'],
  [35, 'King Tut'],
  [38, 'Advanced folds'],
  [39, 'Gerbil'],
  [41, 'Dragonfly'],
  [44, 'Bald Eagle'],
  [48, 'Grasshopper'],
  [52, 'Dimetrodon'],
  [55, 'Deer'],
  [60, 'Pegasus'],
  [63, 'Three-dimensional folds'],
  [64, 'Cube'],
  [65, 'Stellated Cubocta'],
  [71, 'Rabbit'],
  [75, 'Elephant'],
  [81, 'Parrot'],
  [86, 'Biplane'],
  [92, 'Turtle'],
  [98, 'Scorpion'],
  [104, 'Tarantula'],
  [111, 'Cicada'],
  [119, 'Action folds'],
  [120, 'Seagull'],
  [122, 'Monkey'],
  [124, 'Viking Ship'],
  [129, 'Violinist'],
  [134, 'Bassist'],
  [140, 'Pianist'],
  [152, 'Cuckoo Clock'],
]
const $ = (id) => document.getElementById(id)
const key = new URL('local-lang.pdf', document.baseURI).href
async function parse(data) {
  const pdf = await import('pdfjs-dist')
  pdf.GlobalWorkerOptions.workerSrc = worker
  const document = await pdf.getDocument({ data, isEvalSupported: false }).promise
  if (document.numPages !== 161) {
    await document.destroy()
    throw new Error('Expected the 161-page scan.')
  }
  return document
}
export function setupBook(guides, openGuide) {
  let pdf,
    number = 1,
    revision = 0,
    active = null,
    state,
    canvas,
    requested = [1]
  const reader = $('reader'),
    panel = $('document'),
    message = panel.querySelector('p')
  const contents = $('contents')
  for (const [page, title] of sections) contents.add(new Option(title, page))
  try {
    number = Number(localStorage.getItem('lang-page')) || 1
  } catch {}
  $('bookHint').textContent = __PRIVATE_BOOK__
    ? 'Choose a model from the page menu.'
    : 'Use your own PDF to view the original diagrams on this device.'
  function layout() {
    if (!canvas) return
    const fit = 0.97 * Math.min(panel.clientWidth / canvas.width, panel.clientHeight / canvas.height)
    const w = canvas.width * fit * state.zoom,
      h = canvas.height * fit * state.zoom
    state.pan = state.pan.map((v, i) => {
      const max = Math.max(0, ((i ? h : w) - (i ? panel.clientHeight : panel.clientWidth)) / 2)
      return Math.min(max, Math.max(-max, v))
    })
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    canvas.style.transform = 'translate(-50%,-50%) translate(' + state.pan[0] + 'px,' + state.pan[1] + 'px)'
  }
  function reset() {
    state = { pan: [0, 0], zoom: 1 }
    layout()
  }
  function zoom(...args) {
    if (!canvas) return
    scaleAt(state, ...args)
    state.zoom = Math.max(1, state.zoom)
    layout()
  }
  gestures(panel, {
    move: (x, y) => {
      if (canvas) {
        state.pan[0] += x
        state.pan[1] += y
        layout()
      }
    },
    zoom,
    reset,
  })
  new ResizeObserver(layout).observe(panel)
  async function show(n, diagram) {
    number = Math.min(161, Math.max(1, Math.round(n) || 1))
    try {
      localStorage.setItem('lang-page', number)
    } catch {}
    const [start] = sections.findLast(([page]) => page <= number)
    const guide = guides.find((g) => g.source?.page === start)
    contents.value = start
    $('match').hidden = !guide
    $('match').onclick = () => {
      reader.close()
      openGuide(guide)
    }
    $('page').value = number
    $('pageNext').disabled = number === 161
    $('pageBack').disabled = number === 1
    const token = ++revision
    active?.cancel()
    canvas = null
    panel.querySelector('canvas').hidden = true
    message.textContent = 'Loading page…'
    try {
      const page = await pdf.getPage(number)
      if (token !== revision) return
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: 2350 / Math.max(size.width, size.height) })
      const next = document.createElement('canvas')
      next.width = viewport.width
      next.height = viewport.height
      active = page.render({ canvasContext: next.getContext('2d'), viewport })
      await active.promise
      if (token !== revision) return
      active = null
      panel.querySelector('canvas').replaceWith(next)
      canvas = next
      message.textContent = ''
      reset()
      if (diagram) {
        const [x, y, width] = diagram
        const w = canvas.clientWidth,
          h = canvas.clientHeight
        state.zoom = Math.min(
          6,
          (0.86 * panel.clientWidth * 762) / (w * width),
          (0.73 * panel.clientHeight * 762) / (w * width),
        )
        state.pan = [(0.5 - x / 762) * w * state.zoom, (0.5 - y / 1050) * h * state.zoom]
        layout()
      }
      page.cleanup()
    } catch {
      if (token === revision)
        message.textContent = 'Unable to display this page. Try another page or reopen the book.'
    }
  }
  $('pageBack').onclick = () => show(number - 1)
  $('pageNext').onclick = () => show(number + 1)
  $('page').onchange = (e) => show(+e.target.value)
  $('page').onkeydown = (e) => {
    if (e.key === 'Enter') e.target.blur()
  }
  contents.onchange = (e) => show(+e.target.value)
  reader.onkeydown = (e) => {
    if (e.target.matches('input, select')) return
    if (e.key === 'ArrowRight') show(number + 1)
    if (e.key === 'ArrowLeft') show(number - 1)
  }
  $('smaller').onclick = () => zoom(0.78)
  $('larger').onclick = () => zoom(1.3)
  $('fit').onclick = reset
  $('book').onclick = () => open(number)
  $('file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    $('fileInfo').textContent = 'Opening…'
    try {
      pdf = await parse(await file.arrayBuffer())
      try {
        const cache = await caches.open('book-files')
        await cache.put(key, new Response(file))
      } catch {
        $('bookHint').textContent = 'Storage unavailable. Link the file again after reloading.'
      }
      $('attach').close()
      open(...requested)
    } catch {
      $('fileInfo').textContent = 'Could not read this file. Choose the 161-page PDF.'
    } finally {
      e.target.value = ''
    }
  }
  async function open(n, diagram) {
    requested = [n, diagram]
    if (!pdf) {
      reader.showModal()
      message.textContent = 'Opening book…'
      try {
        const response = __PRIVATE_BOOK__ ? await fetch('./reference.pdf') : await caches.match(key)
        if (!response?.ok) throw new Error()
        pdf = await parse(await response.arrayBuffer())
      } catch {
        if (reader.open) {
          reader.close()
          $('attach').showModal()
        }
        return
      }
      if (!reader.open) return
    }
    if (!reader.open) reader.showModal()
    show(n, diagram)
  }
  return open
}
