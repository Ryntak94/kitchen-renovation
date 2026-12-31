# Kitchen remodel planner

Planning toolkit for a DIY kitchen: frameless plywood cabinets with shaker
fronts that you build yourself, a maple butcher block countertop finished with
pure tung oil, and a subcontracted backsplash on a hard budget.

You type your measurements into a wizard; it produces a website with cut
lists, cutting diagrams, costs, a shopping list, a build sequence, a plan for
the one prototype cabinet you build first, and a side-by-side comparison of
the door constructions you are still deciding between.

## The rendered plan

The current build is published here:

**https://claude.ai/code/artifact/bfaef1f5-6230-4139-8121-e5d700303e54**

All 14 tabs — and the Prototype tab's eight sub-tabs — same markup and
stylesheet the local site uses, and it reads on a phone. It is a snapshot, not
a live view: after `npm run build` the published page is stale until
`site/artifact.html` is republished to that same URL.

## Quick start

```bash
node scripts/collect.mjs --demo   # load a worked example to look around
npm run build                     # generate the site
npm run serve                     # open http://localhost:4173

node scripts/collect.mjs          # then replace the demo with your kitchen
npm run check                     # validate + build + render test
```

Then <http://localhost:4173/viewer/> to spin the parts in 3D. (That path is the
Godot build — see **The 3D viewer** below for how to produce it. Until you
have, <http://localhost:4173/viewer.html> is the old software-rendered one.)

No dependencies. Node 18+.

## What is already decided

These are baked into the cut-list maths. Changing one means changing
`scripts/lib/defaults.mjs`, not just a number in a form.

| | |
|---|---|
| Carcass | Frameless, full overlay |
| Joinery | Every part housed in the sides, every housing 1/4" deep: stopped dados for bottoms and hanging rails (and a centre partition, where a box has one — none currently do); top-edge notches for the base stretchers and the wall/tall tops; a rear rabbet for the 1/2" back. Every housing is open perpendicular to the side's inner face, so a box assembles as a sandwich — nothing slides, nothing has a strict order. No screw in any housing and none in any side face except the two diagonal corners; what holds a housing while the glue cures is a brad through the side face into the part's edge, because no clamp reaches across the box. No pocket holes |
| Door style | Shaker |
| Drawer fronts | Full cabinet width. TOP drawer of every stack is a flat panel in solid hard maple — one board, no frame, no banding; every deeper drawer is a 5-piece shaker. 5 flat against 8 shaker |
| Slides | Undermount soft-close |
| Support | Rear wall ledger, adjustable leg levelers at the front (rehearsed on the prototype facade) |
| Countertop | Maple butcher block, pure tung oil |
| Backsplash | Subcontracted, hard cap |
| Sheet goods | Maple throughout, all unfinished — one 3/4" sheet for boxes, end panels and all-plywood doors, 1/2" for backs and drawer boxes, 1/4" for panels. Interiors are left unfinished by choice |
| Door frames | Hard maple, 4/4 |
| Breaking down | 1/4" of factory edge off **all four** sheet edges; every part cut **1/2" proud on all four sides** and trimmed back to the finished size in a second pass |

**No birch anywhere.** It used to be the backs, the drawer bottoms and — the
problem — the 1/4" shaker panel in the middle of every visible door, sitting
inside a hard maple frame. That is invisible under paint and wrong under stain
or clear, which is the finish the maple frames were chosen for in the first
place. One species costs about $150 more across the job than the birch route
and removes the question.

**Still open:** how the doors are built. Three constructions are priced and
cut-listed against your actual cabinet schedule — hardwood frame with a
plywood panel, all solid hardwood, and all plywood edge-banded. See the
Decisions tab for the real cost and hour deltas, and the Prototype tab for the
sample doors that actually settle it.

## The scripts

| Command | What it does |
|---|---|
| `node scripts/collect.mjs` | Interactive wizard. Saves after every section, so you can stop and resume. |
| `node scripts/collect.mjs --section cabinets` | Re-do one section. `--list` shows the names. |
| `node scripts/collect.mjs --demo` | Write a worked example to `data/kitchen.json`. |
| `npm run validate` | Layout checks. Exits non-zero on errors. |
| `npm run build` | Compute everything, write `site/data.js`. |
| `npm run serve` | Serve the site locally. |
| `npm run test` | Render every tab headlessly to catch template bugs. |
| `npm run export3d` | Write every 3D model to `site/models/` as a GLB plus a metadata sidecar. `npm run build` does this too. |
| `npm run test:3d` | Check every model's geometry against the cut list and STANDARDS, and check the exported GLBs against the solids they came from. |
| `npm run view3d -- --list` | List the 3D models. Give it an id and `--out x.png` to render one. |

### Changing something you already entered

Re-run the section. Any list you have already filled in — walls, appliances,
cabinets, counter runs, backsplash areas, quotes — shows what is recorded and
offers:

```
1) Keep them as they are — move on
2) Change one of them
3) Add another
4) Delete one of them
5) Start over              (discards all of them)
```

Pick **Change one**, pick the entry, and every prompt comes back with the
current value in brackets — press enter through the fields you are not
touching. To fix a wall length:

```bash
node scripts/collect.mjs --section walls
# 2 (change one) -> pick the wall -> enter past id and label
# -> type the new length -> enter through the rest -> 1 (keep)
npm run build
```

Nothing cascades silently. Rename a wall and every cabinet, appliance,
counter run and backsplash area that pointed at it follows. Shorten a wall and
you are told immediately which cabinets now run past the end. Delete a wall
and you are warned about what goes with it. Run `npm run validate` after any
change — the layout checks will tell you what the edit broke.

`data/kitchen.json` is plain JSON, so for a one-number change you can also
edit it directly and run `npm run build`.

### Measurement entry

Every measurement prompt takes shop notation and echoes back what it parsed:

```
24        24.5      24 1/2     24-1/2     1/2      1 3/8
8'        8' 2 1/2"  8ft 2in   102 in     42mm     1067mm
```

### Cabinet shorthand

The cabinet section takes a compact spec so a whole kitchen goes in quickly.
Uppercase `D` is a drawer, lowercase `d` is a door.

```
B36:3D       36" base, three full-width drawers
B33:sink     33" sink base, pair of doors
B33:sinkff   ... with a tilt-out false front above
B24:1D+2d    24" base, one drawer over a pair of doors
W30:2d       30" wall cabinet, pair of doors
T24:2d       24" tall pantry
B30:open     30" open shelf base
B35 1/2:3D   fractions are fine
```

Omit the front and it defaults sensibly: bases get three drawers, wall and
tall cabinets get doors and shelves.

## The 3D viewer

<http://localhost:4173/viewer/>, or the **3D viewer** button in the sidebar.
Drag to spin, shift-drag to pan, wheel to zoom, and a slider pulls the parts
apart. It is a viewer, not CAD: nothing here can be edited, and that is the
point — the geometry comes from the plan, so it cannot disagree with the cut
list.

| Key | |
|---|---|
| `1`–`8` | the eight corner views |
| `F K L R T U` | the six square-on faces |
| `E` | explode / collapse |
| `G` | ghost the selected part — translucent, not hidden |
| `H` | hide it |
| `I` | isolate it |
| `V` | walk camera / orbit camera. In walk, `WASD` moves at eye height and passes through anything; there is nothing to collide with on purpose. |

The part list is **multi-select**, the way a file manager is: click one,
ctrl-click to add or drop one, shift-click for a range. **Isolate** then hides
everything you did not pick and **Ghost rest** makes it translucent — the same
question asked two ways, and the useful form is usually several parts at once,
because what you want to look at is two parts and the housing between them.
`G` and `H` act on the whole selection, taking their direction from the first
part in it so a mixed selection ends up all-on rather than inverted one by one.
The selection is tinted in the 3D view as well as the list.

Grain is drawn only on parts the cut list **pins** it on. On a part marked
`grain: 'any'` — the bottoms, tops, stretchers, rails, slide cleats and toe
kicks, which is most of a carcass — the nester may rotate it, so the viewer
claims no direction and says so.

**Eight perspectives, not 8^3.** A viewing direction has two degrees of
freedom, not three: where the camera sits on a sphere around the part. A
third rotation is roll, which spins the picture without showing you anything
new, so the viewer pins the room's up direction up and varies only azimuth
and elevation. The eight presets are the eight octants — four corners from
above, the same four from below — which is the smallest set that shows every
face of a part at least twice. Six more give the square-on faces, where you
read a dimension rather than a shape. Keys `1`–`8` and `F K L R T U`.

### What you can look at

| | |
|---|---|
| Carcasses | Every base, wall and tall box, assembled or exploded, with each part's housings cut in. The two diagonal corner boxes are butted throughout and are not modelled. |
| Drawer boxes | All 13, locking rabbet at all four corners, grooved bottom. |
| Fronts | Every five-piece shaker front and door, and every flat-panel top drawer. |
| The prototype | The test piece, on its wall: the carcass, the flat drawer front and its box, the five-piece door, the butcher block top, the 48" x 54" stud wall, and all of it assembled. Same modeller as the kitchen — `prototype.cabinet` carries the same `box` and `prototype.parts` are cut-list rows with the same row names, so the piece you build first is drawn by the code that draws the nineteen it rehearses. Its carcass is held to the same cut-list and housing checks. The wall's **two braces are not drawn**: they run about 31° off vertical and `solid.mjs` is axis-aligned boxes by design. Everything the section is actually about — the ledger as a shelf in the kick void, the box back landing on the rock, the feet passing under the box without touching it — is square, and is there. |
| Joints | Nine close-ups: the bottom's stopped dado and rabbeted underside, its notched front corner, a stretcher in its top-edge notch, the back's rear-edge rabbet, a wall rail in its corner notch, the wall back's groove, the drawer's locking rabbet, the bottom tongue crossing that corner, and cope-and-stick. |

Every close-up is the real assembly **cropped**, not a second drawing of the
same joint, so a close-up cannot drift from the cabinet it came out of.

### How it is built

Five modules, all dependency-free, so a drawing can be checked without a
browser:

| File | What it is |
|---|---|
| `scripts/lib/solid.mjs` | Axis-aligned solid modelling. A solid is a list of non-overlapping boxes; every cut on this job is a box taken out of a box. Cancelling coincident opposite faces gives the exact boundary, which is what keeps the line work free of partition lines through the middle of a part. |
| `scripts/lib/parts3d.mjs` | The models. Sizes come from the computed cut list, positions from `STANDARDS` — so changing `dadoDepth` moves the drawing. |
| `scripts/lib/gltf.mjs` | glTF 2.0 export. Every triangle comes out of `solid.mjs`'s own boundary extraction; node extras and a JSON sidecar carry the label, note, explode vector, sheet-face axis, grain axis and size in inches. |
| `scripts/lib/raster.mjs` | The old software renderer: orthographic or perspective camera, z-buffered flat-shaded quads, depth-tested lines for hidden-line removal. Being replaced — see below. |
| `scripts/lib/views3d.mjs` | The eight corner views and the six face views. |

Sheet faces and sawn edges are shaded differently, which is most of what
makes a housing readable: the lighter face is the sheet, the darker one is
the cut.

```bash
npm run view3d -- --list
npm run view3d -- joint-locking-rabbet --out /tmp/joint.png
npm run view3d -- B1-carcass --sheet --out /tmp/eight.png   # all 8 corners
npm run view3d -- WC3-carcass --ex 0.4 --az 40 --el 25 --out /tmp/wc3.png
```

### The move to Godot

The renderer is being replaced by a Godot app ([#1]). **The modeller is not.**
That split is the whole design:

- `solid.mjs` and `parts3d.mjs` **stay in Node**. They are why the drawing of
  the wall back's groove *is* the groove in the cut list, and porting the box
  arithmetic to GDScript would fork 700 lines of joinery rules away from the
  cut list that prices and nests the job.
- `raster.mjs`, `site/viewer.*` and `render3d.mjs` **go**, at the end of phase
  1 — not the start. Until the Godot app is actually running, `viewer.html` is
  still the viewer you open, and `scripts/test-viewer-legacy.mjs` still covers
  it. Delete that file with them.

What Godot gets out of it: per-part transparency with correct sorting, which
is what makes **ghosting** possible — a part at 15% with its edges still at
full strength, so you can see the dado behind the side in front of it. Hiding
was all the software renderer could do. And real materials, which is how
**grain direction** finally gets drawn: the cut list has pinned grain per part
since the beginning (a side's stands up, a drawer-box side's runs with the
depth) and nothing has ever shown it. UVs are exported in inches with u along
the part's grain axis, so `godot/shaders/wood.gdshader` draws a real spacing
on a real board.

`npm run build` writes `site/models/` — one `.glb` and one `.json` per model,
plus `index.json` for the picker. The app loads them **at runtime**, so
rebuilding the plan updates the viewer with no Godot re-export.

To build the app itself you need Godot 4.4 with the web export templates:

```bash
npm run test:godot    # import, then check Godot reads all 65 models
npm run export:web    # write site/viewer/
npm run serve         # then http://localhost:4173/viewer/
```

`npm run test:godot` runs `godot/scripts/check.gd`, which puts every exported
GLB through Godot's own `GLTFDocument` and checks the scene it generates
against the sidecar the app pairs with it — node for node, in order. Node's
`test-gltf.mjs` proves the files are correct glTF; this proves *this engine*
accepts them, which is a different question and the one that matters.

The export is **43 MB on disk, 9.0 MB gzipped**, nearly all of it
`index.wasm`. Gzipped is what a host actually sends.

The export is **single-threaded** (`variant/thread_support=false`). A threaded
build needs `SharedArrayBuffer`, which needs COOP and COEP headers, and GitHub
Pages cannot send custom headers at all. Nothing here needs threads.
`.github/workflows/pages.yml` does all of the above on a push to `main` and
publishes `site/` to Pages; the export itself is never committed, because it is
43 MB a build against a 1.8 MB repo. The marker for a single-threaded build is
that no `*.worker.js` is emitted — `index.js` mentions `SharedArrayBuffer`
either way, because the loader feature-detects it.

Both texture-compression options are **off** in the preset. There is not one
texture in this project, and asking for mobile compression makes the Web
preset demand ETC2/ASTC import in project settings — which fails the export
with a bare "configuration errors" that does not say which.

**Deep links.** Every cabinet heading, front and drawer box on the Cabinets
tab, and every build note that explains a joint, carries a link to
`viewer/?model=<id>`, and the app reads that query at startup. `npm run test`
fails if any of those 65 ids is not in the catalogue, so a link cannot point at
a model the viewer could not open.

**The line work is in.** Every silhouette and every crease — `creases()` in
`solid.mjs`, 13,718 segments across the catalogue — exported as a glTF `LINES`
primitive per part and confirmed to survive Godot's importer, which was the
open question. Without it a **shelf inside a cabinet is invisible**: it is the
same material and colour as the sides around it, flat-shaded and unshadowed, so
its top face and the box interior come out the same tone with no edge between
them. The solid on its own is not a drawing.

The lines are deliberately left out of the ghosting, so a ghosted part is 15%
with its **edges still at full strength** — you can see what is behind it and
still see what it is. `godot/shaders/line.gdshader` nudges each segment 1.5 mm
toward the camera in view space, because the segments lie exactly on the faces
they bound and would otherwise z-fight. View space, not clip space: Godot's
Vulkan renderers are reverse-Z and GL Compatibility is not. If lines shimmer,
raise `nudge`; if they show through parts genuinely in front, lower it.

[#1]: https://github.com/Ryntak94/kitchen-renovation/issues/1

## What the website gives you

- **Elevations** — every wall to scale with the shaker fronts laid out as they
  will be built, dimensioned. Print them for the wall. In a U or L shaped
  room the arms are seen from opposite sides, so a wall can be marked
  `mirrored` and its elevation flips to match what you actually see — the
  stored positions stay measured from the same datum either way.
- **Cabinets** — per-cabinet front layouts, finished front sizes, panel sizes,
  drawer box sizes, hardware.
- **Cut lists** — grouped by material, largest parts first, with tick boxes
  that survive a rebuild. Two sizes per row: **rough**, which is what you mark
  on the sheet, and **finished**, which is what the box is built to.
- **Sheet layouts** — real nesting diagrams with kerf and grain direction, so
  the sheet count is a buy quantity rather than a guess. Every cut runs edge to
  edge, so a layout comes apart the way a sheet actually does: rip it into
  bands, then crosscut the parts out of each band. 1/4" of factory edge comes
  off **all four sides** first, leaving 95-1/2" x 47-1/2" to lay parts in; the
  diagrams mark those four cuts and measure every part from the near trimmed
  corner. Every size on a diagram is a **rough** size — see below.
- **Countertop** — slab purchase plan with offcut reuse, seam placement, and
  the full tung oil schedule with quantities and cure times.
- **Backsplash** — area takeoff, cost breakdown against the cap, the maximum
  tile price per square foot that still fits, and a quote tracker.
- **Costs & shopping** — category breakdown, shop-hours estimate, and a
  tickable shopping list grouped by when you need it.
- **Prototype** — the test piece you build before cutting the
  kitchen, across eight sub-tabs of its own: a 30" base with a pair of doors
  under one full-width drawer,
  carrying a 32" x 24" butcher block top, on a 48" x 54" stud wall
  built to hang it the way the kitchen hangs nineteen. Its own material list,
  cut list, sheet layouts, build order, and the numbers to take off it with a
  tape. The hardwood gets a cutting diagram of its own: what the boards already
  on the rack can cover before anything is bought, then every rip and every
  crosscut on each board, including
  the end trim every position is measured from and any ripped strip that
  carries no part at all because it is the margin. It carries one side-by-side
  comparison, on the doors: panel thickness only, flat back against hollow
  back, in the same opening. The drawer-front comparison is gone as of
  2026-12-28 — its own drawer front is now a flat panel, and a slab has no
  rails to compare. What that gives up is written down on the tab: nothing on
  the piece rehearses the kitchen's eight five-piece drawer fronts or their
  rail-band fixing.
- **Build notes** — an index of the know-how that is not derivable from the
  cut lists: what is actually hard for a first-time woodworker, the two
  parallel tracks the project really runs on, flat-versus-square on the walls,
  what cutting the butcher block actually involves, why the counter joints are
  bolted rather than glued, which faces get oiled, how the top is fastened so
  it can still move, spraying 41 fronts, and which hardware goes on at the
  bench versus after install, the locking rabbet at the drawer-box corners, and
  why the flat top-drawer fronts are solid maple rather than banded ply.
  Fourteen sections, each deep-linkable as
  `#notes/note-<id>`, with a Sources table — the countertop guidance is cited
  to manufacturer installation sheets (Boos, Grothouse, Counter-Form) and the
  movement figures to the USDA Wood Handbook.
- **Decisions** — the three door constructions priced side by side.
- **Build sequence** — phases with real dependencies and a critical path.
- **Issues** — everything the layout checks flagged. Each issue carries jump
  links to the exact cabinet, wall elevation, counter run, or backsplash area
  it concerns, plus the one-line `collect.mjs` command that changes it.

Every tab is deep-linkable as `#tab` or `#tab/anchor` — for example
`#cabinets/cab-B1` or `#elevations/wall-W2` — so you can bookmark or share a
specific cabinet.

The Prototype tab is split into sub-tabs, which adds a middle segment:
`#prototype/<sub>` or `#prototype/<sub>/<anchor>`, as in
`#prototype/material/proto-onhand`. A link written before the split still
works — `#prototype/proto-checks` resolves its anchor to the sub-tab that
owns it and opens there, and `scripts/test-render.mjs` fails if a sub-tab
claims an anchor another one renders.

Tick boxes, recorded decisions, quotes, and the measurements you type into the
prototype check list are stored in your browser's local storage, so they
survive a rebuild. To make them permanent, put them in `data/kitchen.json`.

### On a phone

Below 820px the sidebar folds into a strip across the top — brand and theme
button on one row, the tabs on one horizontally scrolling row under it — and
the sub-tab strip scrolls the same way. Whichever tab is selected is scrolled
into view, so a deep link never opens with its own tab off the right edge.
Cards and panel grids go to one column, tiles to two; a wide table or a
drawing keeps its real width and scrolls inside its own box, because a cut
list squeezed onto a phone is worse than a swipe.

Nothing on any tab makes the page itself scroll sideways. That was checked tab
by tab at 360px by comparing `document.scrollWidth` against the viewport in a
headless browser rather than by eye, and it is not free: it cost a
`min-width: 0` on the nav strip and on the panel cards, a wrap on the jump
links and copyable commands, a `max-width` on the decisions select, and
dropping the gantt bar labels — which every phase repeats in its own heading.
`npm run check` does not cover this; there is no browser in it.

## Layout

```
data/kitchen.json      your measurements — the only file you need to back up
scripts/collect.mjs    the wizard
scripts/build.mjs      kitchen.json -> site/data.js
scripts/validate.mjs   layout checks
scripts/lib/
  defaults.mjs         construction standards and the price catalog
  solid.mjs            axis-aligned solid modelling
  parts3d.mjs          the 3D models, positioned from STANDARDS
  gltf.mjs             glTF 2.0 export for the Godot viewer
  raster.mjs           the old software renderer (being replaced)
  views3d.mjs          the eight corner and six face presets
  cutlist.mjs          carcass, shaker front, and drawer box maths
  nest.mjs             guillotine sheet nesting: kerf, grain, factory-edge trim
  surfaces.mjs         butcher block, tung oil, backsplash
  cost.mjs             estimate and shopping list
  prototype.mjs        the test cabinet, its samples, and its check list
  facade.mjs           the stud wall the test cabinet hangs on
  sequence.mjs         build phases and dependencies
  notes.mjs            build notes, and the planner's known gaps
  validate.mjs         clearance and fit checks
  compute.mjs          ties it together into the site payload
site/                  the generated website (static, works from file://)
site/models/           generated: one GLB + sidecar per 3D model
godot/                 the 3D viewer app (Godot 4, GL Compatibility)
  scripts/app.gd       the viewer: picker, parts, explode, ghost, cameras
  scripts/model_loader.gd  fetches site/models/ at runtime
  shaders/wood.gdshader    sheet face vs sawn edge, and grain direction
  web/shell.html       custom HTML shell; keeps ?model= for the deep links
```

## The prototype

Build one piece before you cut nineteen cabinets. One piece, one construction
— it is a fixed spec, not a question the wizard asks:

```
30" base cabinet, frameless, full overlay
  one 29 7/8" x 6" drawer front, FULL WIDTH, over a pair of doors
  a second 6" drawer front in the other five-piece recipe, built loose
    and never hung: 2 1/4" frame against the fitted one's 1 3/4"
  no centre partition — no fastener anywhere in the carcass
  hardwood maple frames around 1/4" maple plywood panels
  both ends finished, levelers front AND rear
32" x 24" x 1-1/2" maple butcher block top, pure tung oil
48" x 54" freestanding stud wall to hang it on, 1/2" rock, 2x4 ledger
```

Three sheets, a wall to hang it on, and about $526 at the till — the maple is
already in the shop, a 9-ft 1x8 and a 4-ft 1x4 that cover every frame part and
the flat front between them, so the only lumber line is $0. Of that $526,
roughly $432 is actually eaten by the piece;
the rest is offcut the kitchen uses. 24 parts, 18.1 hours. All seven 3/4" parts
nest on a single sheet at 61.2% yield. No sample doors in the other two
constructions: carrying a whole sheet of door ply and a 5/4 board home for one
door each cost $188 and 1 of the 4 sheets, and a construction you have decided
against does not need building. Set `sampleDoors: true` in `PROTOTYPE` if you
change your mind — the tab grows a side-by-side comparison when you do.

Between them those parts cover everything the kitchen will ask of you: the
carcass scheme, the reveals, the five-piece door recipe and the new flat
front beside it, the
undermount drawer maths on a 26 13/16" box against the kitchen's widest at
31 1/4", the two-pass cut on 24 parts before you do it to 461, the bottom
rabbeted flush so the toe kick has no slot along its top, and a practice run at
the tung oil on 5 sq ft instead of 56. It is not one of the kitchen cabinets,
so it is extra spend — what you get for it is the door construction settled
with doors in your hand and a real measurement of how long a cabinet takes you.

Three things it deliberately does not settle. The frames arrive S4S, so
jointing and planing 116 bf of rough stock for the kitchen will still be your
first time. Nothing on it is a five-piece DRAWER front, so the eight the
kitchen builds on its deeper drawers — and the rail-band fixing that goes with
them — get done for the first time on a real cabinet. And the 3/4" sheet is B-2: on this piece the box side *is* the finished
end, with no panel going over it, so the B face goes inward the way every
kitchen box side does — which leaves the two faces the room sees here a grade
below the kitchen's own end panels. Judge the paint on it knowing that.

### The wall facade

Hanging the box on something is the half of it that four levelers never
rehearse. Every base cabinet in the kitchen is carried at the rear by a 2x4
ledger screwed through drywall into studs, and without a wall to try it on the
first time that happens is demo week with nineteen boxes waiting.

So the prototype gets a wall: 48" wide (one sheet of rock, no rip, and two
studs behind a 30" cabinet), 54" tall (36" counter + 18" backsplash gap, which
is floor to where the wall cabinets start), four studs at 16" on centre, 1/2"
rock on the face. Four 12-ft 2x4s, one sheet, three boxes of screws, about
$110 and 3.5 hours.

It carries almost nothing. The cabinet stands on its own front levelers and
only *bears* on the ledger, so what the facade has to be is a reference
surface — flat, plumb, and studs where the screws go. Three things about it are
derived rather than chosen, and each one is a mistake that only shows up after
it is built:

- **The feet run both ways.** A 48" wall on a 3 1/2" plate tips at a shove, and
  feet that only run backwards do nothing about tipping *forward*. Forward is
  available because the box starts 4 1/2" off the floor with its kick set back
  3": a 2x4 on the flat runs under the box inside the toe-kick void, 1 1/2"
  tall in a 4 1/2" gap, and never touches the plane the levelers set. Length is
  what the kick line allows less 1" — 44 1/2", stopping 1" short of the kick
  face. A foot under a leveler would put the counter height out by the
  thickness of a 2x4.
- **The wall stands 1 1/2" off the floor**, because the feet are under the
  bottom plate. The rock stops where the framing stops, which is why it is cut
  52 1/2" and not 54".
- **The ledger is ripped to 3"**, not left at 3 1/2". Full width and its bottom
  edge hangs below the bottom edge of the rock, bridging the gap the feet
  leave — and the one part in this project whose level sets the height of a
  kitchen does not get to pivot on an unsupported edge. 4" structural screws,
  not 3": 1/2" of rock plus 1 1/2" of ledger is 2" gone before the screw
  reaches wood that holds.

Built flat and plumb on purpose, it is also a control. An uneven reveal on the
prototype is the box, because the wall is above suspicion. In the kitchen it is
the other way round, and the only way to tell the two apart is to have met a
wall that was not the problem.

Turn it off with `"prototype": { "facade": { "enabled": false } }`; change the
width, height, stud spacing or screw spec under `PROTOTYPE.facade` in
`scripts/lib/defaults.mjs`. Everything else — stud layout, foot length, brace
angle, rock cut, stick count, the cut plan and the check list — is computed
from those in `scripts/lib/facade.mjs`.

The Prototype tab is eight sub-tabs behind one sidebar entry, because the
whole piece was 177 KB of markup on one page and you only ever want one part
of it at the bench. In order: **The piece**, **Housings & screws**, **The
wall**, **The doors**, **The top**, **Material**, **Cut list**, **Build &
checks**. The wall and the doors drop out of the strip when the data switches
them off. The heaviest sub-tab is 71 KB; the lightest is 2 KB.

Between them they give you:

- A front elevation of the whole piece with the overhangs dimensioned, because
  the overhangs are the part of it that is pure arithmetic.
- A section through the facade with the cabinet on it, and a front view of the
  framing with the cabinet dashed over it. The section is the drawing the whole
  thing turns on: the ledger is a shelf in the kick void rather than a bracket,
  the box back lands on the rock and not on the ledger, and the feet pass under
  the box without touching anything.
- Material list, cut list, and sheet layouts for the piece on its own. Three of
  its lines are materials the kitchen nests 25 sheets of, so the offcuts are
  inventory bought early rather than waste; anything bought *only* for the
  prototype is flagged as such.
- Where the top comes from: the counter plan leaves spare offcuts big enough
  for it, so the block can be free material, but those offcuts do not exist
  until the counters are cut. Both facts are shown rather than one of them.
- The numbers to take off the finished piece with a tape and a square, each
  with its tolerance and why it matters. Type what you measured into the
  Measured column and it tells you how far off you are, to 1/64.
- Its own phase in the build sequence, between the material order and the
  production cutting, because that is where it really sits.

The spec lives in `scripts/lib/defaults.mjs` under `PROTOTYPE` — change the
width, the top, or the front there. `data/kitchen.json` can override it per
project, and `"prototype": { "enabled": false }` turns the tab off:

```json
"prototype": { "cabinet": { "width": 36 }, "top": { "length": 38, "width": 25 } }
```

## Prices

Any price flagged `placeholder: true` in the catalog raises a warning on the
Issues tab until you replace it — right now that is the 1/4" maple plywood,
carried at the price 1/4" birch used to cost. Real 1/4" maple is usually dearer,
so the $224 panel line will move. A material the cut list uses but the catalog
has no price for is an **error**, not a warning: it still gets cut and nested,
but it would contribute $0 to the estimate.

`scripts/lib/notes.mjs` also raises the places this planner is knowingly
incomplete — missing countertop install hardware, oil area that omits the back
edges and the joint faces, joint count that omits the inside corners, seam
placement driven by slab yield rather than by what is under it, and the fact
that no tools appear anywhere in the estimate. Those are **notes, not applied
fixes**: nothing in the cut lists or the totals moves because of them, and each
one says what to change if you want it reflected.

The catalog in `scripts/lib/defaults.mjs` has placeholder prices. Local prices
are what make the estimate worth reading — set them with
`node scripts/collect.mjs --section prices`, which writes overrides into
`data/kitchen.json` so they survive edits to the defaults.

## Rough and finished

Every part is broken out of the stock 1/2" proud on all four sides and brought
back to the finished size in a second pass, so each cut-list row carries two
numbers:

```
ROUGH     what you mark on the sheet. Finished + 1" on each axis.
          The cutting diagrams and the sheet count are drawn at this size,
          because this is the material the sheet actually gives up.
FINISHED  what the box is built to. Every interior, housing, drawer box,
          slide length and appliance slot in this plan is computed from it,
          and none of those numbers moved when the allowance was added.
```

The point is not accuracy — accuracy comes from the second pass. The point is
that the *hard* cut does not have to be the accurate one: a full sheet gets
broken down on sawhorses with a circular saw and a straightedge, and every
finished edge is then cut on a flat, manageable part against a fence. A blown
cut or a chipped veneer costs an eighth off a rough part instead of a part.

The 1/4" factory-edge trim comes off all four sides for the same reason. It
used to come off only the long and short edges that set the diagram's origin,
which left the opposite two as the sheet arrived — fine until the last part out
of a band takes the far edge as its own outside edge. Four edges off leaves
95-1/2" x 47-1/2" of usable sheet, and the only edges in the kitchen are edges
you cut.

**It is not free.** 29 sheets become 33 (about $511), hard maple goes 89 to
116 bf (about $202), and trimming 461 parts at a touch over two minutes each is
about 18 hours — the fifth largest line in the shop-hours estimate and the
newest, so the one most likely to be wrong. The prototype trims 24 parts in a
claimed 1 hour; time that pass separately and the kitchen figure follows.

**One place the allowance cannot be spent afterwards:** a coped rail end and a
sticked stile edge *are* finished faces. So on all 150 frame members the order
is crosscut rough, rip rough, mill to finished on both axes, *then* cope and
stick. The board's own surfaced edge is ripped away by the allowance and
cannot be kept outboard on a stile. The Issues tab says so too.

Set `standards.cutAllowance` to `0` in `data/kitchen.json` to cut every part to
finished size in one pass; the estimate returns to $11,257.20 and 175 hours.
The four-edge trim is independent of it and costs nothing — at zero allowance
the nest absorbs it and the sheet count does not move.

## The construction scheme the cut lists assume

```
sides      3/4" ply, full box height x FULL box depth. Base: rabbeted on the
           rear edge. Wall: grooved 3/4" in from it, plus a corner notch off
           the top rear and the bottom rear for the two rails.
bottom     3/4" ply, housed in a 1/4" stopped dado in each side, its underside
           3/8" UP from the bottom edge of the sides so it bears on the dado's
           lower cheek. Its length is the clear interior PLUS a dado depth
           each end; the clear interior itself never moves, so no drawer box
           or slide changes. Rear edge butts the front face of the back.
top        Dropped into notches cut in the TOP EDGE of each side, 1/4" deep
           x 3/4" down — two 4" stretchers on a base box, one full panel on
           a wall or tall box. Base front and rear list as separate parts at the
           same cut size because their notches differ — the front one runs
           out at the front edge, the rear one runs on into the back's rabbet.
           A wall or tall TOP uses the same notch, run the full depth of
           the side instead of 4" of it: it drops in from above, needs no
           corner notches, and finishes flush with the sides' top edges. It
           is cut to the interior depth, so the inset back takes 3/4" off it
           and off every shelf below it.
back       1/2" ply, and the ONE place base and wall boxes differ.
           BASE: in a 1/2" x 1/4" rabbet down the rear edge of each side,
           finishing flush with them, so the whole rear plane meets the wall.
           WALL: in a 1/2" x 1/4" GROOVE 3/4" forward of the rear edge, with
           two rails in the pocket behind it. A groove grips both faces, so it
           cannot be pulled out rearward and takes no fastener on its side
           edges. The sides run past it
           and are the edge to scribe. The two diagonal corner boxes are butted
           throughout and keep an applied back.
nailer     3/4" ply hanging rail, housed in the sides on every box — the load
           from the shelves and the bottom lands in the sides, so the sides
           must hang off the part that is bolted to the wall, never off glue.
           BASE: one rail INSIDE, under the flat rear stretcher, hard against
           the back. WALL: two rails BEHIND the back in the pocket, each a
           3/4" x 3 1/2" corner notch off the side, rear faces flush with the
           sides' rear edges so the rail is what lands on the wall. Nothing
           protrudes into a wall box. Note what this does NOT change: every
           wall screw is driven from inside, so it passes through the back and
           THEN the rail, the same 1-3/4" it passed through when the rail was
           in front of the back.
           The base rail's job is the back's TOP GLUE LINE, not mounting: it
           turns a 3/4" edge joint into a 3 1/2" face joint. It sits under the
           rear stretcher, never instead of it — the stretcher is the figure-8
           clip landing and the rear bearing for the butcher block, and a 3/4"
           edge takes neither. It shows inside as a 3 1/2" ledge, which under
           a counter costs nothing.
           Wall boxes get two because, with the back held 3/4" off the wall,
           a low screw would have a void behind it. The bottom rail gives that
           fixing something solid and closes the pocket. It carries nothing —
           a loaded box pulls at its bottom edge with about 18 lb.
housings   ALL of them 1/4" deep: one cutter setting for the whole kitchen,
           three fence settings. Stopped dados die 1/2" short of each side's
           FRONT edge so no notch shows under the iron-on banding, and every
           housed part that reaches the front is notched 1/4" x 1/2" off both
           front corners. Top-edge notches and the rear rabbet are through
           cuts and need neither, and neither do the wall rails' corner
           notches. Cut every dado WIDTH off a calipered sheet,
           never off 3/4": a housing works by locating and bearing, and slop
           in it gives that back. Do not rely on glue in one — the part's own
           faces are raw ply too, so the glue line is real — but the
           housing is the half you can inspect, so design to it.
mounting   BASE boxes REST on the rear ledger — nothing is fastened to it; the
           sides' bottom edges bear on it and the levelers carry the front.
           Two screws per box through the back into a stud is the only wall
           fixing, and it works because the rabbet brought the back out flush.
           WALL boxes hang from the top rail, 2 per stud at 16" centres, plus
           2 low through the bottom rail. Both go through 1/2" back + 3/4"
           rail + 1/2" rock = 1-3/4", so a 2-1/2" screw leaves only 3/4" of
           bite and a 3" leaves 1-1/4". Use the 3" on wall boxes.
fasteners  #8 x 1-5/8" through the side face into the two diagonal corners, 1" 18-ga brads on every back — all four edges on a
           base box, where a screw could only ever land in two of them; two
           runs into the rails on a wall box, whose side edges are buried in
           a groove and get glue alone — #8 x 1-1/4" for
           panels, ganging and cleats, #10 x 2-1/2" to the ledger and the
           studs. Counted off the joint count, not per cabinet, and listed on
           the Cut lists tab with what covers each head.
cleats     3/4" ply pairs carrying the undermount slides for every drawer
           above the lowest one, which mounts to the cabinet bottom
drawers    1/2" ply boxes, LOCKING RABBET at all four corners. The sides run
           the full box depth and their ends are the box's front and rear
           faces; a 1/4" x 1/4" dado crosses the inner face of each side near
           each end, its far shoulder one calipered sheet thickness back from
           the end, leaving ~1/4" of side as the lip. The front and the back
           are rabbeted at each end on their OUTER face down to a 1/4" tongue
           at the inner face, so their length is the clear interior PLUS a
           tongue each end. The lip fills the rabbet and the front finishes
           flush with the side's end. Pull the front and the tongue bears on
           the lip. The dado's width is the cutter and the tongue is rabbeted
           to fit — only the dado's POSITION comes off a calipered sheet.
```

### Grain direction

Parts the eye lands on have their grain pinned; parts nobody sees are left free
so the nester can rotate them. On the 1/2" sheet all four drawer-box parts run
**grain horizontal** so an assembled box reads as one band — a side rotated 90
degrees to save a few square inches is obvious the first time you open it. The
drawer bottom instead runs grain the **long way** across the panel, which on a
wide drawer is side to side, because that is the span it has to resist. Cabinet
backs run grain horizontal too, except where the box is taller than a sheet is
wide: an 84" pantry back has to run the long way on the sheet, so its grain
stands up whether you like it or not, and the cut list says so on that part.

Pinning grain used to make the nest *better*, not worse: before the 1/2" cut
allowance existed, 1/2" maple went from 10 sheets at 77% with free rotation to
9 at 85.5% with the grain pinned, because rotation frees the packer to make
greedy choices that strand the band a part sits in. That argument no longer
has anything to prove — with every part 1" bigger on each axis the 1/2" sheet
nests at 10 sheets and 83.2% either way, and rotation buys nothing. The pins
stay for the reason they were really wanted: an assembled drawer box reads as
one band, and a shelf resists its span.

Drawer boxes follow the undermount formula exactly: box width is the cabinet
interior minus 42 mm, and box depth equals the nominal slide length — not
approximately, exactly. The locking rabbet at the corners does not touch
either figure: the tongues go into the sides, so the only part it lengthens is
the front and the back, by 1/4" at each end. A 14 1/16" box front/back is cut
at 13 9/16" rather than 13 1/16".

Bottoms are 1/2" ply, rabbeted all round on their **top** face to a 1/4"
tongue. The tongue sits in the same 1/4" groove a 1/4" bottom would, 1/2" up
from the bottom edge, so the groove setup and the slide clearance are
unchanged while the panel itself is full thickness in the field — the widest
box on the job is 31-1/4" and a 1/4" bottom flexes at that span. Rabbet the top
face, not the underside: undermount hardware is referenced off the underside of
the bottom, and a panel rabbeted the wrong way hangs 1/4" into the slide.
Set `drawerBottomThickness` back to `0.25` in `defaults.mjs` to drop the
rabbet and the extra $88.

The 42 mm is a clearance, not an allowance, so the width is rounded **down** to
the nearest 1/16 rather than to the nearest. A box a hair narrow still runs; a
box a hair wide will not drop onto the slides. The Prototype tab shows the
exact decimal next to the cut-list figure so you can see which way it went.
