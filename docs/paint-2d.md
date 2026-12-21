# Paint 2D

Use [the browser-safe drawing API](../control/lib/graph/paint-2d/index.js) for a sketch pad,
a fixed illustration, a game texture or an offline bake. It imports no publication
code. The vector sketch renderer and the brush share rBrush envelope geometry.
Normal vector sketches retain their existing rendering. Use the paint API when
pigment needs to persist.

## From a recipe

Save this as drawing.json and run the following commands from control.

```json
{
  "brush": { "seed": 38, "count": 28, "capacity": 24000 },
  "paper": { "stock": "laid", "wear": 0.25, "seed": 38 },
  "ink": { "medium": "carbon", "exposure": 0.1 },
  "commands": [
    { "points": [[25,40],[100,33],[210,45],[333,34],[420,40]], "width": 26, "pressure": 0.8 },
    { "points": [[25,100],[100,93],[210,105],[333,94],[420,100]] },
    { "dip": 0.5 },
    { "points": [[100,180],[120,240],[168,260]], "profile": "calligraphy" }
  ]
}
```

```sh
node scripts/paint-2d.mjs drawing.json drawing.png brush.json
node scripts/brush-study/build.mjs Brush-Reservoir.html
```

The CLI writes a PNG and optionally a final brush checkpoint. The second command
builds an offline comparison and drawing pad. The pad uses carbon on laid rag.
Save a session to capture the starting brush, paper, medium and ordered commands.
Open the session to replay it. Load landscape opens the North Reach example.
The recipe renderer supports all six stocks and eight media in
[materials.js](../control/lib/graph/paint-2d/materials.js).

## From a host

- `newBrush({ seed, count, capacity })` starts charged. Each of 1–128 tips gets
  a deterministic share of total capacity (default 32000 pigment units).
- `dragBrush(brush, surface, stroke)` returns a new JSON-safe state, a Float64
  deposit and the amount spent. A surface takes w, h and optional relief and
  pore capacity arrays. Provide `{target}` as a fourth argument to accumulate
  into an existing Float64Array. This is the only caller-owned buffer mutated.
- `dipBrush(state, fraction)` fills that fraction of the empty space in each
  tip. A full dip restores the original charge. `brushLevel(state)` reports
  remaining mass, capacity and the number of charged tips.
- `paint2D(recipe)` returns the final brush state, accumulated deposit, dimensions
  and RGB pixels. `finishPainting(surface, deposit, ink)` applies wet transport,
  absorption and exposure once, without consuming any pigment from the brush.
  Keep the original state plus commands for undo or exact replay. A checkpoint
  alone continues the brush onto a fresh sheet. A full session also restores
  existing marks.
- Node hosts can import `bakePainting` from `paint-2d/bake.js`. Lore Book calls
  this same adapter for a block `{ painting: recipe, caption: 'The crossing' }`.
  The PNG is embedded intact and carries its own paper. Keep authoring data in
  the original recipe.

The pen follows paired edges sampled from the rBrush envelope. The lateral
position of each tip is fixed along the ribbon. Travel, width, pressure and
local relief and capacity determine the requested transfer. The tip can only
release what remains. Leaving the sheet costs nothing. No stroke counter,
dryness preset or opacity ramp governs exhaustion. The shared-pigment control
redistributes the same amount at each step across contacting tips and preserves
the debit history. It isolates where the pigment lands.

## Scope

The recipe represents one 448 × 608 wet layer and up to 256 commands. Positions
use sample coordinates. Width is in samples and pressure ranges from 0 to 1.
Capacity and consumption depend on this scale. Each stroke accepts a seed and
one of ink-pen, brush-pen, dry-brush, marker or calligraphy. Only the ordinary
brush-pen profile is used for the depletion experiment. The study uses the
same translated gesture over successive rows, so each row touches different
paper. Compare across columns on the same row. Coverage counts cells above
0.05 deposited units before transport relative to the fresh column.
These are artistic transfer rules. The model has no solvent evaporation while
idle, exchange between tips, mixed-colour reservoirs or physical bristle bending.

## Form, then light

The paint above holds its light in its colour: every mark is a colour somebody chose.
[form.js](../control/lib/graph/paint-2d/form.js) and
[light.js](../control/lib/graph/paint-2d/light.js) are the other way round. A mark says what
a thing is, and one light decides what it looks like. Nothing in a form plate is a colour as seen.

```js
const S = newScene({ w: 1200, h: 750, horizon: 470, eye: 2.6 });
S.ground({ albedo: '#b3694a' });
const butte = S.stand(outline, { albedo: '#a8523a', distance: 2600, round: .85, bevel: 70, name: 'butte' });
S.face(butte, slope, { facing: { az: 68, tilt: 8 } });
S.water(bank, { albedo: '#22303a' });
const picture = resolveLight(S, { at: [760, 396] });      // or { az, el }
```

| Mark | What it states |
| --- | --- |
| `ground`, `water` | the plane the eye stands on; distance follows from height in the picture |
| `stand` | a thing at one distance: from its foot, or said. `round` swells a flat shape into a form |
| `face` | a plane within a standing thing, turned by `az` about the vertical and `tilt` to the sky |
| `mark` | a change of matter only: a stratum, a stain |
| `glow` | something that is light: a moon, a star, a window |

A light is where the source stands (`at` in the picture, or `az` and `el`), its `power` and the
air's `turbidity`. The rest follows: the sun's colour and the sky's from the sun's height, a
face lit by how it turns, a shadow where something stands between a point and the sun, the sky
and the lit ground filling what the sun misses, distance fading into the sky behind it, water
mirroring what is above the horizon. `key` or `exposure` is the eye's choice and is the only
thing set per light. The same plate under another light changes no mark.

`node scripts/light-study/render.mjs OUT` from control renders one desert plate under the lights
in its `LIGHTS` table and prints a reading for each: the lit and shaded value of every named
thing, how much of it the sun reaches, and the picture's share of dark, middle and light. That
reading is the machine gate. Whether the picture is good is for a person looking at it.

It runs in Node with no browser and gives the same bytes on a repeat run. The coefficients are
art-directed on physical shapes, not a measured atmosphere. Limits: a drawn thing is a flat
card, turned to the light to cast its shadow; shadows fall on ground and water, on another
thing only as a card; one light, no light bounced between standing things; edges are hard.
A solid (below) is not a card and has none of the card's limits.

## Solids on the plate

A drawn shape guesses which way it faces. A solid knows. mojulo's 3D primitives are distance
fields ([field-terms.js](../control/lib/graph/polygonizer/field-terms.js): a sphere, a box, a
capsule, a round cone, a lathe, an extrude, a sweep, and the ways of joining and cutting them),
and [solid.js](../control/lib/graph/paint-2d/solid.js) stands one on the plate's ground:

```js
const church = standSolid(S, [
  { id: 'nave', op: 'add', shape: { kind: 'box', center: [0, -4, 3.25], size: [8, 16, 6.5], round: .35 } },
  { id: 'buttress', op: 'add', blend: .5, shape: { kind: 'roundCone', a: [4.3, 6.3, .2], b: [4.2, 5.5, 5.4], ra: 2, rb: .85 } },
  { id: 'door', op: 'subtract', shape: { kind: 'box', center: [0, 5.2, 1.55], size: [1.9, .7, 3.1] } },
], { at: [4.2, 36], turn: 38, albedo: '#c79f7b', matters: { door: '#4a3626' }, name: 'church' });
```

The terms are the recipe a `mint_solid` field takes, in metres, in the solid's own space (x and y
on the floor, z up, its front towards +y). `at` is where it stands (across, and away from the
eye), `turn` swings it about the vertical, `size` scales it, `lift` raises it. The plate's eye
walks each ray until the field says it has arrived, and writes what it finds into the same plate
a drawn shape fills: the true face (the way the field grows), the true distance, and the named
part it landed on. A part may have its own matter (`matters`). Nothing is turned into polygons.
Drawn shapes and solids share a plate: the nearer covers the farther, whichever was made first.

The field also answers the light. What stands between a point and the sun is one more walk
towards the sun, and because a distance field knows how nearly a ray grazed what it passed, one
ray gives a shadow that is sharp at the caster's foot and soft far from it. How much sky a point
sees is read a short way out along its face, so the foot of a wall, a corner and a doorway are
darker than the open. A solid shades itself, other solids, drawn shapes and the ground.

`care` (1 by default) shortens the walk's steps for a field that is only a bound, such as a
displaced one. A plate with no solid on it resolves to the same bytes as before. Limits: a solid
must stand wholly in front of the eye; light is still not bounced from one thing to another; a
plate of many terms takes seconds to trace, and each light a few more.

## Meshes on the plate

Most of what mojulo makes is not a distance field but a face list: an animal, a figure, a plant,
a chair, each a run of flat faces (`{ corners, group, outNormal, doubleSided, fill }`, in metres,
z up, its front towards +y). [mesh.js](../control/lib/graph/paint-2d/mesh.js) reads one onto the
plate by the words a solid takes:

```js
import { animalWorldFaces } from '../polygonizer/figure-render.js';
import { ZOO_BUILDS } from '../polygonizer/figure-animal-build.js';

const horse = standFaces(S, animalWorldFaces(ZOO_BUILDS.horse).faces,
  { at: [6.6, 18], turn: -70, albedo: '#7a4d2e', fills: 'piece', name: 'horse' });
```

| What | How a mesh says it |
| --- | --- |
| The form | Corners that share a place are welded, and every face is drawn to the plate's own samples, the nearer covering the farther, among solids and drawn shapes alike. Faces that meet at less than `crease` degrees are one rounded surface, so a body of flat faces turns smoothly in the light; a sharper meeting stays an edge. The plate also keeps how each flat face truly lies, which is what the drawing asks when it looks for an outline. A face seen from behind shows its other side, so the open end of a shell is not a hole. |
| The matter | `albedo` for the whole, `matters` for a `group` by name (a group is a named part, as a solid's is). A face list is often written already coloured: `fills: true` takes each face's `fill`, and `fills: 'piece'` gives each joined piece (a body, a hoof, a lock of a mane) one matter, that of its best-lit faces, which is the way to read a list that was written already lit. |
| The light | A mesh cannot say how far a point stands from it, so a stand-in is read from it once: a grid of distances to its faces (`cells` along its longest side). The stand-in answers the light as a solid does, so a mesh casts on itself, on solids and on the ground, solids cast on it, and a nook beside it is darker. |
| The hand | A hand restates a mesh as it restates a solid: the same proportions carried by its points, a named group too thin for the tool left out, its faces cut to the hand's planes. A placing with `faces` is arranged with the rest ([Arrangement](#arrangement)). |

A plate with no mesh on it resolves to the same bytes as before. Limits: the stand-in is a skin
about a cell thick and not a body, so a part much thinner than a cell casts fatter than it is and
shadow detail finer than a cell is lost; `fills: 'piece'` reads matter from a lit colour, which is
a guess; a mesh must stand wholly in front of the eye; nothing here poses a figure, the list is
read as it is given.

## Sand on the plate

A polygon states a shape somebody drew. [sand.js](../control/lib/graph/paint-2d/sand.js) states
what no outline can, with the rule of the digital sand page
(`control/scripts/webgpu-geocube/sand.html`): a pool of grains is a budget that never grows, a
grain has a seat, and its place, size, facing and matter follow from the seat. Grains are form,
so the light decides what each one looks like and a relight changes none of them.

| Call | What the grains do |
| --- | --- |
| `seatSand(scene, { n, size, sheds })` | lie on the ground at world size, so grit is thick near the eye and thins to tone with distance; a share lies as rubble at the feet of the things in `sheds`, in their matter |
| `wearFace(scene, thing, { n, beds })` | run down a standing thing's face, each keeping to the deepest way below it and cutting as it goes, more through a soft bed than a hard one; the ways join into gullies, hard beds stand proud as ledges, and what was cut heaps at the foot no steeper than it can lie |

| `coatSand(scene, thing, { n, size, run, relief, vary })` | lie on a solid's or a mesh's own surface at world size, each a rimless lump in the surface's plane, so it is foreshortened where the face turns away; `run` draws each out down the face (a streak where rain ran down adobe, a hair of a coat). A grain turns the facing and the matter from what the thing was before any sand, so a named part keeps its matter and overlapping grains do not add up |

Nothing in a worn face is placed: a gully is where the grains went. Call all three after everything
standing is on the plate. The light study's plate takes `sand: false` to leave them out.

Limits: a grain turns the surface and its matter but does not move the outline or throw its own
shadow; and the wear is on the face a thing shows, not through its depth.

A plate of solids and meshes is a base sketch: flat faces, a rough stand-in for shadow, ground
with nothing lying on it. `control/scripts/light-study/sanded.mjs` covers it and carries it up
in size. The mission is read again on a sheet twice as large (a recipe is drawn again, never
enlarged), the far rock is worn, the ground seated with grit and rubble, the church, wall and
oven coated in lumped and rain-run plaster and the horse in hair on that plate, and the lit picture is brushed and then covered by the scored pool below. It writes the bare sketch,
the sanded plate lit, and the painted picture, for each light.

### The pool moved by score

`fitSand({ w, h, target, canvas, n })` is the other half of the sand page's rule, for paint. The
painting is scored a tile at a time against the motif. Tiles that match badly are given more of
the pool, so smaller grains; tiles that match well give theirs up; the pool never grows. A
grain's seat gives the rest: its colour is the motif's there, it lies along whatever runs through
its seat and is round where nothing does, and its size is the room its tile's share leaves it.

Three things keep it a painting and not a copy:

- Only a particular counts. A place is weighed by how much the motif itself varies there, so a
  flat passage painted in broken colour scores as right and gets no sand. Near enough is right
  too: under `slack` a place lacks nothing, however idle the pool is.
- A grain is laid only if the picture is nearer the motif with it than without. One too big for
  what it sits on is tried at half the size, then withheld. The pool is a budget, not a quota.
- The seating kept is the best one found, and the rounds end when a re-seating no longer helps.

`paintPicture(scene, picture, { sand: { n } })` runs it after the brush. The light study prints
the score for the strokes alone, for the even seating and for each re-seating, and writes
`<light>-pool.png`: the grains laid in each tile. The same plate sends its pool to different
places under different lights. Limits: scored against the lit motif alone, the sand can only
recover what the plate already holds (the next section gives it a photograph); the score is
colour distance a place at a time, with no sense of what matters in the picture.

The painter masses the motif, and massing quiets everything inside a shape, the grain of a wall
with the rest. `sand: { n, keep }` scores the pool against the motif's masses bearing the lit
picture's own fine detail (what lies finer than a brush), `keep` of it: at 1 the sand states the
plate's grain at the strength the plate stated it, and the brush still decides the big shapes.
Unsaid, the pool is scored against the massed motif as before. The sand study
(`sanded.mjs <out> [light] [sheet] [keep]`) keeps all of it unless told otherwise.

## A photograph beside the plate

A plate is built from what somebody understood: a few masses, a ground, a light. What it lacks is
what nobody would think to state: where this rock is jointed, how these blades cross. A
photograph has exactly that, and [photo.js](../control/lib/graph/paint-2d/photo.js) lets the sand
be scored against it. The order is the sand-photo page's
(`control/scripts/webgpu-geocube/sand-photo.html`): construction first, the photograph second.

| Step | Call | What the photograph gives |
| --- | --- | --- |
| Outlines | `skyline(photo)`, `cutOut(photo, box, { greener, darker })` | where the sky ends over each column; a near plant's shape, keyed by how its colour differs from the ground |
| Light | `fitLight(build, photo)` | the sun's place and the eye's key under which the plate's masses stand nearest the photograph's, searched on a small plate |
| Matter | `fitMatter(scene, picture, photo)` | each thing's colour, scaled until its lit mass matches the photograph's |
| Particulars | `particulars(photo, owner)` | the photograph over its own blur, the blur kept inside each thing: a ratio, 1 where a place is as its surroundings, below 1 in a crack |

`paintPicture(scene, picture, { sand: { n, particulars } })` then scores the pool against the
massed motif times that ratio (`bear`). So the masses, the values and the edges stay the plate's
and the light's, and only the particulars are the photograph's. The ratio fades to 1 at a
thing's edge, in the sky and on water, and in any box the reading leaves out, so an outline is
never traced from the photograph twice and a parked car stays out of the picture.

### Lit by another sun

Particulars are a picture under one sun. Carried as they are to another light, a rib keeps its
bright side where the photograph's sun put it. So before the plate is lit again they are read
for what made them, `readRelief(scene, picture, ratio, light)`:

| Part | How it is told | Under another sun |
| --- | --- | --- |
| Matter | the ratio's colour; all of it where the photograph's sun did not fall; and whatever the relief leaves unexplained | stays |
| Cavity | a dark gap narrower than `gap`, dark against both its sides: a joint, the space between blades | stays dark |
| Height | where the sun fell, brighter is turned to it, so the slope along the sun's way is known and summed into a height | raised on the plate and lit |

The depth of each thing's relief is fitted: the plate is raised, lit by the photograph's own sun
and held against that thing's particulars (`things` gives each its `depth` and how well it
`agrees`). A thing whose relief does not give its particulars back is not read as relief, and
neither is a surface the sun met nearly square on. `relight(scene, relief, light, eye)` raises
the height on the plate's normals (`emboss`), lights it, takes it down and returns the plain
picture with the particulars as the new light makes them. Lit again by the photograph's own sun
the three parts give the particulars back whole, which the study prints.

A sun tells the slope along its own way and nothing across it. Across it the reading is a
painter's: what is broadly darker lies deeper (`deep`). That is an assumption, and it is what
gives a cliff photographed under a high sun its ribs when the sun is brought round to the side.

`node scripts/light-study/photo.mjs <photograph> <reading.json> <out-dir>` (from `control/`) runs
it: the photograph, the fitted plate, the painting three ways (brush alone, sand scored against
the plate, sand scored against the photograph), the pool maps, the relief and cavity read from
it, and three relightings, each beside the same light with the particulars left unread. A reading
(`scripts/light-study/readings/`) is the understanding, in the photograph's pixels: the horizon,
the eye, the ground, and each thing with its distance and how it takes its outline (`points`
drawn, a `span` of the skyline, or a `cut` by colour). The photograph itself is not kept in the
repository; the reading names its source.

Limits, as seen in the study:

- Somebody still reads the photograph into a plate. The fit finds the light and the matter, not
  the things.
- The relief is a reading, not a survey. Lit by the photograph's own sun it accounts for about
  half of what the rock and the ground show; the rest stays as matter, right or wrong. Slopes
  across the photograph's sun are assumed, not told. Relief leans normals and casts no shadow.
- Plants are not read as relief: their blades keep the photograph's light under any sun.
- Under a low sun the near ground is busy: every twig's shadow was read as a slope.
- The light fit is coarse and the sky is not scored, so the fitted sky is the model's, not the
  photograph's; a small change to the reading can move the sun and the key it finds.
- One flat ground. Slopes at a butte's foot are faces somebody guessed, and under a low side
  light they read as guessed.

## A score learned from photographs

A photograph beside a plate is an answer for that plate alone: somebody has to read it into a
plate, and its detail is one place's. [score.js](../control/lib/graph/paint-2d/score.js) uses
photographs the other way, as lessons. What is taken from them is how a matter looks at each
scale, and the plate that is given the detail need never have been photographed.

This is the shape of the early diffusion models, at the size of a table. A photograph is halved
and halved again; each level over the one above it is a band, the particulars of that scale;
patches of each band are kept with the patch of the band above that they sat on. Asked for
particulars, the score runs coarse to fine from a plate that has none: at each place the kept
patches are weighed by how well they fit the band above and the neighbours already laid, and the
seeded dice draw one of the best. Weighing every example by its fit is what a denoiser trained
on a finite set comes to when it sees only a small window; there is no network, and one seed
repeats.

The plate conditions it twice, with what a plate already knows:

- A word for each thing's matter (`kinds(owner)`): a lesson is a photograph of one word. Tell
  the ground another word and the same plate is given that word's grain instead; a thing with no
  word is given none.
- Its size in the world. Each band is filed by the metres one of its samples spans, and a thing's
  distance says which bands apply. So the ground's detail fines out towards the horizon, and a
  thing nearer or farther than any lesson of its word is left plain (`stretch` octaves of grace,
  and a scale with fewer than `few` patches counts as untaught).

| Call | What it does |
| --- | --- |
| `learn(score, photo, { word, scale, mask })` | one lesson: `scale` is metres a sample (one number, or one a sample from a plate's distances); `mask` marks the samples that are the word |
| `packScore(score)`, `readScore(bytes)` | the score as bytes and back |
| `imagine(score, scene, picture, { kinds, seed })` | particulars for the plate, as `particulars` gives a photograph's |
| `readHollows(picture, ratio)` | their hollows and height with no sun known, for `relight` |

`node scripts/light-study/learn.mjs scripts/light-study/lessons.json <photograph-dir> <out.score>`
(from `control/`) learns a score. `lessons.json` names each photograph's source, its word and its
size; a lesson with a `reading` takes words and distances from that reading's plate. Neither the
photographs nor the score are kept in the repository. `node scripts/light-study/render.mjs
<out-dir> all <out.score>` then imagines particulars for the mesa plate once and lights them
under each light (`<light>-learned.png`, and `<light>-imagined.png` for the motif before paint);
`bare` leaves the plate's own grains out so the score is seen alone.

Limits, as seen in the study:

- It knows only its lessons, and there are few. Sand on the ground reads as sand; rock a few
  kilometres off gains grain and the hint of joints, far short of what one photograph of that
  rock gives, because the lessons at that scale are a small hazy part of one picture.
- It imagines texture, not structure. A patch sees eight samples; nothing places a crack where
  the form wants one, as the plate's own worn gullies do. Told `playa`, the ground changes grain
  but does not come out as cracked mud: the cracks are wider than a patch.
- The sizes in the lessons file are estimates by eye. An octave out is within `stretch`.
- The lessons carry their own suns. Read for hollows and height the imagined detail answers a
  new light, but that reading is an assumption (see above).

## The painter

The lit plate is a motif, not a painting. [painter.js](../control/lib/graph/paint-2d/painter.js)
paints it: `paintPicture(scene, picture, { seed })` lays brush strokes on a toned ground and
returns the picture, the stroke count and the paint's height. Light here is what a painter does
about it, not a measure of it:

| Decision | What the painter does |
| --- | --- |
| Massing | each thing's lit side and shaded side are drawn towards one value each (`MASSING`) |
| Quiet shadow | every shadow leans towards one shadow colour, and is laid thin |
| Broken colour | a stroke is a few ribbons a shade apart; the lights vary more than the shadows |
| Wet into wet | a stroke takes up some of the paint it crosses |
| Lost and found | a stroke ends where the colour changes by more than its `stop`; a smaller change is painted through |
| Big to small | each brush in `LAYERS` is picked up only where the canvas still stands off the motif |
| Cutting in | the brush is set down inside its colour, so its side meets the edge |
| Dark to light | each layer works from its darks to its lights; the few accents go on last, loaded |
| Body | paint in the light stands up, and its ridges catch a little of the room's light |

Every stroke is a real brush from [reservoir.js](../control/lib/graph/paint-2d/reservoir.js): it
holds a finite charge, runs dry and catches on the ground's tooth. The seed is the hand: one seed
gives the same bytes, another gives another painting of the same motif. The light study writes
`<light>-painted.png` beside each lit plate.

What is measured: the painting nears the motif, a lit side stays apart from its shaded side, and
light paint is thicker than shadow paint. Whether it reads as painted is for a person looking.
Limits: one painter's habits (direct painting, dark to light), no glazing or scumbling, no
palette knife. Thin things are drawn with a liner where the picture still asks for them, and
the finest particulars are left to the sand above.

### Directing emphasis without image input

Pick a visible stander by unique name or numeric id from `scene.standers`. Hold the
plate and seed fixed. Decide what the subject should do against its neighbours
before picking a treatment. For example, try a cool silhouette against sky.

```js
import { readEmphasis } from './lib/graph/paint-2d/emphasis.js';

for (const emphasis of [null, { subject: 'spire', lift: -.8, warmth: -.55, quiet: .45 }]) {
  const painting = paintPicture(scene, picture, { seed: 5, emphasis });
  console.log(['spire', 'butte'].map(name => readEmphasis(scene, picture, painting, name)));
}
```

All three controls default to zero. Positive `lift` lightens the subject and negative
darkens it. Positive `warmth` moves toward orange and negative toward blue. Both run
from −1 to 1. Raising `quiet` from 0 to 1 compresses the rest of the scene toward
its mean lightness and reduces its chroma. These choices change the massed motif
before the brush moves. They leave the scene, lighting and cast shadows in place.
Colour may clip at extremes and brush strokes can cross an outline.

Read the finished RGB against the original visible outline. `deltaL` is mean
OKLab lightness inside minus outside. For a silhouette seek a negative value
and stronger `separation` (mean OKLab distance across the edge) than nearby
competitors. For a glow try a warm lift. If the subject disappears into bright sky,
compare a darker take. A colour difference can survive even when lightness matches.
`pixels` counts visible pixels and `pairs` counts valid crossings. Thin or hidden
forms may yield zero pairs and null measurements. These numbers cannot predict
where a person looks or whether a painting works.

From control run `node scripts/light-study/emphasis.mjs /tmp/mesa` for four PNGs
and one JSON line per take. The study uses a single sample per pixel without sand.

## By the numbers

A printed kit is a drawing with a number in every shape. [numbers.js](../control/lib/graph/paint-2d/numbers.js)
reads both off the plate and its light, never off a finished picture:

| Call | What it gives |
| --- | --- |
| `drawLines(scene)` | the drawing: an outline where one thing stands in front of another or of itself, a feature where a face turns sharply or one named part meets the next |
| `numberPicture(scene, picture, { paints, step, apart, least })` | the numbers: which pot each sample takes, the pots, the shapes and where a numeral sits in each |
| `numberSheet(numbers)` | the sheet as printed: the drawing, the numerals and the pots below |
| `flatPicture(numbers)` | every shape filled flat from its pot |

The drawing is the plate's alone. An outline inside a solid is found by asking whether the next
sample lies on this sample's face: if it stands off by more than `jump` of its distance, the two
are different surfaces. A smooth form has no line inside it; a box has its corners. The lines do
not change with the light.

The numbers are the light's. Each thing's lit side and shadow side is cut into steps of value
(`step`, in OKLab lightness) and each step is one mix. The nearest mixes are stirred together
until the kit holds no more than `paints` pots and no two could be mistaken (`apart`), so a colour
that falls in two places is mixed once. A shape under `least` samples joins the neighbour it
borders most. Pot 1 is the lightest. Another light gives other numbers on the same drawing.

### Styles

A style is a hand and a medium: how many pots it allows itself, and what it does inside a shape
and at its edge. [styles.js](../control/lib/graph/paint-2d/styles.js) keeps them as rows of
`STYLES`, and `paintByNumbers(scene, picture, { style, seed })` numbers the plate for a style and
fills it.

| Style | What it does with a numbered shape |
| --- | --- |
| `kit` | fills it flat from its pot, strokes all one way, a little over or under the printed line, which shows through |
| `wash` | glazes it on white paper: steps of value run together within a passage, pigment gathers at the passage's drying edge and in the paper's hollows, the lightest lights are left as paper, the pencil shows |
| `oil` | hands the flat fill to the painter above as its motif |
| `ink` | leaves it white or hatches it: more sets of lines, closer together, for a darker pot, each set running round the form |
| `block` | prints it as one of a few flat blocks, each a little out of register, under a sky wiped from full ink to almost none, with a key block of the drawing printed last |

Every style is given the same things: the numbers, a sheet with a tooth, and for each shape the
way a mark runs in it (round the form where it turns, flat along the ground, down a wall). A new
style is a row with a `lay` of its own. One seed repeats; another fills the same sheet differently.

### Hands

A medium decides what happens inside a shape. A hand decides what the shapes are.
[hand.js](../control/lib/graph/paint-2d/hand.js) lets a style restate the form, at the three
places a form is stated, each where the statement is true:

| Where | What a hand says | Why there |
| --- | --- | --- |
| in the solid | `tall`, `taper`, `lean`, `twist`, `swell`, `rough`: proportions, appended to the recipe in the field's own operators; `omit`: a part thinner than this many samples is left out | the plate is traced from the restated solid, so the light, the cast shadow and the nook are the redrawn form's own |
| on the plate | `planes`: each face is cut to the nearest of a few planes along the solid's own axes, corners and edges | the light then falls in facets and their corners are lines of the drawing, the way a carver or a painter blocking in turns a round form |
| in the picture | `tool`: no shape of value is finer than this; `wander`: the whole drawing is read a little off its place by one slow drift | a wide tool cannot make a small shape, and a drawn line is not a ruled one; fills and lines move together |

```js
const church = standSolid(S, terms, { at: [4.8, 41], turn: 38, hand: 'leaning' });
const picture = resolveLight(S, light);
const sheet = paintByNumbers(S, picture, { style: 'ink' });   // the plate remembers its hand
```

`HANDS` holds `plain` (the form as built), `broad` (leaves out what is smaller than its brush),
`hewn` (cut in planes), `soft` (swollen and rough, as if of clay) and `leaning` (drawn up tall,
narrowing and leaning, with a wandering line). A hand states proportions, never metres, so one
row redraws a church and a jar; a long low thing narrows and leans less than an upright one, so
a wall stays a wall. The recipe is not changed: a hand is a reading of it, and `plain` reads it
to the same bytes as no hand. Each row of `STYLES` names the hand it usually draws with.

Where faces are cut to planes the plate also keeps how each surface truly lies (`scene.lie`),
and the drawing asks that whether two samples are one surface, so a cut makes corners and never
a false outline. A restated field knows its own extent only loosely; its box is found again by
asking the field.

`node scripts/light-study/numbers.mjs OUT [light] [style] [hand]` builds an adobe mission, with a horse read from a mesh, out of
solids ([mission.js](../control/scripts/light-study/mission.js)). With no hand named, each style
draws with its own hand and writes `<light>-<style>.png`; with a hand (or `all`), every style
asked for is drawn by it and writes `<light>-<style>-<hand>.png`. Each hand has a plate of its
own: its drawing, and for each light its lit picture and printed sheet.

What is measured: a solid's faces and distances, its shadow and its nook; that outlines follow
silhouettes and a smooth form has no inner line; that a kit keeps to its pots, stands near the
lit picture and leaves no shape too small; that every style keeps the order of the values and
repeats byte for byte on one seed; that a taller hand rises from the same foot and throws a
longer shadow, a leaning one carries the top and leaves the foot, a thin part is left out, a cut
ball has few faces and no false outline, shapes are no finer than the tool, and fills and lines
wander as one. Whether a sheet reads as a watercolour or a print, and whether a hand reads as a
style or as an error, is for a person looking. Limits: a hand restates solids only, so a drawn
shape keeps its outline and takes only the tool and the wander; proportions are restated one
solid at a time, about each solid's own middle; a restated plate is traced again, and a warped
field is walked more carefully and takes longer; hatching is straight within a shape; the wash is
one layer, with no glaze over a dry one; the numbers follow the light exactly and do not compose.

### Arrangement

A hand may also arrange the whole picture, before anything is traced.
[arrange.js](../control/lib/graph/paint-2d/arrange.js) takes the recipe as placings (what
`standSolid` takes: terms, `at`, `turn`, `size`) and the view it was written for, and returns the
view to make the scene with and the placings to stand. Everything it does is done in the world:
the eye moves, the lens changes, a thing is carried across the ground. The plate is traced after,
so every overlap, every face and every shadow belongs to the picture as arranged, and nothing in
the picture is stretched or pasted.

| Part | What a hand says | What happens |
| --- | --- | --- |
| the standpoint | `high`: the eye, as a multiple of the built one; `press`: the distance to the chief thing, as a multiple; `fill`: the share of the sheet the chief takes, across or down, whichever is tighter; `horizon`: how far down the sheet it lies | the painter stands elsewhere and crops. `press` steps back and lengthens the lens by as much, so the chief holds its size and far things grow against near ones. Nothing in the world moves. A thing walked past is left out and named |
| the licence | `seat`: where the chief sits across the sheet; `licence`: how far across the sheet a lesser thing may be carried; `clear`: how near two outlines may run | the chief is carried across the ground at its own distance, to the seat said or to the same distance from the other side if it is plainly clearer there. The lesser things then weigh against it (the middle of all the masses is drawn towards the sheet's middle), one that stands before the chief is carried to where it hides least, the lesser things are untangled from each other, a thing the sheet's edge would cut is brought on unless that would hide the chief again, and of two outlines a hair apart the lesser is carried the least way that overlaps plainly or stands plainly clear |

```js
const plan = arrange({ w, h, horizon, eye }, set, readHand(hand).arrange);
const S = newScene({ ...plan.view, scale });
for (const { terms, ...how } of plan.placings) standSolid(S, terms, { ...how, hand });
plan.card(points, distance);   // a drawn card, written on the built sheet, as seen from the new standpoint
plan.far(at);                  // a place in the sky (a sun put on the sheet) likewise
plan.built; plan.reads;        // what was measured before and after; plan.moved, in metres
```

The masses are measured, not guessed. A field's stated box is loose (a blend, a warp and a cut
all pad it; the mission church's is twice its outline), so each solid's surface is found by
asking the field, and its reach on the sheet read from that: on the study it lands within a
sample of the traced silhouette. Every word of an arrangement is a share of the sheet or a
multiple of what was built, so one row arranges any recipe; the horizon gives way before the
chief's head or foot is cut. One placing is marked `chief` (else the largest on the sheet is
taken), and `fixed` keeps a thing out of the licence. `plan.reads` says where the chief sits and
how much it fills, where the horizon lies, how much of the chief is covered and how much the
lesser things hide of each other (`tangled`), how far the masses'
middle is from the sheet's (`lever`), how many outlines run a hair apart, what the edge cuts and
what was left out.

The chief is kept clear. `covered` is the share of the chief's seen surface (the points that
face the eye and lie on the sheet) that a nearer thing stands in front of, each nearer thing
taken as its outline band by band down the sheet. A point is worth more on a small part than on
a large one: each part the recipe names weighs as the root of its surface, so the wall is worth
more than the door in it, but a hidden door is not outvoted by the wall left showing round it.
Keeping clear comes before the other aims of the licence: the seat takes the clearer side, a
lesser thing is carried off the chief from wherever the weighing left it, and a thing may run
off the sheet before it is brought back in front of the chief.

The lesser things are then untangled from each other by the same measure. Every thing's hidden
share is taken as the chief's is (`plan.reads.rects[i].covered`; `tangled` is the mean over the
lesser things on the sheet). Each lesser thing in turn, the smallest first, is carried to where
the least is hidden of it and by it, so a jar leaves the oven's mouth and a gate post is not
left sprouting from behind a dome. Because a small named part weighs more than its size, an
overlap that hides only plain wall costs little and is left: an overlap is how a picture says
which thing is nearer. Nothing in this step may hide more of the chief.

The standpoint gives way last. `cover` is the share of the chief that may stay hidden; unsaid,
it is what the recipe as built hides, so an arrangement never hides more of the chief than the
recipe did. If more is hidden with the seat taken and the licence spent, the eye rises a step
at a time and the picture is settled again at each height, to the first at which the chief is
clear enough; failing that, to the lowest at which it is as clear as rising makes it. It rises
to four times the height said and no farther (`plan.gave` is how much). A horizon is said for
the height said, so as the eye rises the ground below the horizon is given as much more room
and what stood on the sheet still stands on it.

A placing that names a `hand` is measured as that hand will restate it, so the box of a church
drawn up taller is the taller church's, and the horizon gives way for the head the hand will
draw.

`broad` lowers the horizon for a wide sky and seats the church a third from the side; `hewn`
looks down from three times the height and half as far again, with a long lens, the way a
woodblock view stacks its ground; `leaning` sits low and close under the church. On the study
the recipe as built covers 8% of the church; `broad` leaves 2% covered (its said seat, on the
left, would have put the oven before the door, so it took the right) and `hewn` under 1%.
`leaning` draws the church taller, and that church as built is 6% covered; from its low seat the
yard wall hid more, so the eye rose by a tenth and the church is 7% covered, within the half
point the rule allows. The lesser things hide 8% of each other as built; `broad` leaves 6% and
`hewn` 1%. `leaning` leaves 9% against 7% for its own solids as built: from close and low the
oven stands large before the yard wall and its gate, and the licence cannot carry either clear
of the other. `plain` and
`soft` say nothing, and a hand that says nothing gives the recipe's own view and placings back
untouched.
The study writes `arranged-<hand>.png` (the recipe's boxes in grey, the hand's in ink, the chief
in red) beside each hand's drawing.

What is measured: that an arrangement which says nothing returns the same placings and the same
bytes; that the measured box of a solid agrees with its traced silhouette; that the standpoint
moves the eye and nothing in the world; that pressing holds the chief and shrinks what stood
nearer; that the chief reaches its seat at its own distance; that a lesser thing is brought on
the sheet, cleared of a near outline and weighed against the chief without leaving its licence;
that a thing before the chief hides some of it and the same thing aside hides none, that the
seat takes the clearer side, that licence carries the thing off the chief, that a cut thing is
not brought back in front of it, and that a hidden door counts for more than as much plain
wall; that a post before a hut's door is carried off it without hiding more of the chief; that a low
seat behind a wall gives way and the eye rises no more than it must, that a
said `cover` raises it until the chief is that clear, and that the horizon rises with it; that a
solid is measured as its hand restates it; that a fixed thing stays. Whether an arrangement is a better picture is for a person
looking. Limits: the masses are boxes on the sheet for weighing and for tangents, so an outline
is its box's side and a diagonal thing weighs as its box; only a tangent between upright sides
is seen, not one with the horizon or between a head and a foot; a nearer thing hides as its
reach across in each band, so a gateway hides like the wall it is in, and what the chief hides
of itself is counted as seen; untangling carries one thing at a time across the sheet, never
two together and never in depth, and the standpoint does not give way for the lesser things;
only the eye's height gives way, not the distance or the lens,
and it only rises; the painter does not walk round the chief or turn their head, because
a drawn card is only as wide as it was drawn (a lens shorter than the built one would show its
ends); a drawn card is never moved by licence; a lesser thing is carried, never resized; ground
marks are scattered again under the new horizon and do not follow the things.

## Text-only direction study

From control, run `node scripts/light-study/direction.mjs /tmp/draft 0` for the first
three briefs and their readings. Replace 0 with 1 or 2 to replay later decisions.
Use `all --replay --reveal` for every take with a fresh seed at double resolution
and PNGs. The recipes in `scripts/light-study/direction.json` record choices made
from text. The script replays those choices. It does not make new decisions.

For a separate local correction, pass an ordered array such as
`emphasis: [{ subject: 'church', quiet: .64 }, { subject: 'oven', lift: -.55 }]`.
Every pass reads the current motif before painting. A later quiet affects earlier
subjects too. Memory takes 3 and 4 compare a local correction with its omission.

## Study 3 • Waiting

From control, run `node scripts/from-memory/wait.mjs /tmp/waiting 4 43` for the
text readings. Append `--reveal` to write all four PNGs. Seed 87 checks a second
brush variation. The portrait uses no asset or reference image. The director
authored the paths and clusters of marks directly. Changing the seed changes
the brushwork while preserving the pose.

Each named sample reports mean, minimum and maximum brightness followed by
mean absolute brightness change over one design unit. The names represent
intended positions. Recognition and expression still need a viewer. The first
blind run used the readings to separate the nose from the doorjamb and give
the eye more local contrast than the beard. A useful next experiment is to
vary the repeated sharp tips and lose some edges while keeping the gaze.

## Study 4 • Bay at the wall

From control, run `node scripts/from-memory/horse.mjs /tmp/bay 4 61` for the
text readings and add `--reveal` for the PNG of each stage. A bay horse's head
stands in profile at a sunlit wall in last light, painted with the same loaded
brush and no asset, mesh or reference image. The stages are masses, drawing,
coat and evening.

`readings.mjs` is the director's instrument here. `sample` reports an area's
brightness, its edge and its warmth; `stands` says how one area stands against
another in light and in warmth; and `--map` prints the whole sheet as rows of
letters, darker letters for darker paint, so a director without eyes can check
where a shape landed and not only how bright a named spot is. The first blind
run showed by the map that the mane's sample lay on lit wall, and by `stands`
that the head stood dark and warm on a cool sky.

The text did not catch everything. The first reveal showed a strip of wall
between the neck and the throat that read as two legs, a mane of shards and a
jaw like a strap; each area's numbers had been as intended. Two revisions were
made after looking and are in the script as it stands. `shapes` is the reading
made for that. Colour could not do it: a first attempt called the lit coat a
break, since a lit coat is the colour of a lit wall. So `owned` watches the
sheet as it is painted and keeps, for every pixel, which thing its last mark
was laid down for; the paint itself is unchanged. `shapes` then takes the
outline a thing was meant to fill and tells how much of it is the thing's, in
how many pieces, and each break: where, how wide and tall, whose paint shows
there, and whether it is open to the edge. Run on the first, unrevised masses
it tells the strip of wall beside the throat and the sky under the cheek. An
outline is the painter's intention, so a break at its rim may only be a
loosely drawn outline; a tall break well inside is a gap.
