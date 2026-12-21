# Yoshizawa

[<img src="public/icon-192.png" width="96" height="96" alt="Open Yoshizawa">](https://hamorjoshua.github.io/YOSHIZAWA/)

An installable origami viewer. Drag the paper to turn it, pinch or scroll to zoom, and slide with two fingers or Shift-drag to pan. Double-tap to reset. Choose a step from the strip or use the arrow keys. The last step for each guide stays on this device.

**Next step** plays the fold into the selected drawing. **Play fold** replays it. Drag the slider back or forward to pause at any point, then choose **Resume**. Rotation, zoom and pan also work while playing and in focus mode. Space toggles playback in the viewer. When the slider has focus, arrow keys scrub within a step. Selecting a thumbnail or using Previous shows the finished drawing. If your device prefers reduced motion, playback always starts manually.

The opening pose previews the traditional Paper Crane. Choose it from Library to start at the beginning. The other guides follow the diagram numbers in Robert J. Lang’s *The Complete Book of Origami* (Dover, 1988).

| Guide | Printed pages | 3D steps |
| --- | --- | ---: |
| Paper Crane | Traditional | 12 |
| White-faced Mouse | 7 | 10 |
| Duck | 8 | 12 |
| Fish | 9–10 | 18 |
| Swan | 11–12 | 23 |

The snapshots and fold paths are hand-modeled teaching aids. Layer spacing, hidden surfaces and fold angles are approximate. Some steps change the number and spacing of visible panels, so the paths allow some stretching, especially in complex reverses. Each view shows a stage of the fold and may show the result of the corresponding diagram. Use the link below an instruction to check the drawing. **Fit** shows the entire page. The book menu jumps to all 37 models in the 161-page scan. The remaining 33 models currently have page views only.

## Run

Use Node 22.18 or newer.

```sh
npm ci
npm test
npm run dev
```

For installation and offline checks, run `npm run build` and `npm run preview`. Vite produces a static, relative-path site in `dist/`. Use HTTPS or localhost. The service worker caches the production assets. Close previous tabs and reopen to use a newly installed version. On iOS, use Share → Add to Home Screen. Open the installed app online once before going offline.

GitHub Actions tests pull requests and publishes the standard build to [GitHub Pages](https://hamorjoshua.github.io/YOSHIZAWA/) after successful tests on main. You can also run **Build Yoshizawa** manually on main.

## Link a personal copy

The standard build includes the index and original 3D geometry. Open **Library → The Complete Book of Origami** to select the matching 161-page PDF once in the browser. It stays in local Cache Storage. Clearing site data removes the link and saved steps. A scan with a different page order or cropping will give incorrect diagram positions.

For a personal offline build, supply an absolute path to a private copy at build time.

```sh
LANG_PDF=/path/to/book.pdf npm run build -- --outDir private-build
npm run preview -- --outDir private-build
```

Keep this build private. It contains the whole PDF and caches it on the client. Never put a book in `public/`. No API server or in-app conversion is required.

## Add a model

Prepare a separate 3D snapshot for each diagram from the provided photos or PDF. Each `guides/*.json` file is discovered at build time. Use an existing guide as the template. For the supplied models, edit `scripts/guides.js` and `scripts/diagrams.js` and run `npm run guides` to regenerate their JSON. This leaves additional files with different names intact.

- Use the filename stem as the stable `id`. Add `title`, `difficulty`, `paper`, hex `color`, and `steps`. For a Lang model add `source.page` with the first one-based PDF page.
- Each step has a short `title`, `description`, `view` (yaw and pitch in degrees) and `faces`. Coordinates are right, up and toward the viewer. Scale is arbitrary. The viewer fits the initial projection.
- Give each face an ordered list of 3D `points`. Use convex polygons or split complex shapes into triangles. Reuse both endpoints of each shared fold exactly. Only separate the free edges of layers. The continuity test checks that triangles form one connected sheet without holes or detached flaps. Optional `light` holds one brightness multiplier per point, and `white: true` shows the reverse paper color. Use `white: "front"` for a single two-tone panel with clockwise points as seen from the white side. Optional step `creases` is an array of pairs of 3D points.
- A book step may override `page`. Set `diagram` to the center x, center y and width in a 762 × 1050 reference image. Check both the thumbnail and the expanded original scan.
- To add playback, register a function for the guide ID in `src/folds/index.js`. It receives the guide’s steps and the **one-based destination step**. Return a function mapping progress from 0 to 1 to a 3D pose. Omit a trajectory to leave that step static. Use `hinge` for straight folds and `crease` for fold-and-unfold actions. For layered folds use `motion` to map new vertices onto the old sheet and assign paths to shared corners. IDs follow the first appearance of each unique coordinate in the destination faces, starting at zero. Keep face and vertex order stable when regenerating guides. Add the guide to `test/folds.test.js` when all its steps have trajectories.
- Run the tests and inspect the meshes from both sides before publishing. The software depth buffer works without WebGL. PDF.js loads only when the book is opened.

DM Sans, Newsreader, Lucide and PDF.js licenses are included in `public/licenses/`.
