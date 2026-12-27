import { sheet } from './index.js'
import { practice } from './practice.js'

// One example is a continuous gesture. Use the original step numbers and
// timing, including the starting pose, even when the gesture spans diagrams.
// A final action count trims unrelated work (e.g. turning the model over).
function excerpt(id, first, last = first, keep) {
  const model = practice[id] ?? sheet(id)
  const parts = []
  let duration = 0
  for (let i = first - 1; i < last; i++) {
    const step = model.steps[i]
    let length = step.duration
    if (keep && i === last - 1) {
      const start = model.steps[i - 1].end
      if (start + keep > step.end) throw Error('Missing motion in ' + id)
      length = model.keys.slice(start, start + keep).reduce((sum, key) => sum + key.weight, 0)
    }
    parts.push({ i, start: duration, length, total: step.duration })
    duration += length
  }
  return (t) => {
    const elapsed = t * duration
    const part = parts.findLast((p) => elapsed >= p.start)
    const time = t === 1 ? part.length : elapsed - part.start
    return model.sample(part.i, time / part.total)
  }
}

function example(title, description, source, pause, cue, options = {}) {
  const play = excerpt(...source)
  const sample = (t) => {
    const pose = play(options.backwards ? 1 - t : t)
    return options.view ? { ...pose, view: options.view } : pose
  }
  return { title, description, sample, pause, cue, poster: sample(options.poster ?? pause) }
}

// The same paths run backwards for unsinks, including the stack order
// when the point is buried. They never change progress in a full model.
const squareSink = ['openSink', 5, 6]
const crownSink = ['kingTut', 11, 12]

export const families = [
  {
    id: 'fold-rabbit',
    title: 'Rabbit ear',
    color: '#cb4933',
    purpose: 'Pinch a new point',
    steps: [
      example(
        'Symmetric triangle',
        'Start with half a square. Keep the long edge still and fold the slopes up to meet it. Pinch the rising ridge and lay it to the right.',
        ['symmetric', 2],
        0.57,
        'Pinch the ridge',
        { view: [26, -9] },
      ),
      example(
        'Off-center triangle',
        'Find the junction left of center. Fold both sloping edges toward the long edge. Pinch at the junction and lay the tip to the right.',
        ['scalene', 2],
        0.56,
        'Find the junction',
        { view: [-26, 20], poster: 0.38 },
      ),
      example(
        'Mirrored pair',
        'Start with two triangular flaps on a diamond. Raise the two loose tips from the bottom. Pinch a ridge on each side and flatten both toward the top.',
        ['kangaroo', 5, 6, 1],
        0.5,
        'Compare the ridges',
      ),
    ],
  },
  {
    id: 'fold-squash',
    title: 'Squash fold',
    color: '#287d81',
    purpose: 'Open and flatten a pocket',
    steps: [
      example(
        'Square pocket',
        'Start with the folded edge at the top. Turn the front left flap to the right like a page. Open the pocket and press its ridge down the center.',
        ['cap', 4, 5],
        0.5,
        'Open the pocket',
        { view: [34, 22] },
      ),
      example(
        'Narrow pocket',
        'On a square base, stand the front left flap upright. Separate its two layers. Guide the raised edge onto the centerline to make a narrow kite.',
        ['frogLily', 5],
        0.58,
        'Separate the layers',
        { view: [-32, -20] },
      ),
      example(
        'Spread squash',
        'Fold the little center point down first. Ease the sides apart, then draw the two outer points together underneath. Press the raised pocket into a diamond.',
        ['songbird', 9, 10],
        0.5,
        'Look under the tip',
      ),
    ],
  },
  {
    id: 'fold-petal',
    title: 'Petal fold',
    color: '#b34d6a',
    purpose: 'Draw out a longer flap',
    steps: [
      example(
        'Long petal',
        'Start with a creased square base, loose corners down. Lift just the front point over the cross crease. Let both sides curl in until their edges meet.',
        ['shark', 8, 9],
        0.5,
        'See the open pocket',
      ),
      example(
        'Short petal',
        'Find the short tip on the face of the squashed kite. Lift it while holding the longer point down. Tuck in both sides and keep the small triangle visible.',
        ['frogLily', 7],
        0.52,
        'Isolate the short tip',
        { view: [28, 22] },
      ),
      example(
        'Four petals',
        'Each small square has its own diagonal. Follow one loose corner as it lifts and its sides close. Rotate the paper to see the same fold on the back.',
        ['rocket', 4],
        0.52,
        'Compare both faces',
        { view: [27, 25] },
      ),
    ],
  },
  {
    id: 'fold-swivel',
    title: 'Swivel fold',
    color: '#ac6829',
    purpose: 'Move a flap around a pivot',
    steps: [
      example(
        'Single pivot',
        'Keep the lower body still. Swing the long flap upward around the end of its crease. Let the old fold open while the new diagonal closes.',
        ['duck', 9],
        0.5,
        'Locate the pivot',
        { view: [28, -15] },
      ),
      example(
        'Linked layers',
        'Hold the right tip still. Swing the lower flap left as the upper edge comes down. Watch the little triangle between them fold away on each face.',
        ['seatedLady', 12],
        0.46,
        'Check the triangle',
        { view: [-26, 23] },
      ),
    ],
  },
  {
    id: 'fold-reverse',
    title: 'Reverse fold',
    color: '#476ca1',
    purpose: 'Turn a point inside or out',
    steps: [
      example(
        'Inside reverse',
        'Open the two layers at the right end. Push the tip down between them along the diagonal. Close the sides over the root of the point.',
        ['inside', 2],
        0.68,
        'See the tip inside',
        { view: [25, -22] },
      ),
      example(
        'Outside reverse',
        'Open the same folded edge. Lift the right point and wrap its two faces around the outside. Check that the tip covers both sides at the bend.',
        ['outside', 2],
        0.68,
        'See the outer wrap',
        { view: [25, -22] },
      ),
      example(
        'Nested reverses',
        'Wrap the long point around the outside to raise a neck. Open it again farther up and tuck the tip between the layers. Compare the two bends.',
        ['swan', 12, 14],
        0.513,
        'Between reverses',
        { poster: 0.78 },
      ),
    ],
  },
  {
    id: 'fold-crimp',
    title: 'Crimp fold',
    color: '#a55940',
    purpose: 'Bend with two close creases',
    steps: [
      example(
        'Angled crimp',
        'Fold the right point back across the strip. Bring just that point forward on a second slant. The wedge caught between the folds changes its direction.',
        ['crimp', 2, 3],
        0.5,
        'First crease',
        { view: [30, 19], poster: 0.55 },
      ),
      example(
        'Mirrored crimp',
        'Find the neck just below the hood. Pinch a narrow wedge on each face, letting the folds meet at the spine. Both sides shorten together as the hood tips forward.',
        ['nun', 14, 14, 1],
        0.5,
        'Check both faces',
        { view: [38, 14] },
      ),
    ],
  },
  {
    id: 'fold-sink',
    title: 'Sink fold',
    color: '#4c8160',
    purpose: 'Bury a closed point',
    steps: [
      example(
        'Square base',
        'Open the layers below the marked tip. Pinch the crease into a rim, then push the center down through it. Close the sides with the tip hidden inside.',
        squareSink,
        0.496,
        'Look into the rim',
        { view: [47, 20], poster: 0.29 },
      ),
      example(
        'Pleated crown',
        'Fan the pleats apart to expose the whole rim. Press the crown through the opening. Gather the pleats in their original order around the buried point.',
        crownSink,
        0.496,
        'Invert the crown',
        { view: [-46, 38], poster: 0.29 },
      ),
    ],
  },
  {
    id: 'fold-unsink',
    title: 'Unsink',
    color: '#745c95',
    purpose: 'Recover a hidden point',
    steps: [
      example(
        'Square base',
        'Part the layers at the flat top and ease the hidden tip up from below. Guide it back through the rim, then bring the two sides together.',
        squareSink,
        0.504,
        'Lift through the rim',
        { backwards: true, view: [-45, 25], poster: 0.67 },
      ),
      example(
        'Pleated crown',
        'Separate the two banks of pleats. Support the rim as the point comes up between them. Keep the pleats in pairs while closing the crown.',
        crownSink,
        0.504,
        'Free the point',
        { backwards: true, view: [49, 31], poster: 0.67 },
      ),
    ],
  },
  {
    id: 'fold-stretch',
    title: 'Stretch fold',
    color: '#34788e',
    purpose: 'Release length from a base',
    steps: [
      example(
        'Bird base',
        'Lower both raised flaps. Draw the split points apart and let the center rise between them. Flatten the saddle with the long tips pointing left and right.',
        ['vulture', 3, 4],
        0.75,
        'Inspect the saddle',
      ),
      example(
        'Double bird base',
        'Open one shoulder while keeping the other half clear. Ease the lower point out of its pocket. Lift it to the top as the sides close into a diamond.',
        ['dragonfly', 7, 9],
        0.55,
        'Free the lower layer',
      ),
    ],
  },
]
