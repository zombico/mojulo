### Unreal handoff: mojulo's toolset inside the editor's agent loop

- **The Unreal handoff carries a plugin, `Plugins/Mojulo`** (content only: nothing compiles). In an Unreal with the
  Toolset Registry (5.8 and later) it registers a toolset any connected agent can call through Unreal MCP: read the
  level record (its markers, seats and contract, in Unreal's own units and actor names), say what is built against
  `handoff.json`, and run the importer. An agent skill beside it carries the ownership rule (mojulo's part is rebuilt
  on every handoff, the developer's level is kept) and how to read a contract. In an Unreal without the registry the
  plugin does nothing, and the headless commands stay as they were.
- **The toolset: `mojulo_toolset.handoff.MojuloHandoff`.** `read_level` (reads the pack only), `status` (opens nothing),
  `import_level` and `probe`. The contract's places and radii are answered in Unreal's centimetres, y the other way, as
  the importer places things. Measured in 5.8.2, headless: registered, each tool answering as Python and through the
  registry, the skill loaded (`handoff-unreal.test.js`, with `MOJULO_UNREAL`).
- **The project file names the Toolset Registry**, so the handoff's Unreal target is 5.8 or later
  (`HANDOFF_UNREAL_TARGET`). Measured: named as an optional plugin, 5.8.2 does not turn it on. A developer on an older
  Unreal takes the line out of their project file; the headless commands need none of it.
- **`look: 'engine'` on `export_model({ engine: 'unreal' })`**: Unreal's own light in place of the page's. Lumen and
  Nanite on, the sun lighting a sky atmosphere, a sky light capturing it, the haze as height fog, Unreal's exposure and
  tone. The page's look stays the default and is what the visual gate measures; the engine's look is held against
  nothing, and its numbers (the sun's lux, the fog's density) are starting points. Absent, the pack is the page's byte
  for byte. Not yet in the tool's listed schema.
- **`writePack` clears more than one folder** (`mojulo/` and `Plugins/Mojulo/`), so a re-handoff leaves no stale file in
  either.

### Unreal handoff: the land as a field, on Unreal's own Landscape

- **`land: 'field'` on `export_model({ engine: 'unreal' })`** hands a level's land as heights and grounds where the
  default hands its polygons. The field (`scene/land-field.js`) is read off the form render's land and nothing else
  (gen-7, the handoff's era): the ground's corners rastered to a height map, the layers they weigh and the trail's
  mask as each ground's weights (the atlas's layers: rock, scree, soil, sand, path), the corners' solved colours as a
  colour map, and each ground's tile cut from the land's own atlas with the atlas's span and mean. No painted face and
  no setting of the field's own is in it. The parts the field stands for (soil, sand, scree, the trail) leave the GLB;
  the rock (a cliff under its relief, the boulders) stays polygons, the terrain run under it. A level with no form
  land (a painted stage, a room, a town of streets) has no field and says so. Not yet in the tool's listed schema.
- **`handoff_land.py` lays it** on the Landscape of the developer's level as a Landscape Patch: one actor of mojulo's,
  the height map in a patch edit layer of its own, so a re-handoff writes the patch again and what the developer
  sculpts stays in their layers. A second patch under it levels the rest of the Landscape to the field's lowest, so
  the template's own hills do not stand round the land. The importer makes the level from Unreal's Open World
  template the first time (its Landscape, at the field's spacing, its own sun and sky removed). Measured in 5.8.2 on
  an island's trail, headless: the ground read back at a lattice of the field's points stands at the field to a
  median under a centimetre; laid twice, the patch is kept (`handoff-unreal.test.js`, with `MOJULO_UNREAL`).
- **What Unreal's script interface did not give, each measured:** no call makes a Landscape (hence the template); the
  patch's layer cannot be added by a commandlet (hence the full editor, offscreen, as the render script runs); a World
  Partition level opened by a script has none of its Landscape's tiles loaded; a patch laid in the session that
  rescaled the Landscape stands metres off (the importer rescales and saves, the land script lays after).
- **The grounds are drawn as the form render draws them.** The land script sets a material of mojulo's on the
  Landscape: each ground's tile (colour, normal, occlusion and roughness, repeated every `metres`) over its mean,
  times the land's solved colour where the point stands (the trail's path its own), blended by the grounds' weights.
  Of the page's layered ground it leaves the clay, the dress's patches, the scree's dice and the wet line. The
  Landscape's own paint layers are not used (no script call registers one), so Unreal's layer brush does not repaint
  the grounds.
- **Not done:** a short rock band between two grounds is under the terrain (the terrain there is the band's uncut
  face, and the cut rock stands behind it; seen in stills against the same island handed as polygons); the
  trees and bushes as PCG's (they leave as mojulo placed them, an actor each); the grass's lengths and drifts; the sea
  past its plane; and the eyes gate: stills were taken, nobody has passed them.
- **The engine's look leaves mojulo's clouds out.** `resolveHandoff(sketch, { clouds: false })` drops the painted
  clouds' cards from the handoff (the ledger's `left.clouds` counts them), and `export_model` asks for it with
  `look: 'engine'`: Unreal draws its own, a VolumetricCloud the importer stands where clouds were left out. The page's
  look keeps the cards, for a level that wants them low-poly.
- **A green land's field is green, and its grass is Unreal's to grow.** On a land with undergrowth the field carries it
  as a ground over the soil (the page's share of it, less where the grass is thin; the page's wander is left out), and
  where the grass grows as a map beside the grounds (`field.grass`: `cover`, a byte a point, none on the trail; its
  share; the blades' colour). One tuft of grass leaves with the level (`form:grass:tuft`, standing where the grass is
  thickest). In Unreal the project enables `PCG` and `handoff_land.py`, once the ground stands, builds a PCG graph
  under the field's folder and a volume over the field that runs it: the Landscape sampled, each point's density the
  grass map, the grown points turned and sized, the tuft spawned on each as instances. The report's `grown` says what
  was built and how many tufts stand, or why nothing was. A bare island's field is as it was: no undergrowth, no
  grass, no PCG.
- **A field's level has one sun.** The Open World template a field's level is made from brings its own sun, sky, fog
  and clouds, and they were never gone: removed in the session that made the level, they came back from their own
  files, so every field level was lit by two suns under the template's sky at any hour. The importer now removes them
  last, from the level opened again, and says in its log how many left and whether any is still there. Seen in stills
  of the bare island at 7 and at 23: the light is the hour's.
- **A night is a colour, not a light level** (the engine's look). A level is played at night, so its night reads: day
  for night, as games light one. Past the dial's day the key is the moon, an eighth of the sun's lux in the level's
  own night colour; it lights the atmosphere, so the sky is a dim blue and the sky light's capture of it opens the
  shadows; the exposure is held (left to itself Unreal lifts a moonlit level to a day's) and a grade takes a little
  colour out and leans blue. Two things found on the way: a held exposure of 0 is a white frame, and a darker night
  (the first try) hid the level. Seen in stills of the bare island and a forest path at 23. Dawn, noon and dusk stay
  on Unreal's own exposure.
- **A trail's colour is the same at every hour** (the engine handoff). The trail's powder is turned toward the light's
  hue, and the form render turned it toward the hour's: at night a pink powder, purple under an engine's blue moon.
  A handoff's land is read `relit`: the powder turned toward the cube's own light, the hour's left to the engine. The
  page's read is as it was.
- **One tree a root.** A forest's far trees are stamped copies of the painted tree (the payload's `repeats`); the
  handoff hid the painted trees' faces and kept their stamps, so a level stood the painted tree and the form render's
  on one root. The stamps of a hidden group leave with it.
- **The grass stands on the ground.** The scatter reads the ground by a ray onto the Landscape's collision: PCG's own
  Landscape data, read in the session that laid the patch, was the Landscape before the patch, and the tufts stood
  metres under it. The volume is always loaded and saved by name, and the report's `grown.off` is how far the tufts'
  feet stand from the field.
- **The grass reads as grass.** Three things kept it from the eye, each found in a still. The tufts pointed into the
  ground: a handoff's mesh is Y-up, and the roll that stands it in Unreal is a quarter turn back, not forward (the
  report's `grown.off` says how far the tufts reach over the field and under it). The blades stood dark on the lawn:
  their normals are bent most of the way up, so a blade is lit as the ground under it is. Their backs came out black:
  the pack's materials draw both sides and Unreal turns a back face's normal over, so the tuft's material draws one
  side and the blade carries both faces. The tuft is fuller, darker at the foot, five a square metre, and the scatter
  thins by a noise on the grass map before the cut. Still a hard line where the grass map stops at the trail.
- **Nanite only where it is drawn.** The engine's look built every mesh for Nanite. On a machine whose renderer has
  none (a Mac under an M2: seen on an M1 Max) each mesh then drew its reduced fallback, and a crown of loose leaves
  reduces to specks. The importer builds Nanite where the machine draws it (`MOJULO_NANITE` says it outright) and
  writes every triangle elsewhere; its log says which.
- **Tried: a crown's leaves, a multiple** (`leaves` on the handoff, 1 by default; not on the export tool). Each clump
  of a crown stands that many times, the copies set off within its reach, turned and a little smaller; the wood, the
  trees' places and their names as they were. A forest path at 8: its crowns from 1.18 to 9.46 million triangles
  drawn, a closed canopy in the stills, without Nanite. No frame times were taken.
- **Joined segments are one Landscape.** A planned map (a glyph map a geocube paints: its segments, its walk, its
  joins) hands off as ONE field on the map's own frame, and a zone's field is the same land where they overlap (a
  test holds both). Laid in Unreal as one Landscape: four segments of a trail walked with no seam, its plants, stones
  and grass with it. Not done: the map's exits and gates as markers, the land past the map's rim (the backdrop's
  ridges and the map's haze show round it), and a map much larger than this one, which waits on its stones and
  plants standing as instances.
- **The instance sets are instances.** The handoff's stones and plants came into Unreal as an actor a copy. The
  importer now makes each set's copies the instances of one component (their transforms as imported) on one actor and
  removes the copies' actors; a set Unreal will not instance stays as it came, and `MOJULO_INSTANCES=0` keeps every
  copy an actor. A forest path: 12 actors where there were 4,573, the picture the same. The GLB still carries a node a
  copy, so the import itself is no faster: a set's copies as a list an importer instances directly is what a city of
  a million stones waits on.
- **A set's copies as a list.** `resolveHandoff(…, { copies: 'list' })` leaves each stone and plant set one GLB node
  (its first copy, which names the mesh) and hands every copy's place, turn and scale to the adapter; the Unreal pack
  writes them as `copies.bin` (a row a copy, mojulo's frame) with a record in `handoff.json`, and the importer
  instances each set straight from its rows. The conversion to Unreal's transform is measured against Interchange's
  own import of every copy of a forest path: the instances from the list and from the nodes are the same to rounding.
  The forest's import went from 161 s to 116 s. The default is still a node a copy, and the export tools do not offer
  the option yet. Not tried on a city.
- **A scene's repeats in the list too.** A city's windows, blinds, shop fronts, scaffolds and parked cars are the
  scene's own repeats, not instance sets, and stayed a node a stamp: a city of under a kilometre a side came into
  Unreal as tens of thousands of actors over half an hour. With `copies: 'list'` each repeat stamped more than once
  now leaves one GLB node under a name of its own (one group is many repeats': a window's every size) and its stamps'
  places in the same list; the importer instances them with the collision and materials the copies had. That city:
  under a hundred actors, the import in a minute and a half, every placement the same as the actor-a-stamp level's to
  a tenth of a centimetre. A listed set no imported node names is a warning. The full-extent city, its land as mesh:
  well over a million copies and stamps in the list, the import in minutes, under two hundred actors. As a field it
  does not resolve: the height map of a land that size at the field's spacing runs the process out of memory.
- **A night of a cube's own is a night in Unreal.** The importer knew a night by the level's hour, and a cube that is
  a night by its own light (a city under its moon) writes none: it came in under a day's sun. The level's record now
  says `key: 'moon'` where the cube's outside is moonlit and no hour is written, and the importer casts its night on
  that. With it, two things a city showed: the groups that are a night's own lights (lit panes, a lamp's lens, a lit
  shop: the record's `glows`) give off their colour at night, and the sky's fill is raised at night, so a moon's
  shadow is not black. A forest's night under trees reads further for it. A street was still dark: a city's lamps
  cast no light.
- **A street's lamps are lights.** The painted city marks each lamp's lit lens with a face and paints the pool under
  it; the handoff now carries a point light under each lens, in the lamp's colour, at a strength that lights the
  ground under it to the solve's level 1, with no shadow of its own. Under Unreal's night a street lamp keeps its
  share of the moon's light. A city under a kilometre a side has several hundred, each an actor. The street reads.
- **Lumen only where Nanite is drawn.** Frame times, measured for the first time (the level run as a game from a fixed
  camera, on an M1 Max, which draws no Nanite): a forest path stood at a few frames a second, four fifths of each
  frame Lumen's scene update, and at several times that with Lumen off. Where the importer finds no Nanite it now
  puts an unbound volume in mojulo's sublevel that says no Lumen; the project's settings stay the developer's, and
  a machine that draws Nanite gets no such volume. The same measure on a city says its cost is elsewhere: every
  instance in view is drawn in full at any distance, and from above a full-extent city is a few frames a second.
- **A thing is drawn as far as it can be seen.** Under the engine's look each instanced set is drawn out to a multiple
  of its copies' size and no further (a pebble leaves a street away, a tree's crown past a kilometre;
  `MOJULO_REACH`, 0 for none); a grass tuft to a fixed reach, and out of the distance-field shadows; a street lamp
  lights to a fixed reach from the eye and fades out. Measured as frame times on an M1 Max, the level run as a game:
  a full-extent city seen from over it went from a few frames a second to well past a display's rate, its street
  from under twenty to the high twenties; a night city's street on a field with grass from under ten to the high
  thirties, the grass's distance fields having been half its frame and its lamps a fifth. The stills are the same
  but for a park seen from far above, which is its ground without its tufts. No simpler far mesh is made yet.
- **A night's fill where there is no Lumen.** The night's raised sky fill was set under Lumen, which keeps the sky out
  of a street; with Lumen off (no Nanite) the same fill reached everywhere unshadowed, a pale blue wash that drowned
  a lamp's own light. There the fill is a quarter of it and turned from the sky's blue toward neutral: a lamp's
  pool is warm on its pavement again, a wall its own colour. A full-extent city resolved since the night's marking
  comes in as a night with its lamps: thousands of them, each an actor, and the import several times as long for it.
- **Play starts at the level's spawn.** The level's record says where a player spawns and the importer made it a
  marker only: Play began at the world's origin, under a field's ground. The importer now places a PlayerStart at
  the first spawn marker, a little over the ground.
- **`stones: 'scatter'`: the scree's stones are the engine's to scatter.** `resolveHandoff(…, { stones })`, `'placed'`
  as it was. On a field with scree each stone set leaves as its first stone, a mesh, and `field.stones` says what the
  page stood: how many, what that comes to a square metre of the field's scree, and for the small stones and the
  ones big enough to cast their share, their radii and how far a centre stands over the ground. The land script
  builds a PCG graph beside the grass's (`PCG_MojuloStones`, a volume `MojuloStones`): a point kept as often as the
  ground there is scree, turned, sized, lifted, one of the class's sets by how many the page stood of each. The
  list beside the GLB is the plants' alone. On a forest trail the engine stood about four fifths of the page's
  count; the page's own lie about a quarter off the scree, a trail's rubble, which does not cross, nor the ground a
  trunk has claimed, nor a face too steep. The frame is the same either way. Not reachable from an export tool yet.
- **The scattered stones lie by the page's own rules: a trail's rubble, no steep face, no claimed ground.** With
  `stones: 'scatter'` the field carries a map for each thing a stone lies by (`field.stones.maps`, an image each
  beside the grounds'): the scree, and a trail's rubble by its distance to the trail (thickest just past its edge, a
  few on it), a point one or the other, whichever is the greater. Both are nothing where the field is too steep to
  hold a stone (read off its heights) and in ground a trunk, a boulder or a bush has claimed (a claim narrower than
  a cell takes its cell). A class is now what its stones lie by and their size, with its own count a square metre of
  its map, so the engine's die against the map stands about the page's count. The land script scatters each class by
  its map and adds no rule of its own. On the forest trail the engine stood within a few in a hundred of the page's
  count, the trail's verge has its small stones, and the frame is the same. A stone's size is drawn evenly between
  the radii most of the page's have, where the page's lean small: the engine's run a little larger.
- **Unreal's own way is asked for at the door.** `export_model { engine: 'unreal' }` takes `land` ('mesh' | 'field'),
  `look` ('page' | 'engine'), `copies` ('nodes' | 'list') and `stones` ('placed' | 'scatter'), each checked there. The
  handler took the first two and the schema said neither, so no agent could reach them; the last two were code's alone.
  `stones: 'scatter'` without `land: 'field'` refuses and says what to pass. The result's `next` says what to run after
  the import when the land left as a field, and names the four words when a level with land was exported the plain
  way; the note describes the engine's look when that was asked for. The tools/list pin moved by the four clauses.
- **The land step runs in Unreal 5.9 as in 5.8.** 5.9 took two calls off the objects the land script used: a PCG
  component's `generate` (generation is now scheduled through the PCG editor subsystem, whose result the script keeps)
  and the Landscape's list of edit layers (read for the report only, now reported as missed where it is absent). The
  script takes whichever the editor has. Measured on the forest path through `export_model` with all four words
  (Apple M1 Max): 5.8.2 and 5.9.0 both lay the field, grow 37,308 tufts and scatter 2,060 stones. 5.9.0 drew it slower
  with the same settings (about 50 frames a second where 5.8.2 drew 67 near and 58 mid; the clouds and the temporal
  upscale each cost more), not traced. A first import in a new Unreal rebuilds its shader cache (18 minutes here).
- **A pack that can be packaged for a platform without Interchange.** Two things of the importer's stopped 5.9's web
  build of a handed-off level, and both are gone from every pack: the project file no longer names `Interchange` (on by
  default in the editor, and a project that names it cannot be built where it is not supported), and the importer takes
  Interchange's import notes off the components it placed (it deletes and imports whole, so nothing reads them).
- **Tried, not in the pack: the forest in a browser tab, by Unreal 5.9's web platform** (experimental; Wasm and WebGPU).
  The Launcher's 5.9.0 on a Mac has the platform's tools and not its libraries, so it took an engine built from source
  (about 75 minutes, 85 GB with its dependencies) and emscripten 6.0.10; the project stays content-only. The handed-off
  forest, with the two fixes above, cooked and ran in Chromium on both of the platform's mobile renderer tiers: the
  Landscape, its ground, the PCG grass, the trees and the scattered stones drawn, the volumetric clouds not. The page
  reported a 103 MB download (a Development build; the engine's own wasm is about three quarters of what is staged) and
  drew its first frame in about half a minute served locally. Safari and a Shipping build were not tried.
- **Left as it stands.** Not built here, and known: the field is made in one piece (a full city's field fails in
  mojulo's own step; tiles are the fix, and joined levels follow from them); the engine's scattered stones stand upright
  and evenly where the page's lean and cluster; a land step that crashes leaves no mark in the pack; scatter is unseen
  on a mountain level or a city; nothing was measured where Nanite and Lumen run; a handed-off level has no pawn to
  walk it, and a game's rules stay the web build's.
- **Tried, not in the pack: plants by PCG, through the editor's own MCP server** (Unreal 5.8.2, the valley-morning
  path's field). With `ModelContextProtocol`, `AllToolsets` and `PCG` enabled in the project, the full editor run
  offscreen with `-ModelContextProtocolStartServer` serves its tools over HTTP on this machine, and a client outside
  it built a graph with them: the Landscape sampled, each point's density read from the field's soil weights (placed
  by the field's own origin and cell; the points' densities match the map), the points on soil kept, turned and
  scaled, and the handoff's beech (wood and crown) spawned on each: points on the terrain and off the trail. The
  spawned trees were turned the wrong way (below) and were not told apart from mojulo's own in the captures.
  What it showed: a handoff's plant mesh is Y-up in its own space, so a spawner rolls it a quarter turn back (the
  trial rolled it forward, which points it into the ground: found later, on the grass); a graph saves
  as an asset, its volume in the level did not save through the scene tools; and nothing here needs Epic's Claude
  plugin, only the editor's server.
- **The contract's places are markers** (`handoff-level`): a lap's checkpoints and an exit to reach each stand in the
  level as a marker of kind `place` with its radius, in every engine's handoff, so a rule built in the engine finds its
  places in the level and a re-handoff moves them under it. The contract keeps them as numbers too.
- **Cut-outs leave as cut-outs.** A tile the page cuts out by its alpha (a grass blade's card, a cloud's: the
  payload's `cutouts`) is glTF's `MASK` at 0.5 in every engine's handoff GLB, where it left opaque and an engine drew
  the whole card. Unreal's importer gives those a masked, two-sided master (`M_MojuloLitMasked`). Seen in stills of
  a painted meadow in 5.8.2: the blades and the clouds stand free of their cards.
