---
{ "id": "geocube", "name": "A geocube — one style, the levels it makes, and domain expansion", "summary": "a geocube is a level's look as data (light, palette, register, contrast, surfaces) plus its ingredients (terrains, interiors, structures, settlements); its `domains` compose them into the levels it makes, and `domain` expands one into a stage, a specimen, a level or a game's level, always in the cube's one style", "when": "someone wants several levels in one look: a game whose levels differ in land but share a style; a cove at dusk and a crag at noon from one cube; a town, a summit shrine or a temple hall in the same art style; choosing which of a cube's levels suits a task; domain expansion", "tier": "render-primitive", "marks": [], "phase": "p1" }
---

A cube is two things: its STYLE, the same in every level it makes, and its INGREDIENTS, the places and things that
style is applied to. A DOMAIN is one level the cube makes: a composition of its ingredients. Expanding a domain lowers
it, in the cube's style. A different style is a different cube (`{ from: <preset>, …changes }`), never a domain.

## The style (never a domain's)

`light`, `colour` / `palette`, `register`, `contrast`, `grit`, `surfaces`, `era`, `target`, `materials`, `matter`, `wind`, `why`, `avoid`.

**What its world is made of** (`matter`, for a physical level: `destruction: 'physical'`): by role, `wall`, `floor`,
`accent`, `trim`, `roof`, `ground`, `wood`, `metal`, `glass`, `structure` (its landmarks: stone, as it paints them), each a matter (`concrete`, `brick`, `stone`, `steel`,
`timber`, `glass`, …) or `{ matter, fill?, porosity? }`. Name a role only to override: a role you leave out is read off
the cube's own look, so what breaks agrees with what it looks like (a stone-brick wall is stone, a lab kit concrete and
steel, a thatch roof pine). A physical level painted by the cube breaks its walls and set pieces by it; props keep
their own. Not physical, it changes nothing.

**The air over its land** (`wind`: `true` or `{ speed?, dir?, gust?, scale?, evolve?, veer?, seed? }`, speed in m/s at
2 m: 3 a breeze, 8 a fresh wind, 15 a gale): its outside levels' wind when the recipe names none. Their trees, grass and
hung cloth sway in it; a physical level's blocks, dust, smoke and leaves feel the same air.

## The ingredients

- **Terrains** (`outside.terrains: { <name>: { reads?, base?, tiers?, island?, land?, relief?, ground?, crystals?, cliff?, water?, colour? } }`):
  a whole land each, or a few changes to the cube's own (named by `outside.terrain`, `default` unless named).
- **The far cliff** (`outside.cliff`): the cliff its trails break into (a trail's `ground.cliff`: `{ height?, face?, bed?,
  dip?, joint?, pattern? }`), or `false`: none, the land open on both sides of every trail the cube paints (a field, a
  plain), a scene's path and a game's levels alike; a trail that names its own cliff keeps it, a terrain may name its own.
- **Water** (`outside.water: { lake?, coast?, river?, falls? }`, each `true` or its settings): cut into the land of every
  trail the cube paints (a trail's `ground.water`), drawn in the cube's `colour.water`. `lake { side?, at?, size?, depth? }`
  a basin beside the walk, a sand shore round it; `coast { beach?, depth? }` the open side falling through a beach to
  the sea, out to the horizon; `river { side?, width?, off?, depth? }` beside the walk (the far side unless named),
  falling with the land; `falls { at?, width? }` off the far cliff into a pool, the crossing's stream rising from it (a
  cube with `cliff: false` has none to fall from). `side` 'open' or 'far'; the coast takes the open side. A trail's own
  form wins, its `water: false` refuses the cube's; each body is an anchor and a water hazard, and adds a still
  (`lake`, `shore`, `river`, `falls`).
- **Dunes** (`outside.dunes: true | { height?, spacing?, wind?, repose?, supply?, sinuous? }`): the land of every
  trail the cube paints laid in wind-blown sand dunes (a trail's `ground.dunes`): a crest's metres over its trough (2.8),
  crest to crest (26), the wind's way in degrees (0 across the trail, 90 along it), the slip face's angle (32°, dry sand's
  angle of repose: a taller dune's face is longer), how much sand (0.75; low, crescents in patches), how far a crest wanders
  (0.35). The walk keeps a firm street through them; their sand is cut into the ground, no grass on it. A trail's own
  wins, its `dunes: false` refuses the cube's.
- **Caves** (a trail's `ground.caves: [{ y, depth?, width?, height?, along?, mouth?, light? }]`): cut into the far cliff of the
  cube's rock, its mouth in the cliff's foot at station `y`, `depth` metres in (10), then `along` metres behind the face
  (a gallery); `width` (8) and `height` (5) its size, `mouth` a taller entrance flaring down to it (a mouth taller than
  the rock over it opens as a cleft). Its walls are the cliff's rock and its ceiling a lid of the same rock under the
  land, worn as the meru's rock is (strata and joints near the eye); its floor the land's soil, rock at the walls' feet,
  nothing growing on it. It is lit by what it sees: the sky through its mouth, the sunlit land before it, the light its
  walls carry in and round a bend; deep in it is dark. Past its daylight it is lit by its `light`, the register that
  makes one rock a base's or a temple's: `fluorescent` (tubes along its crown, cold white; high-bay floods in a hall),
  `torch` (sconces on both walls, warm; braziers in a hall) or `bio` (glowing growth at the walls' feet and from the
  ceiling, cyan-green, faint); each lamp drawn bright and laying its light on the rock it can see, the same at any hour,
  a register scaled with the cave. Each cave is an anchor (`kind: 'cave'`: its path, size, mouth, light, lamps).
  Its walls, far end and ceiling are lined with the land's own boulders (two rows up each wall, slabs hung across the
  ceiling), its mouth the cliff's own rock. A gargantuan cave wants a taller cliff and more rock behind it:
  `ground.cliff.height` (to 40 m) and `ground.behind` (0 to 80 m of rock behind the cliff); `ground.room` (0 to 80 m)
  widens a trail's site past its far side.
- **A cavern** (a trail's `ground.cavern: true | { height?, skylight?, formations?, light?, cracks?, ends?, set? }`): the
  whole trail underground, the same geocube land closed in by its cliffs (a wall raised along the open side and across
  the ends) under a pretend ceiling of their rock, a dome its `height` (18 m) over the cliff tops. No grass, no trees;
  its ground soil (the walk packed earth, the floor off it a darker dirt), scree round its rocks (its walls' feet, its
  formations and boulders), the walk broken by stretches of its rock (worn bedrock, flagstones, plates) and patched with
  gravel, its edges strewn with stones so no line shows, small rocks heaped along every wall's foot, each in the cube's
  soil or rock; its walls in the meru's rock (strata and joints near the eye); water as a trail's (`ground.water`); stalagmites, stalactites and columns off the walk
  (`formations` 0 to 1). It is lit by what it lets in and what it lights: `cracks` (0 to 1) jagged slits of day in the
  ceiling, their light falling to the floor; a `skylight: { y, r? }`, a hole over the walk, a shaft of day; and its
  register (`light`: torch, the default, fluorescent, bio, or daylight for none), its lamps along the walk; all of it
  bouncing round the hall. `ends: 'open'` leaves a passage out under a lintel where the walk runs out of each end, the day
  beyond it; closed by default. An anchor (`kind: 'cavern'`). Its COLOUR KEY is the colour theorist's, solved from the
  cube's own palette and the register (the anchor's `key`, its laws read out): the world turns the register's light inside
  its family (a torch toward the cube's soil, a tube toward its sky, a glow toward its accent), the dark and the bounce
  take the opposite temperature (a warm key, a cool shade), the formations are paler than the walls, a crack the cube's
  daylight. `set` dresses it as a walk's rooms (the scene composer's roles over the trail's beats): `true` (the register's
  use: fluorescent a base, torch a temple, bio a grotto), a use (`'base' | 'temple' | 'grotto'`) or `{ use, mood }` (mood
  even | drama, the default, | noir). Each beat's set piece stands at its focus off the walk (a generator, an altar or a
  geode at the landmark, a prize or a reliquary at the exit, a find in a pocket, a barrier or standards at the way in),
  on a plinth where the land falls; crates, drums, urns, braziers, crystals or fungus beside the walk, a passage left
  clear; every piece in the key (its accent on a set piece), lit by the cavern, its fires and glows lamps of their own;
  a key light over each focus brings it to the mood's ratio over the walk round it (a shaft of day in a warm or glowing
  cave, a sodium in a cold one). Its pieces are prop anchors; the cavern's anchor reads the set out (`set`: its plot and its laws).
- **Interiors** (`inside.interiors: { <name>: { reads?, bones?, size?, accentWall? } }`): rooms, over the cube's own
  (`inside.interior`, `room` unless named). Terrains and interiors share one set of names.
- **Structures** (`structures: { <name>: [<structure>…] }`): fractal structures (`get_view_vocab({ id: 'structures' })`),
  each standing `at: [x, y, z?]` or `on: 'summit'` (the climb's top; `at` is then an offset). Painted from the cube's
  ramps unless one names its own `palette`, lit by the cube's key at the domain's hour. They stand on a climb, never on
  a trail.
- **Settlements** (`settlements: { <name>: { town?, houses?, enter?, doors?, anchor?, style? } }`): a town plan and how
  much of its street stands (`houses` 1–12) and is walked into (`enter` 0–4), in the cube's builders' language unless
  `anchor` names another, in a `style` (its own, else `buildings.style`). A town walks on a trail.
- **Flora** (`biocube`): what grows on its land, its trees composed as silhouettes in the cube's colours
  (`get_sketch_vocab({ id: 'biocube' })`).
- **Tall grass** (a geocube recipe's `tallGrass: { patches: [{ at: [x, y], r?, h? }], elsewhere?: 'none' | 'grass' | 'paint' | 'meadow' }`, the
  gen-7 form render): a stealth game's cover. Grass only in the patches (tight clumps, 1.2 m by default), drawn at every
  distance, none elsewhere, so the land keeps its look at a fraction of the meadow's cost. Each patch is a veil the
  runtime's guards read: a body crouched or lying a stride into it, or low behind it, is unseen; standing, its head is
  over it; a guard within 2 m sees it, a lookout up a tower sees a crouch but not a body lying flat. Lay a patch on level
  green ground: on a bank little grows, and a patch where under half grows hides nothing.
  `elsewhere: 'paint'` keeps the land's own grass as its colour on the ground from the eye out (no blade built): the
  field reads as grass and only the patches stand. `'meadow'` keeps the land's own grass as a meadow has it, real blades
  in its short and medium areas, never tall: the tall sward is the patches' alone. A stealth level's tall grass is cover
  first: lay it where it hides.
- **A lean ground** (a geocube page's `parallax: false`, gen-7): its cliffs plain faces (no relief cut into them) and a
  third of its scree's stones stood up; none of the ground's height marched near the eye (the
  scree's stones, the rock's, the undergrowth's, the procedural pebbles and cracks), each layer its maps alone, the
  pebbles and cracks on the trail only. The ground is most of a gen-7 frame's cost on a laptop's GPU (over half of it on
  a stealth level); a level played at a window's full size asks for it. With it, `density` (0.75 to 2; 1.5 unless said) caps the page's
  pixel density: at 1 a full window on a high-DPI laptop shades fewer pixels than a boxed page at 1.5.
- **A lean ground that keeps its rock** (`parallax: 'cliffs'`): the ground as lean as `false`, but its rock as rock: the
  fractured plates over it (the blocks a wall reads by), its own march near the eye, and its cliffs' relief at a coarser
  cut. A gorge or a canyon level asks for it: lean, its walls read as plaster.
- **One body's live shadow** (a page's `shadows: { actors: 'pilot', hour?, feet?, … }`): the body the player pilots casts
  into the live light each frame; every other body keeps a soft pool at its feet.
- **One far grass** (`farGrass: 'lift'`): past the view's reach the grass is the ground raised to its own height (taller
  over tall cover), coloured calm, no speck; the near blades, the cover's included, end at the reach as it begins. One
  impression of the far grass, not a painted field with blades standing out of it. `{ as: 'lift', blades?, raise? }`:
  `blades` the share of the reach the blades are drawn whole to (0.42 to 0.9; further, less of the grass is seen thinning
  in), `raise` the lift's height over the grass's mean (1 to 4, 1.5 unless said; higher, a raised platform far off).
- **Far figures** (a level's `farFigures: { at?, budget? }`): each body no player pilots baked a second time coarse
  (`budget` triangles, 4000 unless said; its face dropped) and drawn so past `at` metres from the eye (24), the same
  bones and clips; with the `air` drawn in to swallow the far land, the far background costs little.
- **Snow** (`snow`): the cube's land under snow, its trail's stage and the far ridges. `true`, a depth (`dusting`,
  `cover`, `deep`), or `{ line?, depth?, hold?, drift?, lee? }`: `line` metres over the land's lowest ground where it
  begins (snowcapped crags; absent, the whole land), `depth` a word or metres, `hold` how level ground must be to hold
  it (0.5–0.98: steeper rock stands bare), `drift` how far the wind opens it in patches (0–1), `lee` how much longer
  the side turned from the sun holds it (0–1). The colour theorist solves its colour from the cube's sky and sun; the
  trail goes trodden snow, the grass thins under a cover and is gone under deep snow, leaves turned up carry it, and
  the walker leaves footprints. A bare season is the biocube's (`trees.season`).
- **Styles** (`style`, era/arch-style.js): what the builders build, so no two places need look alike. A starter's id
  (`STYLE_STARTERS`, e.g. `whitewashed-island`, `tudor-market`, `adobe-pueblo`, `art-deco`, `brutalist`, `bay-and-gable`, `main-street`, `walk-up`), `{ from:
  <starter>, …changes }`, or your own: `{ read, class: 'ancient' | 'modern', language, materials, palette?, city? }`.
  `language` is an anchor or its elements on their rails (`{ from: 'timber-hall', elements: { roof: { pitch: 50 },
  quoins: null } }`: a whole element with its `kind` replaces, null drops). Openings are built where the language
  writes them: a light's `frame` (0–0.2 m), `glazing` (lattice, sash, casement, plate; arabesque a star screen,
  ornamental leading, stained glass) and `trim`; a door's `leaf` (boards, panels, glazed), `surround` (frame,
  pilasters, hood), `fanlight` (rect, arch) and `steps` (0–3); shutters' `form` (boards, louvred; persiana, panelled, ledged: a leaf's relief, marched near the eye). `materials` a
  word per surface (plaster, stone, timber, plinth, roof; a city's punched, pier, banded, grid, road, walk), e.g.
  limewash, rubble, hand-brick, adobe, clay-tile, thatch, wire-brick, precast, concrete, glass; `palette` a colour per
  surface; `city` its grain (`paris`, `tokyo`…) and a grammar's changes. The specimen writes its
  laws back (class, cover against pitch, value order, idle surfaces): they advise, never refuse.

## The domains

```
domains: {
  'crag-path':    { reads: 'The crags in the hard clear light', structures: 'shrine' },
  'cove-dusk':    { reads: 'The cove at dusk', terrain: 'cove', hour: 'dusk' },
  'harbour-town': { reads: 'Up the street of the harbour town', terrain: 'cove', settlement: 'harbour' },
  'temple-hall':  { reads: 'Into the temple hall', interior: 'hall' },
}
```

A domain is outside (a terrain, the cube's own when none is named; `hour` 0–24 or a word on the dial; `structures`;
`settlement`) or inside (an `interior`). Each `reads` line is how the domain is chosen: write it for the task it suits.
A cube that names no domains offers one per terrain and one per interior.

## Domain expansion

`domain` is one key on the doors that take a cube:

- the `geocube` kind: `{ cube, domain }` shows the domain (its room, its land, or its street); `show: 'trail'` walks
  an outside domain's island, every way up drawn; `show: 'town'` a micro-town (a few houses of its street, or a
  hamlet's) and `show: 'city'` a micro-city (the smallest city plan, in the cube's paint and builders' language),
  each walked by a stand-in at eye height to review the architecture, seen first from a person's eye before a house
  or down a sidewalk; `show: 'path'` the way through its land (a trail stage on the cube's terrain), no town and nobody on it, walked by
  the stand-in and seen from its overlook: a place to walk, not a game (`seed`, `biocube`, `path`, `hour`, `clouds`
  as the other shows; the cube's `snow`; its own `trail` recipe: dials, ground, rocks). A scene asked in words: `words`
  ('a colorful grassy field in the daytime') read at mint into `cube`, `show: 'path'`, `hour`, `clouds`, `trail` and
  `camera` by the game's own word table (gameworld/scene-words.js: lake, beach, river, waterfall the water; dunes, erg the dunes; underwater, seabed, reef, coral, abyss the sea: the `seabed` biocube on low dunes under a `sea` at the word's depth, its corals, sponges, anemones and weed laid as an aquarium is; desert,
  alpine, coast a biome, its flora, ground and palette's character; the painted landscape's glyph words, each card's
  numbers read onto the cube, a splatch as the palette's axes, never its colours), each key written beside them kept;
  `camera` the still it is first seen from (`low`, `overhead`, `wide`, `close`); `brief` says what each word
  decided; a new scene (`show: 'path'` or `'trail'`, no seed yet) is drawn in gen-7, its cube's `era` stamped `gen-7`
  at mint (the land, its stones and grass, its trees, bamboo and bushes as form, lit by the cube's light; a blossom
  card's trees keep their painted look; gameplay's camera draws full detail in its VIEW CONE, its frustum to a reach, the
  grass as strands past it: `cone` (metres) fixes the reach, absent the screen's, `[` `]` and `\` adjust it live; `cone: { reach?, soften? }` softens the impressions past the reach, `soften` true for a pixel and a half or 0.5 to 4 css pixels, with or without `air`; the geotown and the micro-city take `cone` too; `sea` puts the same land under water by its light alone: a zone `shallows` | `reef` | `blue` | `twilight` | `midnight`, a depth in metres, or `{ zone, depth, water: ocean | coast | murk, visibility, lamps: [{ at, colour?, power?, aim?, cone? }], torch }`, never with `air`; a bare duned land is a sandy bed), `cube.era: 'gen-6'` for the painted render, a minted row keeping its own; `hour` and `clouds` set an outside's sky (the city's too: past dusk its windows lit); `air` the fog a gen-7 page is seen through, on any show (outside, the city, a hall, a cavern): `haze`, `mist` (lying low at the walker's feet, the hill tops over it), `fog` (each at a trail's, a metro's or a room's measures), or `{ kind, visibility (m, where the far fades into the air), clear (m), height (m, its scale height; false lies even), glow, blur (css px, false for none), colour (#rrggbb: its own colour, a neon night's glow; else the page's) }`; inside (a room, a cavern) it lies even, a night outside lying low as a day's; the sky is veiled to it and the far softened past the view cone. A gritty
  cube's street and city are painted from relief as its rock is: stone walls ashlar, plaster a lime render broken to the
  stone, roofs in courses, timber in boards; a city's walls between its windows and its sidewalks the same. `style`
  on the micro-town or micro-city builds it in that style, over the settlement's own; `path` dresses the trail its
  street lies on (as a stage's `trail` does): `surface` a ground word (earth, the dirt, by default; stone-road and
  gravel laid in the dirt; flags, setts, brick-paving, pavement, asphalt kept), and on a gritty cube's dirt `rubble` at
  its edges and `patches` (worn, damp, gravel, crown, puddle), each `false` for none; `match` (0 to 1) brings the
  dirt's core (its clay, turned toward red) to its edge's (the powder), so the two read as one ground, a shade darker in
  the middle (gen-7); a scene's `trail` takes `width`, the walked way in metres (1.2 to 8; absent, the kit's footpath of
  about two; four or more is a track a vehicle takes); `floods` (gen-7) up to four floodlights, each `{ at, aim, colour?,
  power?, cone?, reach?, shadow? }` (where the lamp hangs and the point on the ground it shines at, metres; its light at ten
  metres in the land's own units, a noon sun's about 1): real spots that light the land and the cast as the sun does,
  falling with distance, their heads burning; the first two cast what stands in their beam. With `hour: 'night'` the
  moon is the key and the floods the light a body is seen in; the cube's `light.night` says how that night looks:
  `stylized` (unless said) its reference's deep blue, `realistic` the colour drained by the dark, a pale moon barely
  cool, the shade and the sky near-neutral greys (a realistic game's night: the drama its value and its lamps);
  `show: 'hall'` its interior (its room, or an inside domain) walked as a HALL, rooms strung on a walk from the seed
  (era/in-hall.js: squeeze, reveal, landmark, pocket, rest; the kit's set piece in the landmark's room), `hall` its
  recipe (`run`, `heartbeat`, `beats`, `height`, `mouth`, `exit`), its laws on the answer;
  `show: 'geotown'` a town on the cube's own land, its map first and LEVELLED: its streets keep the land's grade,
  each building a level pad over its walk, a front bank and its steps between, a retaining wall where pads meet
  (geotown/). `architecture: true` gives compatible buildings on a segment or neighbourhood recessed upper windows and beveled trim that turns onto exposed shop corners. `architecture: { seed: 4 }` varies the trim and depth without rerolling the layout, tenants or doors. It is off by default and does not replace the pattern's roofs, heights or materials. `geotown: { evoke?, segment?, neighbourhood?, pattern?, streetscape?, grid?, hills?, profile?, slope?, access?, blocks?, margin?, shops?, architecture? }`: `shops` (`true`, or `{ cards?: [a store card's id…], near?: metres }`) has its rows of shops WALKED INTO, each a store from a concept card (the `store` card's: its street's tenancy lets clothing, books, homewares, a convenience store, a diner, a pharmacy, a pawn shop, electronics, a gun store; `cards` names its own) behind its own door, its glass seen through, its inside drawn only within `near` (40 m) of the camera, its anchor carrying `store: { card, door, till, inside }`; `evoke` how
  it is told: `segment` (the default) one BLOCK SEGMENT, a few buildings back to back, each its own (`segment`: `houses`
  six or eight, mostly semis, a share of the pairs split into two flats each (`pattern.duplex`: two doors at the porch,
  a porch over the porch, a steel stair up the back), each a type of its pattern with a bay, a porch, its own roof,
  walls and material tiles, each back yard
  its own plan behind its own fence, a feature by its back door, in its middle and by its back fence (patio, deck;
  lawn, beds, swing and slide, trampoline, pool; shed, kitchen garden, a large shade tree), a balcony over some, the
  pattern's `yards` their weights; `main-street` shops built to a main street's walk under their signs and
  awnings, each its own front (`pattern.shopfronts`: a sign band, a board, a blade, lettering on the glass or none; a
  canvas, a flat canopy, a rounded awning or none; its own paint), a narrow alley behind them, houses backing onto it; `apartments` a walk-up and its lot among houses;
  `lowrise` two rows of four-storey low-rises, balconies over their fronts, their lots behind; `park` (a
  playground, a pavilion, benches); `school` (its building, schoolyard, staff lot, a field round a track) and `sports`
  (a diamond, a pitch under lights, tennis courts, a field house), each two segments' ground, one block, proportioned
  to its cells (the `sites` law; `apart`: never two fields side by side); `edge` a neighbourhood's edge on a MAJOR
  street (four lanes, sparse trees in pits): two-storey shops, offices, a forecourt plaza and converted houses facing
  it, each its type, a public lane behind them with garages off it, houses behind the lane;
  a houses segment off the main and major streets may hold a MIDTOWN MANSION or two, `evoke.mansions`, each on a plot at least twice a house's, set
  back on its lawn, its drive to a garage, a pool in its yard, a revival of its pattern's `mansion.types`);
  `neighbourhood` four or more segments composed (the pattern's `annex`, `main-street`, `quiet-streets`,
  `school-and-field`, `edges`, or `{ layout: ['EEE', 'HPH', 'EEE'], main?, major?: ['ew-0', 'ew-3'] }`: rows of
  letters north to south, H houses, M main-street, A apartments, L lowrise, P park, S school, F sports, E edge, a wide letter side
  by side one block; `main` the streets that are main, wider, their walks paved to the kerb; `major` the arterials an
  edge faces; `bike` the streets with bike lanes; a local street two lanes and a parked side each way, a main or major
  street four lanes and parking each side, bike lanes on some, all painted; a houses segment's ACCESS (`access`, or a
  block's own, `blocks: { A1: { access } }`; else the pattern's dice): `lane` a rear lane with garages off it here and
  there, `mutual` shared drives between houses to garages at the back, `compact` each house its own drive from the walk
  across its boulevard to a one-car garage beside it (its lot a garage's bay wider, no mansion), `alley` a rear alley,
  every house a one-car garage off it behind an apron ramped to it, `none`; its parked cars the vehicle registry's
  family cars (sedans, hatchbacks, crossovers, SUVs, an estate, a minivan, superminis) at the kerbs and on the pads,
  drives, aprons and lots, each tinted its paint; hydro poles and wires, street-name signs, hydrants, a main street's
  bins, bike rings and post box, a major street's bus shelters), each segment tuned to its cell (its rows recut and spread, its `fits`
  law), its `ports` its perimeter streets (a geocity's graph joins neighbourhoods at
  them); `metro` every plot to scale (`grid` its blocks, up to 4 × 4). An evocation keeps the town to scale's measures
  (`evokes`) on a window of its land. `streetscape` how close to the city, read from its sidewalk: `leafy` (the
  default; a wide boulevard of maples, deep lawns, one side parked), `snug` (a grass strip and a tree here and there,
  narrow lots a few steps from the walk, both sides parked, most fronts gated), `urban` (the walk paved to the kerb, no
  street trees, row-tight lots of three storeys behind railings), or `{ from, setback: [least, most] m, gates: none |
  some | most | all, parking: none | one | both, trees: share, lights: m, signals: n, stops: share }`; its parking
  lanes are surface (the ledger's `parking`, the `parking` law), its fronts fitted to their setback; its STREET FURNITURE
  streetlights at `lights` metres, a signal every `signals` crossings along a main or major street (stops on the minor
  street between), all-way stops at `stops` of the local crossings, crosswalks and stop lines where controlled. Its
  ground wears its pattern's `finishes` (the walk's scored concrete, the road's asphalt, brick paths, a stone kerb);
  trees stand only in the town, each crown raised to start twice a person's height up, each held to its room so no
  crown reaches a building (`room`); its border is bare. Read in the seventh generation its lawns grow the form's mown
  grass, its trees grow as form (their litter round their feet), its hedges, beds, planters and foundation plantings
  are the plant library's bushes and shrubs (`pattern.houseplants`), no trail's rubble or patches. `pattern` a block pattern (`bay-and-gable`, a
  Toronto Annex; `old-town`; `west-coast`, stucco ranches under palms; `tropical`, a pastel coast; `san-francisco`, painted Victorians up
  steep streets; `sunset`, stucco rows over their garages; `{ from, …changes }`), `hills` the land (`{ height, span }` or false), `profile` its streets
  laid as a hill town lays them (`true` or `{ walkable, curve }`: its crossings level, each block graded on one ramp, a
  stretch past `walkable` said too steep to walk by the `walkable` law; a street's stairs are its buildings' front steps), `slope` THIS CLIMBS (`{ toward: n | e | s | w, grade }` the land
  rising toward a side over its hills, the houses' pads with it; `streets: { 'ns-1': 0.12 }` each named street, one
  axis, climbing at its grade toward its north or east end on its profile, the land under it lifted with it and eased
  out at its neighbours, its cross streets said where too steep to walk); its `grade` law reads every street by its rank
  (a local street the pattern's `grade`, a main or a major street its gentler `grades`); `style` over the pattern's
  houses'. `plan: 'machi'` lays the town from its own principles in place of the block patterns' (geotown/machi/: no
  front yard, no back yard, no lawn): `geotown: { plan: 'machi', region?: 'japan' | 'taiwan' | 'korea' | 'china' | 'thailand' | 'vietnam' | 'malaysia' | 'philippines' | 'indonesia' | 'india' | 'morocco' | 'egypt', layout?, cell? (64 to 160 m, 80),
  modern? (0 to 1, 0.25), hills?, roji?, wires?, margin? }`, composed of PIECES as a neighbourhood of its segments, `layout` rows of letters
  (the first the north row, default `['TTS']`): `T` townhouses (machiya) built to a shared lane both sides (no kerb, no
  walk, a stone gutter each edge), each deep narrow lot its pocket court, back wing, garden and storehouse behind it,
  dark timber under grey tile, lattice fronts, a shop's noren, a free-standing house where the street ends, its `modern`
  share of lots rebuilt as contemporary ones (a shop building of two to four storeys, its glass under a roller shutter
  and a sign band; a coin car park; `modern: 0` a preserved district); `M` a contemporary street (an asphalt lane, white
  edge lines, concrete gutters: shop buildings, an apartment block with its open gallery and stair, a mansion block, a
  coin car park, a convenience store with its car park where the street ends, vending machines); `H` a lane of
  free-standing houses (asphalt), each garden to its south and its kei car inside its block wall's gate; what fills each
  piece is the REGION's (a piece a role, a region its vocabulary): `region: 'taiwan'` lays the same layout as a
  Taiwanese town, its old street arcade shophouses (red brick or washed stucco, white cornices, an ornamented parapet,
  the covered walk under their fronts), its rebuilt and modern lots narrow tiled houses of three to five storeys over
  their arcades (iron grilles, great signboards, sheet-metal rooms on their roofs, water tanks), its house lanes villas
  behind their gates, scooters crowding its arcades, its sacred piece a folk temple on its plaza (orange tile, a ridge
  sweeping into swallowtails, an incense burner, stone lions, red lanterns, banyans); `region: 'korea'` its old alleys
  urban hanok round their courtyards (granite bases, white plaster between timber posts, a timber gate, curved roofs of
  dark tile), its rebuilt and new lots brick villa blocks over their open parking under green-painted roofs (a red
  cross on a few) and shop buildings signed on every storey, its house lanes walled brick houses, its sacred piece a
  Buddhist temple (its one-pillar gate, a stone pagoda, a dancheong-painted hall), its land climbing; `region: 'china'`
  its old lanes hutong of courtyard houses (blank grey-brick walls, red gates between stone drums, four wings round a
  court, the main hall on its north side), its rebuilt and new lots self-built houses of white tile and blue glass
  (a wide courtyard lot rebuilt as two or three), their aprons crowded with e-bikes, its house lanes walled rural houses
  behind grand roofed gates, its sacred piece a temple (a red gate hall, an incense burner, a glazed hall with ridge
  beasts), poplar windbreaks at its fields' edges; `region: 'thailand'` and `'vietnam'` DEVELOPING towns: patched asphalt
  and open drains, no lines painted and no curve mirrors, wires in tangled bundles, stalls (a cart, a parasol, plastic
  stools) and motorbikes on every apron, vacant lots gone to scrub, a share of the concrete houses unfinished (a bare top
  storey, rebar out of the roof); Thailand's old street teak row shophouses, its new ones concrete shophouses behind
  folding steel gates and tarp awnings, tuk-tuks, its house lanes houses on stilts, its sacred piece a wat (tiered red
  and green roofs, gold finials, a golden chedi); Vietnam's old street ochre tube houses under curved terracotta with
  silk lanterns, its new ones narrow tube houses of four to six storeys (balconies, plants, green shutters, blank
  side walls), its house lanes garden houses, its sacred piece a pagoda (a three-door gate, a tiered tower);
  `region: 'malaysia'` its old street pastel Straits shophouses over their five-foot ways (louvred shutters, clay tile),
  its new ones concrete shoplots under great signboards, its house lanes terrace link houses, deep monsoon drains, its
  sacred piece a mosque (a green dome, a minaret, a forecourt); `region: 'philippines'` (developing) its old street
  stone-and-timber houses (capiz windows over the lane), its new ones bright hollow-block row houses (grilles,
  sari-sari stores, corrugated roofs in red, green or blue), bungalows behind gates, tricycles and jeepneys, its sacred
  piece a church on the town plaza (a bell tower, a monument); `region: 'indonesia'` (Javanese) its old street
  painted kampung houses (a teras under genteng, potted plants on a low wall) cut by narrow gangs, its new ones ruko
  behind folding gates (water tanks on their roofs), walled houses behind steel fences, motorbikes, warung carts and
  angkot, its sacred piece a mosque under three pyramidal tiers (its serambi and bedug, a brick tower); `region: 'india'`
  (developing) its old street havelis over their sandstone otlas (chhajjas, a jharokha, merlons) cut by gullies, its new
  ones dukaans behind rolling shutters, kothis behind boundary walls, autos, scooters and cows in the lanes, its sacred
  piece a mandir (a curving shikhara, a pillared mandapa, a stepped kund); `region: 'morocco'` (a medina) its old street
  riads blank to their derbs (one carved door in a horseshoe arch under green tile), souk shops on their sills under
  reed shades, its new ones blocks of flats crowded with satellite dishes, walled houses under bougainvillea, donkeys in
  the lanes and petit taxis on its streets, its sacred piece a mosque of the Maghreb (a sahn and fountain, green-tiled
  naves, a square minaret with its lantern and golden balls); `region: 'egypt'` (the old city of a Cairo and the
  informal city round it) its old houses with a ground storey of ablaq and mashrabiyas out over the lane, blocks of five
  to nine storeys of bare red brick in a concrete frame, satellite dishes and dovecotes on their roofs, tuk-tuks, donkeys
  and white microbuses, its sacred piece a Mamluk mosque (an ablaq front, a carved tomb dome, a minaret of tiers); `S` a shrine (its torii
  where its lane meets it, its approach, lanterns, hall and grove); `R` a road through the paddies; `F` paddies. Every
  two neighbouring lane pieces JOIN, a piece's lane its joins' shape (a straight, a bend, a tee, a crossing; a shrine
  joins one neighbour), its rows of lots turning its corners, narrow roji between them back to the terraced paddies;
  curve mirrors on a contemporary junction's corners; a lane leaving the layout runs on to the frame's edge, a PORT (`geotown.ports`, as a geotown's perimeter streets);
  concrete poles and their wires (`wires: false` hides them); its laws its principles' (`open-within`, `sun-side`,
  `lane-shared`, `no-lawn`, `built-up`, `clear`, `field-edge`, `joined`, `sacred-in-reach`). A geocity lays one in a
  neighbourhood (`geotowns: { D3: { plan: 'machi', layout? } }`, fitted when no layout is given). The answer's `geotown` carries the ledger (every surface's square metres, the buildings' by use), the
  segments, the ports and the laws;
  `show: 'geocity'` a METRO on the cube's own land, its major streets first (geocity/): a spine through its core's
  seat and arterials stepped out from it, tight at the core and looser outward, carving its neighbourhoods; each in a
  ring (the core's towers, the frame's mid-rise, the outskirts at four storeys and lower, a geotown's own blocks), a
  park in each, secondary nodes on the spine, mid-rise lining the arterials; its land falling to its water (a shore,
  or water all round: an island). Built as massing: every block's buildings by its segment on terraces that keep the
  streets' grade, lit windows past dusk; near a person's eye (a camera near the ground) its walls dressed at street
  level (geocity/frontage.js): windows in frames on every storey, storefronts with their signs and awnings on its
  shopping streets (arterials and collectors in the core and the frame, main streets, avenues), apartment entries on its
  residential streets, an office's lobby among shops, balconies on some, a cornice; an evocation's detailed facades
  their ground floors dressed the same. Its vehicles are the vehicle registry's, each fleet by its role (geocity/fleets.js): its TRAFFIC on every
  arterial's travel lanes (geocity/flow.js: the family cars mostly, a taxi, a delivery van or truck, a bus, a works
  pickup; a signal at each crossing, vehicles stopping behind its crosswalk on red, queueing, pulling away on green; the
  page steps a lane and draws its vehicles only near the camera; `flow: false` none), its kerbs kept clear; the family
  cars in its car parks; its parking blocks each a yard (`yards`: a bus depot, a works yard with
  its garbage trucks and works pickups, an emergency station with its fire engines, ambulances and police cars, the rest
  car parks); a vacant block by its construction sites their contractor's yard of mixers, tippers and loaders. `geocity: { metro?, extent?, water?, core?, fall?, hills?, heights?, green?,
  streets?, segments?, roads?, grammar?, outskirts?, industry?, highways?, waterfront?, evoke?, at?, along?, play?, profile?, slope? }`: `outskirts` the
  pattern its suburbs are in, out to its edge (`west-coast`, `tropical`, `san-francisco`, `sunset`; a hill city:
  `metro: { from: 'bayside' }`); `industry` its industrial neighbourhoods (`false` none, or `{ share, segments: { works, warehouse, storage, tanks }, block: [least,
  most] }`: a share of the outskirts' neighbourhoods, its land's edge and its shore first; big blocks: a works' corrugated
  hall and its stack, a clad warehouse's docks and trucks, container stacks and silos, a tank farm's tanks, gas spheres or
  a gasholder, and in each a substation of outdoor transformers, gantries and breakers, fed by a line on lattice pylons
  in from the country beyond the land's edge; the sheds of its yards clad in corrugated steel under standing-seam
  roofs); `highways` its expressways (`false` none, or `{ count, lanes, height, along? }`: by default four, elevated on
  piers: a lakeshore expressway over its shore's edge, a crosstown over its arterial farthest from the shore, two cross
  highways over its outermost arterials the other way, flying over the crosstown and joining the shore's; `along` names
  their arterials, 'shore' its shore; each driven by its traffic, the street's lamps and trees cleared from under its
  deck); `waterfront` (true by default, `false` none) its shores reclaimed: a strip out into the water along each, on
  its main shore a boulevard under the lakeshore expressway and a row of the waterfront's own buildings, then segments
  each its way of meeting the water (a quay's granite plaza, rink and moored tour boat; finger piers on piles with a shed
  or a restaurant and boats along them; a restaurant row's patios under parasols; a park's lawn, trees and rock
  revetment along a natural shore, a headland or a cove; a beach's crescent bay of sand under pink parasols and
  loungers, a boardwalk behind; a marina's clubhouse, lot, pontoons and
  boats; timber steps down to the water), a promenade along its edge with lamps, benches and railings, the ground falling
  from the land's edge to the promenade a little over the water. Its details: an industrial hall glazed in a ribbon high
  on its walls and its offices a row of windows a storey; a transformer's can on every fourth wooden pole; on the flat
  roofs of its low and mid-rise buildings air handlers, cell sites, microwave dishes, masts and satellite dishes; cell
  towers in some yards and car parks; aviation lights blinking red on its tallest towers and on each cell tower (the
  beacons channel); `profile` its streets laid
  as a hill town lays them (`true` or `{ walkable, curve }`: the arterials' crossings level, each block between graded on
  one ramp, the land's edges and its shore kept; each neighbourhood's collectors and locals the same inside it; its
  composed geotowns profiled on its ground unless their recipes say; `walkable` names a stretch too steep to walk); `slope:
  { streets: { 'ns-2': 0.04 } }` arterials that climb at their grade, the land under them lifted with them; `grades: { collector, local }`
  the steepest of each neighbourhood street, its `grade` law reading every street by its rank (the arterials the metro's
  `grade`); `roads` each arterial's section
  (`{ lane, parking, bike, lanes, median: { share, w }, oneway: { pairs, lanes }, streetcar: { spine, share, gauge,
  row } }`: four lanes, a spacer on some, one-way pairs of three by the core, streetcars on the spines and some, the
  metro's round lamps, signals, signs, crosswalks, paint, rails and overhead drawn near the camera, with its benches,
  bins, hydrants, hydro poles, street trees and tiled ground); `lively` the share of each ring's blocks going up
  (scaffolding, a crane, hoarding, barriers), parked or vacant; `civic` the places it keeps (`{ worship, cemetery: { <ring>: share }, faiths: { church, mosque, temple }, block }`, or `false`: a church, mosque or temple from the city library on a railed forecourt, a cemetery in its rows); its highways laid in corridors clear of every block; `shops` (as a geotown's) its rows of shops along its main streets and its neighbourhoods' edges walked into, each bay a store behind its own door and a stoop up from its walk (a `shop` anchor each; shops of one size share one inside; a shop on a pad high over its walk has its floor sunk under the pad, `store.sink`), a geotown composed in taking it too; `geotowns` the geotown composed in at any grain, anywhere:
  `{ 'D3': true | { neighbourhood: 'annex' } }` a neighbourhood laid by it (fitted by its ring), `{ 'D3.2.1': true |
  { segment: 'main-street' } }` one block laid by its segment, filled and cropped to the block, all on the metro's land;
  `{ 'D3': { plan: 'machi', layout? } }` a machi in a neighbourhood (the geotown's `plan`), its ports meeting the metro;
  `metro` a card (`lakeshore`, a Toronto by
  its lake; `harbour-island`; `{ from, …changes }`), the rest its settings over it. `evoke` how it is told: `metro`
  (the default, every block to scale), `skyline` (its tall buildings and its water), `neighbourhood` (`at` one, by
  default the core's nearest the seat), `corridor` (`along` an arterial, by default the spine from the shore) or
  `segment` (`at` one block, by default a tower block by the seat): the evoked blocks wear facades (curtainwall,
  punched stone, brick, a tower's shape, lit windows at night), the neighbourhoods round them massing, the rest the
  skyline; `play` `game` (an evocation's default: what a walker covers compressed, never a storey) or `real`. On the live page `cone` (true, or the reach in metres) draws its street on the view cone: its trees whole inside the reach and at their light level past it, its kit while it covers a few pixels, what the `air` has fully taken not at all. The
  answer's `geocity` carries the counts, the ledger, the neighbourhoods (ring, storeys, park, the beyond where a
  geotown joins later), the region graph and the laws (an evocation's `evokes`: the metro to scale's measures). It
  takes play (`entities`, `camera`, `pilot`, `play`); with `destruction: 'physical'` its buildings within a city block
  of the walk's start (the nearest two dozen) break by blocks, as their finishes are made, the rest stay massing;
- a `stage`: `{ geocube, domain }` alone is the whole level: an island, a street on a trail (a domain with a town), or
  a room. Your `meru`, `trail`, `rooms`, `hour` or `town` win over the domain's;
- a level: `{ geocube, domain, nodes }` paints every section, and lays a domain's street on its first trail;
- a game: `style.domain` on the world or on a level. A level on a cube that names domains and asks for none takes its
  heartbeat's, else the cube's first outside. Composed worlds lend the cube's domains to their walks, the ones the
  prompt names first.

Ask for a domain three ways: by name (`'cove-dusk'`), as a change of one (`{ from: 'cove-dusk', hour: 'night' }`), or
composed from the cube's ingredients (`{ terrain: 'cove', structures: 'shrine', hour: 'golden' }`). The answer
(`painted`, the level's `paint`, the specimen's `geocube`) says which domain it got, from whom (the level, the
heartbeat or the cube), and what the cube offered. `terrain: 'x'` is `domain: { terrain: 'x' }`.

## Choosing

Read the cube's offer (the specimen lists its domains with their `reads`) and pick the one whose line fits the level
the task needs: a climb for a summit, a street for a town, a room for an interior. Compose one when none fits, from
the cube's own ingredients. Need a land, a room or a landmark the cube lacks? Add it to the cube (a variant with
`from`), then expand.

## Close-up streets and shop interiors

Use `create_sketch({ title, manifest: { kind: 'geocube', cube, seed, show, ... } })`.
The typed keys below are part of the recipe, not options on the tool itself.
Patch those same paths with `update_sketch`; export the edited ref with `export_model`.

- `show: 'geocity'`: inside `geocity`, set `streetDetail: { at:[x,y], radius, limit?, polish:true }` for bevelled street hardware and existing storefront fascias; `streetSigns: { at:[x,y], radius, mode:'generated'|'numeric', limit? }` for eligible arterial crossings. In board metres, not the legacy fractal-city units. Use a detailed evocation (e.g. `evoke:'neighbourhood', at:'core', junctions:'road'`), not just a skyline.
- `geocity.shopWalk: { path:[[x,y],...], radius?, limit?, destination?, families?, familySeed? }` selects the near window displays along a route. `families:true` gives eligible storefronts their own streetwall proportions; optional integer `familySeed` varies the finish without moving the leases, doors or walk. `destination:[x,y]` picks one threshold for local shadow and warm spill at dusk.
- `show: 'geotown'`: set `geotown.architecture:true` or `{seed:8}` for real upper-window reveals and trim returns on exposed corners. This is off by default and does not move roofs, houses or doors.
- On either show, use `shops` under the active settlement options for furnished walk-in slots. Known bookstore, diner and convenience-store cards get their own floor finish and baked light as part of the slot; there is no separate lighting switch.

- `geocity.streetArt:true` adds the built-in wall-art mix where supported. For hand-placed boards, pasteups, graffiti or murals, use their own manifest batches and the street-art section of the Workbench solid card.
- `show: 'sidemap'` uses `sidemap.zones`. An across zone can set `spawners:2, stations:['rush','swoop']`, `gantry:[{start:5,end:10,rise:1.96,fragile:true}]`, or (on an open horizontal run) `panorama:{theme:'relay'}` / `{theme:'sunrise'}`. A panorama can name a relative PNG, JPEG or WebP `image` shipped beside the level; the procedural sky works without it. Absent those fields, the stock route, encounter placement and sky remain.
