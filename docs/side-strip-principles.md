# Dressing a side strip: what stands behind the lane

A side-scroller's level is drawn as a side strip (`control/lib/graph/era/geocube-side.js`): the course the hero plays,
and the land behind it in layers. These are the principles that land is dressed by. They are lifted from a running
course's dress ([course-dress-principles.md](course-dress-principles.md)), turned on their side: a runner's screen is
read in three bands from top to bottom, a side-scroller's in layers from near to far.

## The layers, and what each is for

| Layer | Where | What it is for |
|---|---|---|
| The lane | the course itself | **The character.** The band the hero runs in is the hero's: nothing behind it pulls the eye off the figure |
| The terrace | the land just behind the lane | **Where a thing is made interesting.** It is the nearest land, seen largest, so the designed pieces stand here |
| The hills | a slope further back, in the air's first veil | **The place.** What kind of land this is, said in a silhouette |
| The range and the sky | far, deep in the air | **Depth.** Quiet shapes that move slowly |

## The designed piece is a slice

The unit of design is one slice of the terrace, a few metres of it. Make a complex one, **A** (a grove: trees of
unlike sizes, the tallest off the middle, a bush, a stone), and a plain one, **B** (open ground, at most one low
bush) that lets A be seen. Lay them along the lane by the walls' rule (`era/wall-rhythm.js`): never three alike,
never a pair repeated. A row of the same tree at the same spacing is a stamp; A and B in that order is a place.

## Quiet behind the hero

- A grove stands at the **back** of the terrace. Only low things (a bush, a stone, tufts) stand at its front, behind
  the hero's feet.
- Nothing that dresses the land is met, and nothing of it stands before the lane.
- Each layer back is taken further into the air, so the land recedes by value and the lane is the clearest thing.

## Speed is read on the nearest land

The lane does not move across the screen; the land behind it does, and the nearest land fastest. Small things close
together on the terrace (tufts) are what say the hero is moving. Big things belong far back, where they pass slowly.

## The camera looks a little down

A side camera is tilted down toward the lane, so what is high and far is out of its frame: a cloud or a peak set at a
landscape's height is never seen. What is meant to be seen in the sky is set low, just over the hills.

## Where the lane goes

One thing on the land is in the cube's accent: a small tower past the lane's end. It is the only made thing behind
the lane, and it marks the end.

## One family of shapes

A geocube describes a place to walk round in. A side-scroller never shows that: it shows a stack of flat silhouettes,
so what it needs is a rule for those silhouettes. A strip may be drawn in a **shape family** (`SHAPE_FAMILIES`), named
by its cube (`SIDE_SHAPES`) or by the strip itself (`side.shapes`): every silhouette on the screen is the same kind of
shape, which is what makes it one place.

- **Scoops**: every shape a dome or a circle. Scooped hills in three rows, round crowns, puffed clouds, a domed tower,
  and turf that hangs over a floor's edge in scallops. The sherbet orchard's.
- **A scale ladder.** Each row of hills is about 1.6 times the one in front of it, so far things are big and slow and
  near things small and quick.
- **A value ladder.** Each row back is a step further into the air, so the lane is always the clearest thing.
- **Flat, facing the camera.** A silhouette is a shape, not a solid: no facets, no shading across it.
- **A level camera.** A shaped strip is framed nearly level and a little over the hero (`SHAPED_CAMERA`), so the sky
  and the far rows are in the frame.

A cube with no family is drawn as it was. A new family is a row and its shapes.

## The light, as shapes

A shaped strip has no renderer to light it: every shape is flat. So the seventh generation's lighting principles
(`control/lib/graph/era/eras.js`: one live key over indirect light, shadows where things meet, air between near and
far) are turned into silhouettes of their own.

- **One key every shape agrees on.** The light comes from up the lane and above. Each dome wears a lit cap toward it,
  each crown its light on that side. A shape lit from its own direction breaks the place.
- **Air has a colour.** A far row goes toward the sky's own colour, not toward white, so distance is told by hue and
  the land keeps its chroma. Mist pools at a row's foot.
- **Contact.** A thing on the ground lays a soft shadow down the lane from the light. The turf's lip shades the dirt
  under its scallops.
- **An edge catches the light.** A floor's top edge is a thin lit line, so a platform reads against what is behind it.
- **The frame is graded.** A mascot platformer is saturated (`grade: 'vivid'`, the rail's word).

## The stair, the air and the motion

The general principles are in [side-scroll-backgrounds.md](side-scroll-backgrounds.md). In a scooped strip:

- **The rows stand in a stair.** Each nearer row's crests stand under the farther row's in the frame, so every row
  shows its own edge and the sky keeps a quarter to a third of the picture.
- **A far row is quieter.** Its lit cap fades with its distance, never brighter than a near row's.
- **The terrace is a step into the air,** so the lane is the clearest land on the screen and never one field with it.
- **The clouds sit on a shaded underside and drift.** The blossom stirs, each crown after the one beside it (the
  page's ambient channel).

## Going up and coming down

The strip's climbs are built, never bare blocks. A face climbed by kicks (a course's wall) is a **tower** of the place:
quoins down its ends, a string course every few metres, round windows set in their frames under its cornice
(`era/geocube-side.js`, a built run taller than a step). A segment that ends high comes back down to the strip's ground
across **terraces** (`course.js` `TERRACE`, a course's `down`): each a share of the jump down and a landing long, so
going down is going across and each can be climbed back up by a jump, never a cliff dropped off. Jumping Giuseppe's
climb ends on its tower and comes down the hill by its terraces.

## Sceneries

A scooped strip's land behind the lane may be one of several SCENERIES (`SCENERIES` in `era/geocube-side.js`), laid
segment by segment along the lane: a strip's `side.scenery` (one, or a list taken in turn by its segments), which a
level writes as its `style.scenery`. Each is the same family of shapes under the same light, and another place.

| Scenery | What stands behind the terrace | What moves |
|---|---|---|
| orchard | the domed hills in three rows, groves of blossom | the clouds, the blossom |
| lake | the far hills over a lake in bands, deep near and pale far, the hills' reflection at its far shore | light glinting on the water, a sailing boat drifting |
| forest | a forest's edge: a far canopy in mint, a near one in blossom; the groves thicker | the canopy swaying |
| coast | the sea to the horizon, islands on it; the terrace a beach of sand | light on the waves |
| dunes (a re-key) | the three rows in warm sand, a beach, cacti for groves | the clouds |
| snowfield (a re-key) | the three rows under snow, the terrace snow, the groves' crowns frosted | the clouds, the frosted crowns |
| corniche | the open ocean to the horizon with no islands; the terrace a beach, palms for groves | light on the waves, the palms' fronds |
| campagna (a re-key) | the three rows in dry gold, umbrella pines for groves | the clouds, the pines' crowns |

A RE-KEY (`SCENE_KEYS`) is a scenery with no drawing of its own: the same rows and pieces with its land (`sand`,
`snow`), its terrace's turf and its groves (`blossom`, `cactus`, `frost`, `palm`, `pine`) named.

A strip may also stand a LANDMARK far behind its lane (`side.landmark: { kind, at? }`, `SIDE_LANDMARKS`): a place's one
giant thing (a minaret on the sea, an amphitheatre's broken oval), drawn flat in the strip's shapes at a far row's depth
and in its air, the focal piece the stretch is remembered by. And it may build a SET (`side.set`, `SIDE_SETS`) between
its lane and its land: a place's stage in 3D at its true size (a medina wall of arches, a travertine arcade), with its
floor's paving, filling the picture's middle while the land and the landmark are seen through its openings and over it.
A set may stand fires (its row's `fires`, a pair mirrored about its middle: the gate's torches, the cobbles' braziers),
handed to the page as the strip's fire sources and drawn live only where the world asks for `fire`. And it may say its
WEATHER (the row's `weather`), what a stage's walls have and a painted set lacks: its upright faces cut into cells near
the lane, each corner's colour taken down by its causes (the damp rising at its foot, the rain's streaks hanging from
its top, the soot over its fires, each bay's own lime or stone) and its walls laid with a dressed tile as relief, as a
town's are (`era/town-dress.js`): a lime render fallen away to the earth under it, or ashlar on a rusticated base. Its
FLOOR's weather (`weather.floor`) does the same for its paving's ground: cells on the slabs' own grid near the lane, the
lane walked pale, dust and damp along the wall's foot, broad stains, ash round each fire's foot, and the paving's tile
(a slab each, or setts in their courses, whose joints then stand for the paving's own: `joints: false`).
The fight's place arenas (Casablanca, Rome:
`versus/versus-places.js`) are a strip each, a scenery and a landmark, each lit by its look (a grade, a finish, the
cube's air and motes, its set's fires, occlusion) in the World page's own words, none of them a light on a body.

Where the scenery changes a HEADLAND stands on each row, a cape passed and never a seam, and a forest thins toward its
ends. Jumping Giuseppe's first level runs through all four, a trail each (`PLATFORMER_SCENERY`). A new scenery is a row
and its drawing.

## What holds it

`sideLaws` measures these on a built strip: `rhythm` (the slices keep the walls' rule), `behind` (the dress stands
behind the lane), `quiet` (a grove at the terrace's back, low things at its front), `one-family` (a shaped strip's hills and
clouds are all its family's shapes), `one-light` (its lit caps, shadows, lip shade and edge light are there), beside the strip's own (`skinned`,
`foreground`, `budget`). They advise; none refuses.

## Not yet

A premise per cube (what this place is, and why someone runs through it), slices as cards a cube names, a made thing
in the hills seen from the first step, more families (steps, pennants), and the family carried into the round: a 3D
course's floors are boxes, so its turf does not hang in scallops there.
