import './style.css'
import {
  createElement,
  LibraryBig,
  Layers,
  Repeat,
  CircleHelp,
  ChartNoAxesColumnIncreasing,
  Maximize,
  Minimize,
  RectangleVertical,
  RectangleHorizontal,
  Square,
  Triangle,
  TriangleRight,
  Plus,
  Minus,
  RotateCcw,
  Box,
  ChevronDown,
  Play,
  Pause,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  X,
  ChevronRight,
  ChevronLeft,
  RotateCw,
} from 'lucide'
import { playback } from './playback.js'
import { createFold, buildGuide } from './folds/index.js'
import { families } from './folds/families.js'
import { frameFold } from './folds/frame.js'
import { prepare, draw, orbit, angles, fitView } from './render.js'
import { gestures, scaleAt } from './gestures.js'
import { setupBook } from './reader.js'

const $ = (id) => document.getElementById(id)
const icons = {
  LibraryBig,
  Layers,
  Repeat,
  CircleHelp,
  ChartNoAxesColumnIncreasing,
  Maximize,
  Plus,
  Minus,
  RotateCcw,
  Box,
  ChevronDown,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  X,
  ChevronRight,
  ChevronLeft,
}
const icon = (name) => createElement(name, { 'aria-hidden': 'true' })
for (const node of document.querySelectorAll('[data-icon]')) {
  const svg = icon(icons[node.dataset.icon])
  if (node.id) svg.id = node.id
  node.replaceWith(svg)
}
for (const button of document.querySelectorAll('[data-close]'))
  button.onclick = () => button.closest('dialog').close()
for (const dialog of document.querySelectorAll('dialog'))
  dialog.onclick = (e) => {
    const r = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      dialog.close()
  }
function category(practice) {
  $('showFamilies').setAttribute('aria-pressed', practice)
  $('showModels').setAttribute('aria-pressed', !practice)
  $('familyList').hidden = !practice
  $('modelList').hidden = practice
}
$('showFamilies').onclick = () => category(true)
$('showModels').onclick = () => category(false)
$('browse').onclick = () => {
  category(isFamily())
  $('library').showModal()
}
$('help').onclick = () => $('support').showModal()

const paperIcons = {
  Square,
  'Right triangle': TriangleRight,
  'Equilateral triangle': Triangle,
  '2:3 rectangular': RectangleHorizontal,
}
const models = []
const paths = import.meta.glob('../guides/*.json', { eager: true, import: 'default' })
for (const data of Object.values(paths)) models.push(buildGuide(data))
models.sort((a, b) => (a.source?.page ?? 0) - (b.source?.page ?? 0))
const library = [...families, ...models]
const current = () => guide.steps[index]
const isFamily = () => families.includes(guide)
const nextFamily = () => families[families.indexOf(guide) + 1]
let guide, index, camera, frame, settle
const canvas = $('paper')
const identity = document.querySelector('.identity')
let fold, pose, framing, fixedView
const player = playback(seek, icon(Play), icon(Pause))
function seek(t, moving) {
  pose = fold(t)
  if (isFamily()) {
    const at = Math.round(t * 1000)
    const active =
      at === 0 ? 'begin' : at === 1000 ? 'finish' : at === current().pause * 1000 ? 'checkpoint' : ''
    for (const button of $('landmarks').children) {
      if (button.id === active) button.setAttribute('aria-current', 'true')
      else if (button.hasAttribute('aria-current')) button.removeAttribute('aria-current')
    }
  }
  Object.assign(camera, framing(t))
  if (!fixedView) camera.matrix = angles(...pose.view)
  if (player.playing) {
    cancelAnimationFrame(frame)
    clearTimeout(settle)
    paint(true)
  } else refresh(moving)
}
let saved = {}
try {
  saved = JSON.parse(localStorage.getItem('yoshizawa-progress')) ?? {}
} catch {}
// Keep the selected wording as the reader steps through a guide. Changing
// it leaves the paper, playback position and camera alone.
let showVariation = false
$('begin').onclick = () => player.seek(0)
$('checkpoint').onclick = () => player.seek(current().pause)
$('finish').onclick = () => player.seek(1)
function stepTitle(step) {
  return showVariation && step.animationTitle ? step.animationTitle : step.title
}
function instructions() {
  const step = current()
  $('landmarks').hidden = !isFamily()
  if (isFamily()) $('checkpoint').textContent = step.cue
  $('wording').hidden = !step.animation
  $('bookFold').setAttribute('aria-pressed', String(!showVariation))
  $('variation').setAttribute('aria-pressed', String(showVariation))
  $('action').textContent = stepTitle(step)
  $('text').textContent = showVariation && step.animation ? step.animation : step.description
}
function labelSteps() {
  const buttons = $('steps').children
  guide.steps.forEach((step, i) => {
    const title = stepTitle(step)
    buttons[i].title = title
    buttons[i].setAttribute('aria-label', (isFamily() ? 'Example ' : 'Step ') + (i + 1) + ': ' + title)
  })
}
function setWording(variation) {
  showVariation = variation
  labelSteps()
  instructions()
}
$('bookFold').onclick = () => setWording(false)
$('variation').onclick = () => setWording(true)
const book = setupBook(models, openGuide)
function openGuide(item, at = saved[item.id] ?? 0) {
  $('library').close()
  if (guide !== item) showVariation = false
  guide = item
  $('title').textContent = item.title
  $('credit').hidden = !item.credit
  $('credit').textContent = item.credit ?? ''
  const practice = isFamily()
  $('modelMeta').hidden = practice
  $('familyMeta').hidden = !practice
  $('loop').hidden = !practice
  $('steps').classList.toggle('examples', practice)
  $('steps').setAttribute('aria-label', practice ? 'Compare examples' : 'Jump to a step')
  $('prev').setAttribute('aria-label', practice ? 'Previous example' : 'Previous step')
  if (practice) $('purpose').textContent = item.purpose
  else setPaper(item)
  $('steps').style.setProperty('--cols', Math.min(12, item.steps.length))
  $('steps').replaceChildren(
    ...item.steps.map((step, i) => {
      const button = document.createElement('button')
      const number = document.createElement('span')
      number.textContent = i + 1
      const thumb = document.createElement('canvas')
      button.append(number, thumb)
      if (practice) button.append(step.title)
      button.onclick = () => jump(i)
      draw(thumb, step.poster ?? step, item.color, undefined, { width: 105, height: 72, margin: 0.9 })
      return button
    }),
  )
  labelSteps()
  jump(at, true)
}
function setPaper(item) {
  $('level').textContent = item.difficulty
  const paperIcon = icon(item.landscape ? RectangleHorizontal : (paperIcons[item.paper] ?? RectangleVertical))
  paperIcon.id = 'size-icon'
  $('size-icon').replaceWith(paperIcon)
  $('size').textContent = item.paper.endsWith('triangle') ? item.paper : item.paper + ' paper'
}
for (const item of library) {
  const practice = families.includes(item)
  const card = document.createElement('button')
  const thumb = document.createElement('canvas'),
    info = document.createElement('small')
  info.textContent = practice
    ? item.steps.length + ' examples'
    : item.steps.length + ' steps · ' + item.difficulty
  card.append(thumb, item.title, info)
  const cover = practice ? item.steps[0].poster : item.steps.at(-1)
  draw(thumb, cover, item.color, undefined, { width: 205, height: 105 })
  card.onclick = () => openGuide(item)
  $(practice ? 'families' : (item.collection ?? 'guides')).append(card)
}
function jump(n, immediate = false, advance = false) {
  const total = guide.steps.length
  index = Math.max(0, Math.min(n, total - 1))
  saved.guide = guide.id
  saved[guide.id] = index
  try {
    localStorage.setItem('yoshizawa-progress', JSON.stringify(saved))
  } catch {}
  const step = current()
  $('count').textContent = (isFamily() ? 'Example ' : 'Step ') + (index + 1) + ' of ' + total
  instructions()
  $('prev').disabled = index === 0
  const last = index === total - 1
  if (isFamily()) {
    const caption = last ? (nextFamily() ? 'Next family' : 'All families') : 'Next example'
    $('next').replaceChildren(caption, icon(last && !nextFamily() ? LibraryBig : ArrowRight))
  } else $('next').replaceChildren(last ? 'Start over' : 'Next step', icon(last ? RotateCw : ArrowRight))
  const strip = $('steps')
  strip.querySelector('[aria-current]')?.removeAttribute('aria-current')
  const active = strip.children[index]
  active.setAttribute('aria-current', 'step')
  revealStep(immediate)
  $('reference').hidden = !guide.source
  if (guide.source) {
    const page = step.page ?? guide.source.page
    $('reference').querySelector('span').textContent = 'Lang · p. ' + (page - 7) + ' · Diagram ' + (index + 1)
    $('reference').onclick = () => book(page, step.diagram)
  }
  const animation = step.sample ?? createFold(guide, index)
  fold = animation ?? (() => step)
  framing = frameFold(fold)
  if (!advance || isFamily()) {
    camera = prepare(step.poster ?? step)
    fixedView = false
    label('Free view')
  }
  const duration = isFamily() ? 7000 : Math.max(3000, (step.duration ?? 1) * 2100)
  player.load(!!animation, advance, duration)
}
function next() {
  if (index < guide.steps.length - 1) jump(index + 1, false, true)
}
$('next').onclick = () => {
  if (index < guide.steps.length - 1) next()
  else if (!isFamily()) jump(0)
  else if (nextFamily()) openGuide(nextFamily())
  else $('browse').click()
}
$('prev').onclick = () => jump(index - 1)
function revealStep(immediate) {
  const strip = $('steps'),
    active = strip.children[index]
  const left = active.getBoundingClientRect().left - strip.getBoundingClientRect().left
  if (left < 0 || left + active.offsetWidth > strip.clientWidth)
    strip.scrollBy({
      left: left + (active.offsetWidth - strip.clientWidth) / 2,
      behavior: immediate || matchMedia('(prefers-reduced-motion)').matches ? 'instant' : 'smooth',
    })
}
function paint(moving = false) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const fitted = fitView(pose, camera)
  const focus = document.body.classList.contains('focus')
  const compact = w <= 700 || window.innerHeight <= 500
  let margin = w < 901 ? 0.66 : 0.77
  if (focus && !compact) margin = Math.min(0.84, 1 - 146 / h)
  else if (compact) {
    // Reserve space for the title and the toolbar without shrinking wide poses.
    const [, , modelW, modelH] = fitted.frame
    const reserved = h < 355 ? 132 : 157
    // A wrapped title needs extra headroom above the model on phones.
    const extra = focus ? 0 : Math.max(0, identity.offsetTop + identity.offsetHeight + 6 - reserved / 2)
    fitted.pan = [camera.pan[0], camera.pan[1] + extra / 2]
    margin =
      (0.93 * Math.min((w - 100) / modelW, (h - reserved - extra) / modelH)) /
      Math.min(w / modelW, h / modelH)
  } else {
    // A wide fold can run behind the guide name. Keep the paper
    // centered when there is room, otherwise use the space between
    // the title and the tools. Apply manual zoom and pan afterwards.
    const [, , modelW, modelH] = fitted.frame
    const width = modelW * Math.min(w / modelW, h / modelH)
    const left = identity.offsetLeft + identity.offsetWidth + 16
    const right = $('tools').offsetLeft - 16
    margin = Math.min(margin, 1 - 126 / h, (right - left) / width)
    const shift = Math.max(0, left - (w - width * margin) / 2)
    fitted.pan = [camera.pan[0] + shift * camera.zoom, camera.pan[1]]
  }
  // Keep the same sharp edges across play/pause on small screens.
  const ratio = Math.min(2, Math.sqrt((moving ? 850000 : 3800000) / (w * h)))
  draw(canvas, pose, guide.color, fitted, { ratio, margin })
  $('shadow').style.opacity = Math.max(0, 1 - Math.abs(camera.zoom - 1))
  $('shadow').style.translate = fitted.pan[0] + 'px ' + camera.pan[1] + 'px'
}
function refresh(moving = true) {
  cancelAnimationFrame(frame)
  clearTimeout(settle)
  if (player.playing) return
  frame = requestAnimationFrame(() => paint(moving))
  if (moving) settle = setTimeout(() => paint(), 120)
}
const views = {
  'Free view': null,
  Front: [0, 0],
  Back: [180, 0],
  Left: [-90, 0],
  Right: [90, 0],
  Top: [0, 90],
  Bottom: [0, -90],
}
function label(name) {
  $('view').querySelector('span').textContent = name
  for (const button of $('choices').children) button.setAttribute('aria-pressed', button.textContent === name)
}
function reset(name = 'Free view') {
  fixedView = !!views[name]
  camera.matrix = angles(...(views[name] ?? pose.view))
  camera.pan = [0, 0]
  camera.zoom = 1
  label(name)
  refresh(false)
}
function showMenu(show) {
  $('choices').hidden = !show
  $('view').setAttribute('aria-expanded', show)
}
for (const name of Object.keys(views)) {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = () => {
    reset(name)
    showMenu(false)
    $('view').focus()
  }
  $('choices').append(button)
}
$('view').onclick = () => showMenu($('choices').hidden)
document.addEventListener('pointerdown', (e) => {
  if (!$('views').contains(e.target)) showMenu(false)
})
function move(dx, dy, pan) {
  if (pan) camera.pan = [camera.pan[0] + dx, camera.pan[1] + dy]
  else {
    fixedView = true
    camera.matrix = orbit(camera.matrix, dx * 0.45, dy * 0.45)
    label('Free view')
  }
  refresh()
}
function zoom(...args) {
  scaleAt(camera, ...args)
  refresh()
}
gestures($('surface'), { move, zoom, reset })
$('plus').onclick = () => zoom(1.25)
$('minus').onclick = () => zoom(0.8)
$('reset').onclick = () => reset()
$('expand').onclick = () => {
  const focus = document.body.classList.toggle('focus')
  $('expand').replaceChildren(icon(focus ? Minimize : Maximize))
  $('expand').setAttribute('aria-pressed', focus)
  $('expand').title = focus ? 'Exit focus mode' : 'Focus mode'
  refresh(false)
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return
  if (e.key === ' ' && !e.target.closest('button')) {
    e.preventDefault()
    if (!e.repeat) player.toggle()
    return
  }
  if (
    e.target === $('scrub') &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)
  )
    return
  const action = {
    ArrowRight: next,
    ArrowLeft: () => {
      if (index > 0) jump(index - 1)
    },
    Home: () => jump(0),
    End: () => jump(guide.steps.length - 1),
    a: () => move(-25, 0),
    d: () => move(25, 0),
    w: () => move(0, -25),
    s: () => move(0, 25),
    '+': () => zoom(1.25),
    '=': () => zoom(1.25),
    '-': () => zoom(0.8),
    r: () => reset(),
    f: $('expand').onclick,
    Escape: () => {
      if (!$('choices').hidden) showMenu(false)
      else if (document.body.classList.contains('focus')) $('expand').click()
    },
  }[e.key]
  if (action) {
    e.preventDefault()
    action()
  }
})
const resume = library.find((g) => g.id === saved.guide)
openGuide(resume ?? families[0])
new ResizeObserver(() => refresh(false)).observe(canvas)
new ResizeObserver(() => revealStep(true)).observe($('steps'))
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
