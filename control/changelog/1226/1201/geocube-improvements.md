### The geocube toward a stylised look: the frame law and the cube's air

**The frame law: a rendered frame measured against a look.**

- `era/frame-law.js` measures one rendered frame the way a person reads a look: its values (black point, median,
  highlights, clipping), its colour (mean chroma, the shade's hue and chroma), its sky (share and the colour at the top),
  its depth from the frame's rows (the far band's value and chroma against the near band's), and where its detail sits
  (a Laplacian of lightness by fifth, read at a common width).
- `frameLaw(readings, { look, shot })` holds the readings to a look's bands, for the shot the frame was taken with
  (`chase`, `vista`, `low`, `close`). The `stylised-day` look's bands were measured off five reference frames of a
  current-generation mascot platformer. A law that does not apply to the shot is left out.
- It advises and stamps, a machine gate: `pass` or `warn` with what was seen, never a refusal. It is the eyes gate's
  measure, not its verdict.
- `node scripts/frame-law.mjs <image[:shot]>…` runs it on PNG, WebP or JPEG files (`--look`, `--shot`, `--json`).
- Nothing draws differently: no page, kernel or pin moves.
- A sky-coloured pixel is not the only sky the frame law sees: a painted cloud (near white, almost no colour, short of
  the clip) is sky too, and a far land blown out to the clip stays land, so the law still sees it.

**The cube's air: the far greyed at the land's value, in either era.**

- A cube may name its outside's air, `light.air` (`true`, or `{ radius?, colour?, sun?, kind?, height?, glow?, blur? }`,
  `era/cube-air.js`). Its page is seen through the air channel (`scene/channels/atmosphere.js`) in either era, so a
  painted gen-6 page takes it too. A recipe's own `air` stays gen-7's alone, as it was.
- **The knee:** `radius` is the play's radius (40 m unless said). The air is clear inside it, takes a fifth of a far
  thing's contrast at the radius and 85% at three times it, so the land past the play is greyed and its seams hidden.
- **The colour:** solved at the land's own value (its grass and floor in OKLab), in the sky's hue at the horizon, at a
  low chroma. The far is greyed, not paled toward white. `colour` takes a hex instead.
- **The sun:** the air toward the sun warmed to the key's hue and a little lighter (`sun: 'key'` by default, a hex, or
  `false` for one colour every way). The air channel takes it as `toward`; a page that does not ask carries no byte of it.
- On a painted page the sky's cumulus cards stay clear of the cube's air, as the dome does.
- A cube with no `light.air` draws as it did: no page, kernel or pin moves.

**The cube's stylised sky: light, nearly flat, cyan-azure over a lavender horizon.**

- A cube's `light.sky` may be `{ stylised: true | <hue> }` (`era/cube-sky.js`): its zenith a light cyan-azure, its
  horizon about the same value a step toward violet with less colour, never near white, in the cube's own sky hue (its
  palette's) unless a hue is named. It solves the zenith, the horizon and the fog a page without the cube's air hazes
  toward. Both eras' skies read it: the painted dome, and the gen-7 sky's hue and gradient.
- `light.sky.clouds` (OKLab L, 0.8 to 0.99) is how light a painted cloud is at its lightest: the cloud ramp scaled
  under it, its hue and chroma kept, so a cumulus card stops short of the clip.
- The frame law's sky is blue and light (L 0.75 and over), or a little darker and well coloured (L 0.6, chroma 0.05):
  a far land greyed into a blue air at the land's value is land.
- A cube that names neither word draws as it did.

**The light's turn: each colour's shade its own, turned away from the sun.**

- A cube's `light.turn` (`true`, or `{ shade?, lit?, hold? }`) builds its outside's land ramps turned by the light
  (`era/look-facets.js` `rampFrom`'s `turn`). A colour's dark stops turn away from the key's hue (a green toward
  blue-green, a warm earth toward red) and keep their colour. Its light stops turn toward the key (a green toward
  yellow-green, an earth toward gold) and stay bright rather than pale. Absent, every dark end leans to the one
  `colour.shade` hue, as it did.
- The defaults (shade 45°, lit 60°, hold 0.9) were measured on the toy hill through the frame law. Its greens turn +15°
  to +27° from lit to shade, where the reference frames turn theirs +16° to +31°. A gen-7 page lights its land as
  material and does not read these ramps.
- The frame law's `shade-leans` (the darkest tenth's hue) is gone: it read what a frame is made of (the references' darks
  are their earth), not how it is shaded. `shade-turns` reads it instead. In each material family the frame holds
  (greens, warm earths), it measures the turn from the family's lit to its shade, away from the sun's yellow, with its
  colour held.

**The light's glow: the sunlit colours lifted toward white, the page bloomed.**

- A cube's `light.glow` (`true`, or `{ top?, lift?, bloom? }`) lifts its outside's land ramps toward white. The lightest
  stop goes to `top` (0.95 unless said, where a plain ramp's is 0.86), and the lit stops under it are eased up by `lift`
  (0.55; `rampFrom`'s new `lift`). Its pages take the finish's bloom where the recipe names no finish, in either era, so
  what is painted past white (the sun's disc, a glint, an emitter) glows. `bloom: false` keeps the lift alone.
- A painted face's lit colour is its palette colour, so a frame's highlights come from a pale lit material in the palette
  or from an emitter past white, not from the cube's light. The glow lifts the ramps and lets the bloom catch what is hot.
- A cube that names no glow draws as it did.

**The calm and the motes: the frame busiest where the play is, the air seen to be there.**

- A cube's `calm` (`true`, or `{ near?, reach? }`) softens what stands near the eye on its outside's pages, in either era:
  4 css pixels at the eye, running out by 20 m. The frame pass draws it with the same disc it softens the far with
  (`frame-pass.js` `near`), and a near thing never smears onto the land behind it. On the toy hill the chases' near fifth
  falls to 0.35–0.58 of their middle's detail, where the reference frames' play holds 0.4–0.53. A page that does not ask
  carries no byte of it.
- A cube's `light.air.motes` (`true`, or `{ count?, size?, colour? }`) hangs a sparse field of sunlit motes over the play
  (900, 0.1 m, from just over the ground to 8 m round the walk's spawn), drifting, in the air's sun side lifted toward
  white. It is drawn by the motes channel a room's dust uses.
- The gust's sheen on the grass needed no new word: a cube's `wind` lays it on the live grass already.
- A cube that names neither draws as it did.

**The frames: a stylised day's cameras.**

- A cube's `frames` (`{ chase?, vista? }`) are the cameras its games are played through.
  - `chase` (`true`, or `{ behind?, eyeH?, lead? }`) lays a follow camera on the hero (a 3D platformer's steered chase
    with it) as `playscape/hero-chase.js` `STYLISED_FRAME`: the eye 7 m behind and 4.5 m up, looking 6 m ahead and about
    15° down on the play, at the subject's own look height (a mascot's centre). Its steering and lock are kept.
  - `vista` (`{ rise?, level? }`) stands a level's first look 4 m over the chase and looks level toward its place
    (`levels.js` `framedVista`), where the plain first look is a 16 m crane looking down onto it.
  - A game on a cube with no frames plays through its cameras as it did.
- A geocube recipe's still may be `ground` (`GROUND_STILL`): `low`'s eye at a figure's knee, looking along the land 7° up.
  `low` looks up a quarter of its run and sees mostly sky. A still's framing is `stillFraming`, pure.
- Measured through the frame law on the toy hill:
  - the ground still's sky 0.28, where `low`'s is 0.75 and the reference low frame's 0.27–0.29; it passes every law
  - the stylised chase's sky 0.004 (the reference chase's 0.00) and its far greyed ×3.35, where `HERO_CHASE` greys it
    ×2.78
  - the level vista's sky 0.28, where the 16 m crane's is 0.00 and the reference vista's 0.45

**The look: `stylised-day` and the bright meadow.**

- A new look, `stylised-day` (its card the sixth-gen era's `mojulo-day`, read off the reference frames with the frame
  law). A high-key day: a warm key at 52° (lower than a hard noon), a lavender-blue fill, a thin air in the stylised
  sky's horizon, and the stylised sky as its dome. Its look card pairs it with the island plaza's rooms.
- A new geocube, `bright-meadow`, wears every one of the stylised day's words on that look, in gen-6:
  - the air, blue-violet at the land's value with motes in it
  - the stylised sky with its clouds short of the clip
  - the turn and the glow
  - the calm
  - the frames (the stylised chase, the level vista) and wind
  - a sunlit cream near white (L 0.96), yellow-green grass, warm earth and one turquoise accent
- Measured through the frame law across its cameras: its medians 0.75–0.81, every shot's shade turned, the vista's sky
  0.48 (the reference vista's 0.45), the ground still passing every law. Its chases reach 0.939 where the look asks 0.95.
- The cube's air takes `chroma` and `hue` for its solved colour. A dusty day's air is near grey (0.03 unless said); a
  clear day's far hills are a blue-violet (the bright meadow's 0.07 at hue 260).

**No hats, and the cliffs' own relief on every trail.**

- No rock wears a hat and no cliff lip a fringe. A boulder is drawn in the rock's own tiles to its top and a cliff's lip
  is the land's edge, on every isekai land, painted or polygon, in either era, so a rock reads right from every side.
  The `hats` word is read and has no effect: a recipe that wrote it still draws. A new level's trail is no longer
  written with `hats: 'lips'`, a genre's hero row no longer writes `hats: false`, and the meadow's principle says so.
  Every page with an isekai land's rocks or cliffs changes.
- The massif's wall relief (thin beds, a hard bed bulging, a parting recessed, a bed's foot undercut, a grain of noise)
  is lifted into `local-meru/face-relief.js`. The massif draws as it did, warp for warp.
- A trail's ground, and a cube's outside or terrain, may name `face` (`true`, or `{ beds?, bulge?, undercut?, grain? }`
  at a trail's scale: beds 0.7–1.5 m, bulge 0.32, undercut 0.36, grain 0.24). Its cliffs are cut at their thin beds'
  partings and every corner of its land pushed as its place says (none on the flat, so the land stays closed).
- Read as form (gen-7), the face takes no undercut and half its bulge (`FORM_FACE`): the form render's light shows a fold
  that paint hides, a thin ledge's top as grass and an undercut's underside as sky.
- A trail that names no face draws as it did.

**Gen-6's falls drawn live.**

- A gen-6 read on the World page draws a trail's falls as gen-7 draws them now: the sheet off its lip, glassy over the
  brink and whitening as it falls, mist at its foot, its brook to the lip and its pool, in the place of the painted
  sheet (`era/water-live.js` `liveBodies`). Its river and its lake stay painted. A still's paint and the exports keep
  the painted water. Gen-7's falls grow on from here, never held to gen-6's.
- Every gen-6 page with falls changes.

**Wider trails, graded on gen-6.**

- Every kit's walked way is about 37% wider: the meadow's 3 m (was 2.2), the bamboo's 2.2, the sakura's 2.5, the
  jungle's 2.6, the nature trail's 3.3. A recipe's own `width` is kept. Every page with a trail changes.
- A gen-6 trail is graded, not one flat colour (`era/isekai.js` `TRAIL_GRADE`). Its ribbon's lanes are cut across at
  0.4 and 0.75 of the half width (`nature.js` `trailFaces`' `across`). Its value runs from a worn pale middle, which
  wanders slowly off the centreline, to a packed shoulder and a darker edge where the grass meets it, under dusty and
  damp patches a few metres long and a fine mottle.
  - On a painted land the lock keeps the trail on the soil's ramp, so its value turns its hue: cream down the middle,
    brown at the edges.
  - On a polygon land (a geocube's paths), held to no ramp, the edges and damp patches also warm and the middle and
    dusty patches grey. The dirt fades out across the inner part of the fringe, a ragged reach (`feather`) over a cut
    in the fringe lane (`trailFaces`' `fringe`).
  - The fringe's grass is shaded where it meets the trail.
- Gen-7, a realistic ground and a gritty polygon trail (its own dirt tiles and patches) draw their trails as they did
  (at the new width).
- **The trail library** (`TRAIL_GRADES`): every way wears as its kind. A trail's grade is its surface word's, its way's
  rank's on a glyph map (`level/path-ranks.js`), or trodden snow's where snow lies (`trailGradeOf`). Each kind has its
  own wear (how pale its middle, how its edge meets the grass) and its own tone. A surface word leans the trail's hue
  but keeps its value, so without a tone every stone word read as the same beige-grey.
  - earth: the grade above.
  - path: an earth footpath off the trunk; the grass takes more of its edge back.
  - trace: a game trail worn into the grass; barely a middle, patchy, the grass reaching in.
  - gravel: gravel and ballast; flatter across, speckled, paler and greyer, a crisper edge.
  - sand: pale and warm, wind-patched, drifting far into the grass.
  - laid: every other surface word (setts, flags, a stone road, brick, paving…); polished at its middle, kerbed and
    shaded at its edge, darker, no drift.
  - snow: a way trodden through snow; greyed and packed down its middle, no warmth.
- A glyph map's ways are graded too, by their rank: a map hands each tile's way its `rank` (`level/grid-scene.js`), and
  a tile's ribbon is cut across as a trail's.
- Where a glyph map's ways meet (a crossing, a T, a bend, a door), one way's grass fringe is no longer laid over
  another's trail: each fringe lane is cut back to the land outside every way's trail, so the ways meet as one ground
  (`nature.js` tileTrailFaces). Painted and polygon maps both showed the green patches before.
- The live grass keeps 0.2 m clear of the trail's edge, past its cells' half-diagonal (was 0.1): a wide trail's chord
  on a bend reached a cell.
- A walled town's curtain takes in the civic buildings standing within 25 m of its houses (a castle's keep, a hall, a
  temple; `era/stage-buildings.js`), not its houses alone. The castle's keep had stood inside its curtain only by
  half a metre, and the wider trail moved the houses past it.

**A glyph map's ways laid as worn, not ruled.**

- A map's ways stray off their grid lines (`era/out-tile.js` tilePath's `shape`). Each runs as a C or an S picked from
  the level's frame and seed, held to its line, in place and in heading, at every edge's middle, so two tiles' ways
  still meet straight across their seam.
  - An I and a T's through way are one line from edge to edge; a T's stem runs to wherever its through way's middle
    has strayed. An X is two such lines. An L's arc strays a little too.
  - How far a way strays goes by its rank (`level/path-ranks.js` `WAY_BEND`, a share of the tile): a track 0.06, a
    footpath 0.075, a trace 0.09. A road, and every way in a town (whose street's houses stand by it), stays straight.
- A T's and an X's inside corners are rounded by fillets: ways of radius 2.5 × the way's half width (`WAY_FILLET`),
  tangent to both legs, so the ways flare into one another rather than meet at a right angle.
- A dead end opens into a cul-de-sac (`CUL_DE_SAC`): a round place at its end, its radius 1.9 × the way's half width
  and 2.4 m at the least (so a trace's is a clearing too), joined to the way by a soft fillet. A map's walk most often
  starts at a dead end, so a way starts from a place, not from nothing.
  - Its width is read as a way of rank's widths are, so the grass, the rocks and the trees stand clear of the circle,
    and the grade wears it pale at its middle and packed at its rim.
  - The ribbon is rounded past its last station (`nature.js` tileTrailFaces), its trail and fringe lanes laid as rings
    of the round place.
- The page, the map's laws (paths clear, paths dry), its paths kept clear of solid flora and its ends (the spawn, a
  bend walked on its arc) all lay the same ways (`wayShape`). A junction's fillets are no tile's middle.
- Every glyph map's page changes.

**A way worn as its world wears it.**

- Trail wears (`era/trail-wear.js` `TRAIL_WEARS`): beyond the meadow's beaten earth, how a way is worn in its world: the
  marks walkers and wheels leave on it, the ground its edges throw up, what the wind lays over it. Each has its grade
  from the library, and these layers:
  - **snow**: three walkers' boot prints pressed into it, in its blue shade; banks ploughed up along both edges;
    snow blown back across it in streaks. Only where the snow lies.
  - **regolith** (an airless world: the Moon, Mercury, the airless plain): a rover's two ruts either side of the worn
    middle (the grade's `ruts`, its lanes cut finer so the tracks have edges); an astronaut's boot prints; a low lip of
    thrown dust along its edges; no warmth.
  - **dust** (an airless world with dunes: Mars): regolith's ruts, prints and lip, with sand drifting over it.
  - **sand** (a sand surface): soft footprints, and drifts where dunes lie.
  - **loam** (a damp forest floor: bamboo, the jungle): dark mud, its trodden middle darker than its shoulders;
    puddles holding the sky inside a wet rim; prints in the mud; leaves shed along its verge, green and dried.
  - **earth**: the meadow's, as it was.
- A trail takes its world's wear: snow's where snow lies on it, else its kit card's `trail.wear` (the airless plain's
  regolith, dust where dunes lie; bamboo's loam), else sand's for a sand surface, else the earth's. A recipe may name
  one: `trail.wear` (`era/trail-dress.js` readTrailDress, a trail setting in `out-trail.js`).
- Each mark takes the colour of the lane under it as drawn (the polygon land's graded, the painted land's baked); on the
  painted land a print is held to the soil's ramp with the trail. The banks are the land's own faces, lit and ruled with
  it, in the fringe's ground (the snow's in the snow). Banks and drifts are the polygon land's; the painted land wears its
  grade and its marks.
- Every page on an airless world, the bamboo kit, the jungle cube, or with snow on its trail changes; the meadow's and
  every other green world's draw as they did.

**A glyph map's ways in every world.**

- A glyph map's worn ways (their stray, their junctions' fillets, their cul-de-sacs) and its wears are one: a map in
  any world lays its ways as worn and wears them as its world does (the airless plain's and a planet's ruts, prints
  and banks; bamboo's and the jungle's mud, puddles and leaves; the sakura's and the alien night's earth). Measured on
  one map in eight worlds: the airless plain, bamboo, sakura and the alien night kits, and the Mars, Moon, jungle-haze
  and gothic-night cubes.
- A way's banks (`nature.js` trailBerms) stand on no way's trail. Where ways meet, one way's bank ends at the other's
  edge: the banks no longer run across a crossing. A junction's fillets are banked on their land side, so its corners
  are banked round, and a cul-de-sac is banked round its end.

**A hero mound: one mountain painted at mid distance.**

- A trail's `mound` (`true`, or `{ shape?, side?, distance?, height?, width? }`; `matte-paint/hero-mound.js`) stands one
  designed mountain ahead of the walk, its landmark. It is an arc of cards round the play, `distance` metres past the
  land's far edge (10 unless said), its foot sunk under the near land.
- It is a sixth-gen matte painting, painted in code to a PNG its key alone describes, so it is byte-identical on any
  machine and follows the world it stands in.
  - Its skyline is cragged.
  - A dome gives it a lit half and a shaded half.
  - A **peak**, a **crag** and a **massif** are real terrain (`matte-paint/terrain-mound.js`): a height field the
    land's own landform operations shape (`polygonizer/landform.js` peaks, strata, joints, and its erosion), seen
    side-on from the play behind a floating horizon. Its ridges, gullies, ledges and crests are the terrain's own, so
    no two read alike: a peak is eroded ridges, a crag sharper and jagged, a massif terraced in hard and soft beds.
    Rock is painted where it is steep and grass where it lies back; snow lies over its snow line where the slope holds
    it. Each paints in about half a second, once per key.
  - A **mesa** stands on ribbed walls over a talus apron.
  - Rock is painted on its heights and its steeps, grass below, from the world's ramps; it is lit by the world's sun as
    it falls on each column; it is hazed toward the far ramp, more at its foot.
- The page multiplies it by white, so it is lit as the land is, and the cube's air lies over it as over the land.
- Absent, nothing is drawn: the word is opt-in.
- A painted far *range* (every far ridge as a strip) was tried and is not kept. At 120 to 260 m the cube's air takes
  its relief, and on a page without that air the flat stepped ridges read better.

**A painted backdrop: ranks of mountains, snow, mist and happy little trees.**

- A trail's `backdrop` (`true`, or `{ peaks?, snow?, trees?, mist? }`; `matte-paint/backdrop.js`) composes the walk's
  background as a background painter does. It is opt-in.
  - The back rank: one or two tall peaks, capped in snow over a wandering snow line, white where the sun finds it and
    blue in its shade.
  - The middle rank: lower peaks off to a side.
  - Mist lying in every valley's foot, thinning up the slope.
  - A painted tree line along the land's edge in front: rows of firs one behind another
    (`matte-paint/tree-line.js`), each fir a stack of tiers lit along its sunward side, the back rows paler through
    the air, mist along their foot.
- The backdrop is sized from its world's own picture, never in fixed metres (`planBackdrop`'s `scale`).
  - The tree line's firs are half the world's own trees' height, as the kits' far skirts draw their distant clumps,
    so the near trees stay the picture's measure: the meadow's 4 m firs behind its 6 to 10 m trees, bamboo's taller,
    sakura's shorter. Each row's height, its spacing, its mist and the strip's height follow from them.
  - The mountains' heights scale with the world's own nearest far ridge (the meadow's 40 m top is the measure, held
    to 0.6 to 1.6 of it).
  - On a land with no green (an airless world) it is ranks of mesas, bare.
- Each piece is a hero mound's card arc (above), painted coarser the farther it stands. The back rank's mountains are a
  peak and a crag in turn, the middle rank's a massif. Measured on the meadow stage: about 200 KB of textures a page
  (about 5% of it), 162 more quads, and about 0.2 s more to build the first time (painted once and kept by its key).
- The mound painter takes `snow` and `mist` (`matte-paint/hero-mound.js`).

**Far things: a destination, a waterfall, a lake, a planet.**

- A backdrop takes four more words, each opt-in, painted as its mountains are, in its world's colours and sun
  (`matte-paint/far-things.js`):
  - `landmark` ('keep', 'tower', 'ruin'): the walk's destination on the horizon. A keep is a curtain wall, a great
    tower and two lesser, with cone roofs in the world's roof red and smoke rising from the keep. A tower stands alone
    with a lamp lit near its top; a ruin is broken columns and a fallen lintel. Each is in the world's stone, lit on
    the sun's side, on a grassed knoll. It stands before the middle rank, 28 to 44 m off the walk's line to the side
    the mountains leave open, so the stones ahead do not hide it; its height is a share of the back rank's.
  - `falls`: a waterfall down the middle rank's first mountain (`matte-paint/terrain-mound.js` `falls`): a white
    thread from a third of the way down, streaked, spray widening at its foot.
  - `lake`: a strip of still water at the back rank's foot, its top barely over the land: the sky held in it, the far
    shore's dark reflection, the sun's glints.
  - `planet` ('earth', 'ringed', 'moon'): a world high in the sky, lit on the sun's side; an earth has oceans, land,
    cloud and a rim of air; a giant has its ring. Drawn as sky, so a cube's air leaves it clear.

**The horizon: the backdrop asked for by a world, its landmark the place ahead.**

- A gameworld's style (the world's or a level's) takes `horizon`: a painted backdrop's words (`true` or `{ peaks, snow,
  trees, mist, landmark, falls, lake, planet }`), laid behind every trail stage of the level (`gameworld/levels.js`).
  It is named `horizon` because a world's `backdrop` is its lore (`lorecube/backdrop.js`).
- A landmark may be `'ahead'`: the place the walk leads to, painted straight past the trail's exit (`at: 'exit'`). A
  trail's stage takes the first place after it, a building, a town or a city (`aheadLandmarks`), seen as
  `landmarkOfPlace` says: a keep for a castle or a fort, a ruin for a crypt, a tomb or a lair, a tower for the rest (a
  temple, a town's spire). A stage alone resolves it to a tower at its exit.
- A landmark also takes `{ kind, at }`: `'side'` (off the walk's line, as before) or `'exit'`.

**The painted backdrop in gen-7.**

- A trail's `mound` and `backdrop` (and so a world's `horizon`) are drawn on a gen-7 page as on a gen-6 one: the same
  mountains, tree line, landmark, waterfall, lake and planet, in the world's colours and sun.
- Each painting is keyed `form` there and graded as form before it is hung (`matte-paint/era-grade.js` `FORM_GRADE`:
  deepened and its colour widened), since gen-7's frame lifts and greys what it draws. Measured on the toy hill's back
  mountains: the same mountain 201,195,199 on gen-6 and 201,199,203 on gen-7, where ungraded it read 211,210,215.
- A planet is its own sky group, `isekai:planet`. Gen-7 hides the painted sky's cumulus (`isekai:cloud`) for its own,
  which took the planet with it. A cube's air leaves it clear as it does the clouds (`scene/channels/atmosphere.js`).
- Gen-7's far structures (`scene/channels/far-structures.js`) leave a backdrop's cards alone. They are a painting
  already, and its stand-in, baked from the cards' white fill, drew a white slab where the tree line stood.
- Every backdrop's card arc stops a little short of wrapping round beside the play (±0.3π), and each card stands on the
  land under it, so no card's sunk foot shows where the land beside the play falls away. The tree line's firs reach
  0.6 m under their foot, no more.

**The painted backdrop on glyph maps.**

- A glyph map takes `backdrop` (a level's words, or a world's glyphs; a world's style `horizon` reaches its map stages
  too, a map's own words over it). Its backdrop is built once, by the tile that rings the map, round the whole map (or
  its zone), aimed from where the walk sets out toward the map's goal (else its farthest way's end; else north)
  (`level/grid-scene.js` `mapBackdrop`). Its cards are kept whole wherever they stand, never clipped to the tile's square
  (`level/map-scene.js` `placed`).
- A map's landmark `'ahead'` is its goal's place, painted only where the goal lies past the page (a zone whose goal
  stands in another zone). A goal built on the page stands there itself.
- The backdrop's builders stand on a FRAME (`era/isekai.js` `backdropFrame`: a middle, the land's edge ahead, ahead and
  to the right, the land's height), a trail's or a map's, and lay their arcs with one builder (`arcCards`).

- **The world's layout** (`gameworld/megaworld.js` `worldPlaces`, `worldBearing`): every zone of a megaworld stands
  on one world plane, solved from its rings, with joined zones about a `WORLD_STEP` apart. A mandala's rings are
  concentric round its core: the first ring outermost, and each inner zone beside the outer zone it joins. A chain bends
  gently, a hub's spokes stand round its home, and an open world is one ring. A zone reached only aboard (an isle)
  stands two steps out across the sea or the sky. Only the seed turns the whole. From here a page can read every
  other zone's bearing and distance. No page draws from it yet.
- **A zone's far signature** (`gameworld/far-signature.js` `farSignature`, `farSignatures`): what a megaworld's zone
  looks like from another zone's horizon, read from its own level and never written by hand. It reads the zone's first
  outdoor stage, its kit resolved as the stage builder resolves it, and gives:
  - the ramps it is painted in;
  - its silhouette (`FAR_SILHOUETTES`): mesas for an airless or dune world, the sea for a coast, a deep tree line for a
    forest or grove, a massif for an upland, crags for bare rock, else peaks;
  - its landmark: a building's (a crypt's ruin, a castle's keep), its goal's place, or a town's spire;
  - its ridge and tree heights (the scale the backdrop sizes by), its snow and its water.

  A zone with no outdoor ground of its own (a dungeon) stands as its landmark in the world's look. Nothing paints from
  it yet.
- **How high a zone stands, and its far look said** (`gameworld/far-signature.js`, `gameworld/megaworld.js`):
  - Each signature carries `rise`: its land's height (a mountain land its ridge, a mesa land lower, a wood its canopy,
    the sea none) or its landmark's, the higher. Whether a far zone is seen is its rise against its distance and the
    land between, not a rule.
  - A designer can say a zone's far look on the megaworld (`far.<zone>: { silhouette?, landmark?, rise?, look?, why }`)
    where what is read from the level is the wrong choice or makes no sense. A citadel on a mountain its map does not
    show is the example. `why` is required, a far look that sets nothing is refused, and `farLaws` advises where one
    only restates what the level reads.
- **The horizon composed by bearing** (`gameworld/far-horizon.js` `horizonOf`; `matte-paint/backdrop.js`
  `planHorizon`, `sizePiece`; a backdrop's `slots`): what one zone of a megaworld sees of the rest.
  - **Visibility is geography.** Each other zone stands at its bearing from the page's way on. It is seen where its
    rise clears the land between and it is tall enough at its distance to paint. A low core behind the ring before it
    is hidden; a citadel on a mountain is seen from every field. A hub's far spokes follow the same rule.
  - **Edges.** The gaps no zone covers are the home zone's own land.
  - **Budget.** At most six slots a page: the core first, then the zones a way joins, the ways aboard, the rest, the
    edges.
  - **Painting.** Each slot is painted on the backdrop's frame turned toward it: its silhouette in its own colours
    under the page's own air, as tall as it stands in the sky (painted stronger, held under a max). Its landmark stands
    on its mountain's shoulder; a tower stands where the way to it is shut, and water before an isle a ship reaches.
    Nearer zones are painted nearer, so depth keeps its order.
  - **No change without slots.** A page without slots draws as before.
- **The horizon laid on a megaworld's pages** (`gameworld/levels.js`): a megaworld whose backdrop is on (a world's or a
  level's `horizon`) lays each zone's horizon on every painted backdrop of that zone, a map's and a trail's alike. Its
  way on is the frame's aim: a map faces its goal, a trail its walk. A backdrop that brings its own `slots` keeps them;
  a world without a megaworld, or without a backdrop, is as it was. Far zones are now painted 48 to 110 m out, past the
  kit's own near skirt and short of its first ridge, so a small one reads as distant land, not a rock at the edge.
- **The horizon's laws** (`gameworld/far-horizon.js` `horizonLaws`): the machine gate over every zone's horizon. Each
  law advises and none refuses; a page's own ride its stage's order as `concern: 'horizon'`.
  - **horizon-reciprocal.** A zone seen from here sees here back at the reverse bearing. One way only is geography
    where here stands lower, the other's sky is full, or a hill stands before it. Between zones a way joins it does not
    hold, since the player walks from one with the other on the sky and looks back for it.
  - **horizon-depth.** Where two slots share a bearing, the nearer zone is painted in front of every piece of the
    farther (its landmark, the water before it).
  - **horizon-overlap.** No two slots share more than half the narrower's arc, unless the farther stands over the
    nearer (the core's keep over a ring's ridge).
  - **core-seen.** Whether the core stands on this sky, and if not, what hides it. A background is sometimes just a
    background; a designer who wants it seen says its rise on `megaworld.far`, with why.

  The laws found two faults in the composer, both fixed. Past 3.8 steps every zone was painted at the same distance;
  now a farther zone is painted farther, toward 118 m, never reaching the kit's first ridge. And a zone that cleared the
  land before it by a hair took a slot to show a sliver; now a zone is seen only where it clears that land by half a
  degree.
- **The horizon rendered, and its air** (`matte-paint/backdrop.js` `planHorizon`): a three-ring megaworld (meadow,
  snowy uplands, dunes round a citadel on its mountain) was rendered from a zone of each ring, in gen-6 and gen-7.
  - **Directions hold.** From every zone the citadel's keep stands toward the goal, and the zone it was reached from
    stands behind it. The same sheet reads the same in both generations.
  - **Measured.** At most six far zones a page, about 100 KB of painted textures (under 1 MB decoded), lighter than
    the generic backdrop they replace, and byte-identical on a second read.
  - **The air thickens with distance.** A far zone's mist now follows its true distance: a zone four steps out takes
    the page's whole mist, a nearer one its share, never under 30%. The core seen from the ring round it stands as
    crisp as its keep.
  - Painted distance past its band runs on over two steps toward 118 m, so even a far corner of a large world stands
    behind every nearer zone.

- **The horizon drawn in layers** (`matte-paint/backdrop.js` `planHorizon`): no far card's foot is ever seen. Every
  landmark is drawn whole at the back, with its land's card before it and its foot under that land's crest. A tower on
  a summit stands behind its mountain, lifted to just under the crest; over the sea, with no crest, it stands on the
  water. Before, a landmark was perched on its mountain, two cards meeting along a seam the eye could see, and it read
  as a sticker that floats. A new law, **horizon-feet**, checks it on every page.
- **A desert stronghold** (`matte-paint/far-things.js`, landmark `stronghold`): a hold set on a broad butte of its
  stone, drawn as one form in two-point perspective from a single planned station (`STRONGHOLD_STATION`: a level eye at
  its foot, a three-quarter turn, a long lens). It is too far off to change as you move, so it is never redrawn. Its
  butte steps down to a shoulder and a shelf, banded in strata, and its domed drum and towers sit on top. It is lit from
  the station by a raking key, so the faces part into a lit side and a shadow side. A hold carries its own rock: it is
  its zone's mountain, lifted, with rolling foothills before it covering its foot.
- **One skyline in the foreground's light** (`era/isekai.js`): on a page carrying its world's horizon, each far zone is
  painted kin to the local stone (its own colours a cast over it) and the page's own far ridges lean toward that rock.
  The nearest lean most, the farthest keep the sky's haze. A far landmark takes its slot's distance mist like the land
  it stands on, so a far hold reads as far as its mountain.
- **Cliffs on a glyph map** (`level/grid.js`, `cliffs`): a glyph map can ask for its regions' steps to stand as
  cliffs, as a sketched map already could (`level/map-cliffs.js`). Where two regions' rises stand a cliff's drop apart
  and no way crosses between them, the land steps there. A draw with a bluff beside its trail is one row of glyphs.
- **Fixed.** A solid roof's edge band now meets its roof at any floor height (`era/solid.js`): a house on a raised
  floor rounded its ridge two ways and left the roof open. The board-over-a-level test now stands its goblin on ground
  the wider trails leave standable.
