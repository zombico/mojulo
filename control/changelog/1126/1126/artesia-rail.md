### Fable of Artesia, its new game: the world of Ceres as a chain of regions, each in its own light

Fable of Artesia's game, made new: an action RPG in the Link to the Past and Link's Awakening mould, its heroine
silent, a fixed chain of regions each opened by the dragon freed in the one before.

- **A village under the hour** (`era/village-look.js` `villageHour`, `VILLAGE_HOUR`): a storybook town's houses take the
  level's hour as its land does. Toward night they are dimmed to a third and drawn toward the night sky's hue, so a
  night town reads as night and its lit windows are the warm things in it. By day (the sky's `day` at 1) every byte is
  as it was. Before, the houses stood at noon's brightness under a night sky.
- **A world map laid as a region** (`gameworld/world-map.js` `worldMapLevel`): three opt-in words, each absent as
  before.
  - `names`: its blocks' names, by their place on the walk.
  - `climax`: the foes its climax stands (a region's dragon).
  - `opening: false`: a region come into later, nothing taught. A breath, then a pair on its way out.
- **Ceres, the rail's world** (`gameworld/artesia.js`, the `fable-of-artesia` rail's starter).
  - **The story:** Artesia, chief of the royal guard and second in line to the throne of Ceres, is cast out by a
    facsimile of her brother, the prince, whom the wizard Olric holds in a crystal prison. Olric dominates the
    dragons through the Royal Amber. She frees them region by region and reforms the Amber from their shards.
  - **The regions** (`REGIONS`, a row each, in order):
    - Lagoona, a lagoon coast at noon (the storm dragon);
    - Athlan, highland terraces in the afternoon (venom);
    - Letzo, cold peaks in a pale morning (rime);
    - Khabar, desert badlands at golden hour (ember);
    - Imperial City, the capital at night (the hydra, Olric's last).

    Each is a world map (`regionLevel`): its blocks named, its storybook town, lit at its hour, on its own cube
    (`regionCube`). That cube is the world's, with the region's land (a biocube: coast, upland, alpine, desert, bare;
    Letzo's snow) and the world's palette moved by the region's shift. The level's land is read whole from its cube,
    so a block's own shift never reached the ground. Every region shares the world's palette seed (the one stamped,
    else settled from the world's seed), so each is one palette moved, never a palette of its own. Only the first
    region teaches the controls.
  - **The chain:** the regions are a megaworld chain. Each way in is shut until the shard freed in the region
    before is held.
  - **Laid from the rail:** a locked Fable of Artesia pitch composes Artesia as before (hero, feel, arsenal, style,
    interface, sound) and lays the regions in place of its one map (`pitch-start.js`).
- **A dragon named on a map** (`gameworld/foe-casting.js`): a beat that names `dragon-<id>` is cast as that dragon
  of the boss shelf, standing as the boss stands, on that map beside its roles. A map that names none casts as
  before.
- **A lair grants its keys** (`gameworld/levels.js`): a boss's lair grants the keys its world's ways keep there into
  the bag as the boss is brought down (the game channel's `wins`). A freed dragon's shard is the next region's way
  in. A lair that keeps none, as before.
- **Snow on a map** (`era/geocube.js`, `era/stage-buildings.js`): a glyph map's tile under a snowy cube carries the
  cube's snow onto its polygon land, as a trail does, so a region's cover lies on every tile of it (Letzo's). A
  building stands on the snow as on the ground it covers. A cube with no snow, as before.
- **The atlas of a world of world maps** (`gameworld/atlas.js`, `atlas-illustrated.js`): a world whose levels are
  world maps now draws as one map. Before, it was refused.
  - **Each region:** its blocks are stops along its walk, and its towns and its keep stand at theirs.
  - **Its boss's lair:** stands at the walk's end where its climax calls one, drawn on the painted map as a cave's
    mouth in a crag and named for its boss ("the Storm Drake's lair").
  - **The regions** are joined by their gates.
  - **Its trees by its biocube:** a coast's palms, an alpine land's conifers, a desert's or a bare land's few trees
    and more stones.
- **The plains between the towns** (`gameworld/world-map.js` `plains`, `PLAINS`): a world map may lay open blocks
  between its first zone and its town.
  - **The ground:** a road runs straight across each. A band camps beside the road, off it, and holds no way shut:
    fought, or ridden past.
  - **In Ceres:** each region lays two (Lagoona's dune plains and reed flats; Letzo's white plains and frost fields;
    Khabar's salt flats and red steppe), so its towns stand further apart. None asked, the map as it was.
- **Seimos on the plains** (`level/grid.js` region word `ride`, `gameworld/levels.js`, `worlds/world-scene.js`,
  `worlds/mount-units.js`).
  - **A ridden land:** a region that says `ride: true` is open country. The world's horses stand on a map's pages
    only where their blocks are ridden (the plains), and a map's page now lowers them as a controllable world's
    does. Ceres's world keeps one: Seimos, grey, who comes when called.
  - **Fighting on foot:** riding hands the stick to the horse, so a band is engaged only on foot, Seimos left
    standing.
- **A horse called** (`worlds/controllable/mount.js`, `scene/channels/mount-ride.js`).
  - **The rule:** a mount may say its `name` and `call: true`. H whistles (`mountCall`): the nearest free horse
    comes to its rider on foot on its own stick, turned toward them, checked by its stopping distance, and stands
    inside its reach to be got on.
  - **The prompt** offers the call by name ("H call Seimos") when no horse is in reach. A page with no horse that
    comes when called emits as it did.
- **A rider's cloth on any body** (`polygonizer/hero-flow.js`): the cape's cloth replays a clip the body plays
  clamped, a rider's legs stretched to the irons, never refusing it. A clip that reached as solved is replayed as it
  was.
- **The approach: the game begins on the coast road** (`gameworld/artesia.js` `APPROACH`, `gameworld/world-map.js`
  `approachLevel`).
  - **One block before Lagoona:** Ceres's chain now starts on the coast road, its way on to Lagoona an open road.
    Artesia comes up it in Seimos's saddle. She is taught the controls with getting down first, then moving, looking,
    the jump and the sprint.
  - **The ambush:** goblins hold the merchant Rhayu up the road, out of sight of where she arrives. One comes first
    (the blow), then two more (the lock-on and the dodge), the way on held until they fall.
  - **Rhayu:** a cast member made from words (a stout man in a merchant's russet). Won, he thanks her in the talk box
    (she is silent) and walks to the road's end; the quest "The road in" reads "Follow Rhayu to the harbour village".
    At Lagoona's first page he says where they are, and the quest is done.
  - **Every region is come into, nothing taught:** the approach teaches, so Lagoona is laid `opening: false` as the
    rest are.
- **A lone block** (`level/plan.js`): a plan whose route is its one segment, crossed edge to edge (in at the west edge,
  out at the east), its edges its gates. Every plan of two segments or more reads as before.
- **Getting down, taught** (`level/map-sketch.js` `TEACH.dismount`, `scene/channels/guide.js`): a lesson done once
  the pilot is no horse with its rider up. A guide with no such lesson emits as before.
- **In the saddle from the start** (`worlds/mount-units.js` `ridden`, `worlds/controllable/mount.js` `mount.up`,
  `level/grid.js` `ride: 'up'`, `gameworld/levels.js`): a page whose first block says `ride: 'up'` lays the world's
  horse that comes when called under the hero at the spawn, its rider seated before the first step, no approach or
  getting on. Got off, it stands where it was left until whistled.
- **A story on a map's page** (`gameworld/levels.js` `stageSpots`, `gameworld/story.js`).
  - **Its beats are places:** a planned map's scenario fights and finds are places by their beat ids (the ambush), so
    a moment stands its people at one.
  - **A fight won:** a moment's `when: { won: '<beat id>' }` starts it as that fight's foes are all down; the page
    counts their falls and raises `won:<beat>`.
- **The opening: the story in slides** (`game/flow.js` `slides`, `game/play-cine.js`, `game/play-shell-mana.js`,
  `gameworld/story.js`, `gameworld/game-flow.js`).
  - **A slideshow cinematic:** a flow's cinematic or cutscene may say `slides: [{ say, art? }]` in place of a video or
    a scene. It plays over the game: each slide's picture fills the screen (none: black), its words in the lower
    third with which slide of how many. Any key, a click or a tap goes on, the last into the game; Esc or its button
    skips the rest, unless the step says `skip: false`.
  - **On mana-ui:** a shell with mana-ui draws the words on its `story` screen, in the game's theme; one without
    draws a plain line. A game whose flow has no slideshow carries none of it.
  - **From the story:** a moment in a game slot (opening, prologue, ending) may say `slides` in place of a level and
    beats; the flow plays it in that slot.
  - **Ceres opens on its premise:** six slides (the dragons and the Amber, Artesia, Olric's theft, the prince in
    crystal and his facsimile, her exile, her return), then the coast road.
- **A world map's map and radar** (`gameworld/city-map.js` `planMap`, `scene/channels/map-channel.js`,
  `gameworld/levels.js` `mapUi`, `worlds/world-scene.js`, `scene/scene-three.js`).
  - **The map on M:** a planned map's page, in a game with an interface (`ui`), opens its whole map on M, whichever of
    its pages it is on. Its blocks are the land (a ridden one open country), its ways the roads, its places' buildings
    drawn. Each block is named where it stands, a town marked a house and the walk's goal a star; you, and where to go,
    on it as they move. `ui.map: false` says none, and its other words (`corner`, `views`, `radius`, `icons`) are the
    city map's.
  - **One radar:** its corner shows the land round her with the foes awake on it, and the HUD grammar's scope is put
    away beside it. A city's map is as it was.
  - **In the game's look:** on a page whose HUD is the grammar's, the map mounts mana-ui of its own in the game's theme.
- **The player's pins** (`game/mechanics.js` `pins`, `scene/channels/map-channel.js`, `scene/channels/game.js`,
  `scene/channels/hud-grammar.js`, `gameworld/levels.js` `PINS_SLICE`).
  - **Set on the map:** on a world map's opened map a cursor starts where she stands; the arrows move it, P (or Enter)
    sets a pin there or lifts the one under it, up to twelve a map.
  - **Seen while playing:** each pin on the map and its corner, and its bearing on the compass beside the goal's.
  - **Kept:** each setting and lifting is a flag of its name in the store's `pins` slice (the closed vocabulary's
    flags, a pin standing while its latest setting outnumbers its latest lifting), written as the page is left and
    carried into the region's next page. A world with world maps and an interface declares the slice.
- **Spotting: spot it, pin it, go** (`level/far-view.js` `landmarkOf`, `scene/channels/map-channel.js`,
  `gameworld/city-map.js`).
  - **Landmarks far off:** a world map's page sees each block it does not build by what it is: a town a spire over its
    roofs, a block named for ruins its broken columns, the walk's goal a keep with its smoke rising. Each stands at its
    block's heart, over everything else far off; a block whose middle the page builds is its own and has none.
  - **Named when looked at:** in play, the place she looks at (a block's name, inside a narrow cone of the camera's
    line, 40 m off at least, never the block she stands in) is named under the reticle with its distance; P pins it
    there, or lifts its pin.
- **The far land filled in** (`level/far-view.js` `FAR.wild`, `level/grid-scene.js`): a world map's far land, which
  was bare ground in one colour, wears the page's own colours (its trees' crowns and trunks, its rocks, its trail, its
  roofs, read off its near tiles). Every unsketched tile stands its trees, spreading crowns low over short trunks as
  the near ones are, in groves and clearings (a ridden block's open country a tree at most), and its rocks; the
  ground's tone moves cell by cell; its ways are a trail along each side they are open on; its houses are roofed.
- **Side content: a world map's towns, their trades and their folk** (`gameworld/world-map.js`,
  `gameworld/folk-cast.js` `MAP_TRADES`, `gameworld/artesia.js` `CERES_FOLK`).
  - **Towns of trades:** a region that gives its towns a look (`town`) lays its village an inn beside its hall and
    house, and its town an inn, a temple, a smithy and a shop round its crossroads. A map with no look is as it was.
  - **Townsfolk on a map's page:** a world asking for folk (`characters.folk`) peoples each world map's page from the
    places it stands, each read as its trade (a tavern the inn, a temple the temple, a workshop the smithy, a hall the
    elder's): its innkeeper, priest, smith, trader, elder and households at their doors, talking their trade.
  - **Ceres's townsfolk and sidequests:** every region's village and town are peopled. Lagoona's harbour village's
    elder asks for lamp oil from the inn for the dark beacon; the lagoon town's smith sends her to the trader for
    salt-iron and to the priest about the blade. Each sidequest stands in the first town that holds its people.
- **What people built, far off** (`level/far-view.js` `FAR.built`): a town's blocks far off are a town (two or three
  gabled houses a tile in the page's own walls and roofs, few trees between); the far buildings gabled; a ridden
  block now and then a farmstead (a house and a long barn); a ruin's block its wall stubs; the keep's block walled
  round its edge, open where the ways cross it.
- **The guide's beam** (`scene/channels/guide.js`): the way on's column was a flat, half-clear yellow tube that read
  as a painted band. It is a beam of light now: added to what is behind it, brightest at its foot and fading up its
  height, soft at its sides, narrowing as it rises.
- **A town's works: stone underfoot and walls round it** (`level/town-works.js`, `level/grid-scene.js`,
  `level/far-view.js`).
  - **Paved:** a town's built tiles are laid in setts of stone, each its own tone: a square at every crossing of its
    ways, a lane along each way, a forecourt before each building's door. The grass, the bushes, the boulders and any
    tree whose trunk stands on it are kept off the stone (the live grass's own field cleared there).
  - **Walled:** a battlemented stone wall round the town's block, broken by a gateway wherever a way leaves it, a
    tower at each corner; each run and tower solid.
  - **Far off:** a town's far blocks have their stone ways and squares and a wall of their own, lower than the keep's.
- **The bible's story and regions** (`gameworld/bible-html.js` `regionsHtml`, `gameworld/artesia.js` brief).
  - **A section of its own:** a world chained region to region (a megaworld `chain`) opens its bible on "What happens,
    and where": the premise its brief carries, then a card a region in the order played, its own words, its light,
    its land (and its snow), its towns, its places along its walk, its dragon by the boss shelf's name (or its boss, by
    the beast it is: the hydra), the shard it gives, the key its way in waits on, its plan drawn, and a link to the
    atlas. A Regions tab beside the World map; a world with no chain has none.
  - **Ceres's brief** carries each region's words, the coast road's with them.
- **Every region's sidequests** (`gameworld/artesia.js` `CERES_FOLK`, `folk/sidequests.js` `where`,
  `gameworld/folk-cast.js`).
  - **Where an errand stands:** a sidequest may say `where`, the level whose towns it stands in, so a world of many
    towns alike gives each region its own errands; left out, the first town that holds its people, as before.
  - **Ceres's errands, two a region:** Athlan's bitter well (fen-mint from the inn) and lamps for the pilgrims' road to
    the old ruins (the trader's wicks, the smith's hooks); Letzo's pass bell (its rope from the inn) and crampons for
    the high pass (the trader's straps, the priest's word on the road); Khabar's water for the caravan (the inn's
    skins) and the trader's lost ledger (the inn, then the priest who kept it); Imperial City's word at the gate (to
    the faithful at the inn) and the true prince's seal (the trader's hidden mould, cast by the smith). Lagoona's two
    now say where they stand.
- **The band's variations: new blows and new walks** (`gameworld/foe-families.js` `FOE_WALKS`, `foeWalkOf`,
  `gameworld/foe-casting.js`, `gameworld/foes.js` `walk`, `gameworld/runner.js`).
  - **Walk styles:** a person's or a kin's foe may name how it walks (its entry's `walk`): prowl (low and wary, knees
    bent, short creeping steps), swagger (shoulders and arms rolling wide), lumber (heavy and slow, swaying, head
    down), skitter (quick short steps, elbows tucked), march (upright and brisk, arms swung straight). Each is a walk
    and a jog in the hero door's own dials, made on the foe's own rig; one that names none walks as it always did.
  - **The band's roles walk their own way:** the goblin rank and file skitter, the slinger prowls, the orc captain
    marches, the boss lumbers (a family's `walks`).
  - **Six variants of the band** among the wilds monsters, each its class's mind, its own blow and its walk: the
    goblin spearman (marches in and thrusts), the brawler (swaggers up and punches), the shieldbearer (holds its post
    behind a shield and bashes), the skulker (prowls round cover with a dagger and thrusts), the slinger (skitters at
    its distance and lobs underhand), the orc stomper (lumbers in to maul and stamps the ground round it). A family's
    extra may name its own `attack`, its `walk` and its off hand's arm (`off`). The skeletons march; the minotaur
    lumbers.
  - **The roster across the world:** a world map's own foes are handed out one kind to a fight past the opening with
    the count running on from map to map and round again, so each region meets its own kinds, never every region the
    same first few.
- **A braid of fleurs** (`polygonizer/station-loft-adorn.js` `MOTIFS.fleur`, `polygonizer/outfit-plan.js` `bands`): a
  fleur-de-lis joins the motifs (a tall middle petal, a petal curling out to each side, the tie and three feet). A
  chest's `bands` may name a `motif` (and its `motifColour`), worked as a border along each band in place of its
  stud, its strokes as bold as the band is broad. `motifMode: 'emblem'` lays one of it at `motifSize` (m) on each half
  instead, its own proportions kept: Casval's coat wears two blue braids, a large gold fleur on each half. A band that
  names none keeps its stud, as before.
- **A placket down the front** (`polygonizer/outfit-plan.js` `placket`): a strip each side of the centre line from the
  waist up the front (`width`, `to`), in its own colour, buttoned down each side in the trim's (`buttons`; 0 a plain
  strip): the line that ties a dress coat's front together. Casval's coat wears a blue one through his two braids, and
  gold epaulettes (a plain `pauldron` in the trim's colour) on his shoulders.
- **Casval in Ceres's cast** (`gameworld/artesia.js` `CASVAL`): Artesia's elder brother, the crown prince, a cast member
  written in the hero door's pages.
  - **Her family in him:** her skin, her gold hair, her face's family, the house's gold belt and boot rims.
  - **His build:** a lean, long-legged statesman.
  - **His hair:** a 70s-80s anime mop, its tips flipped up.
  - **His coat:** an ivory dress coat over royal blue, with a blue stand collar, two blue braids each with a large gold
    fleur a half and a blue placket through them, gold epaulettes, and ivory coattails.

  He is seen only as a dragon is freed and in the ending.
- **The waist taken in, outfit laws 3:** cloth hung from the waist now starts on what it is worn over and widens as the
  hips do (`outfit/principles.js` `OUTFIT_LAWS_VERSION` 3, `body-garment.js` `waistEase`). That covers a skirt, a coat's
  skirt and a drape panel.
  - **What it fixes:** under version 2, each of those stood off by its whole ease at the waistband. A long robe over a
    skirt, with panels over both, stepped out at the belt as a shelf.
  - **Minted rows keep their bytes:** they keep the laws they were stamped with (version 2, and version 1's pins). The
    designed pieces' cut on a creature now reads its own laws and never newer ones (`outfit-plan.js`).
  - **Pins:** the outfit-laws pin carries version 3. A statue minted now is re-pinned for its drapery.
- **Piping down the panels' seams** (`outfit/expand.js` role `panelEdge`): a binding on it lays a stripe down both long
  edges of every drape panel worn. Each stripe is the panel's outer column, an eighth of its width.
  - An embroidery has no worked seat there and is skipped with a word.
  - An outfit that does not name the role moves no bytes.
- **Olric in Ceres's cast** (`gameworld/artesia.js` `OLRIC`): the court's high official and its mage, a cast member
  written in the hero door's pages.
  - **His face and hair:** an angular face in his thirties, and light lavender hair swept back and gathered in a bun at
    the back of the head, tied in a gold ring (a hair piece coated in the trim's gold).
  - **His robes:** he is robed head to foot. A plum-black robe to the floor, with violet drape panels piped in white.
    Over it, a short violet mantle opens on two violet braids with the house's gold fleurs. He wears a fleur-worked belt
    and violet gloves.
  - **His staff:** a gold staff with a crescent ring cradling a stone. It is gear, and waits for the cast's equipment
    page.
- **A moustache on the anime head** (`anime-head.js` hair word `moustache`, `anime-form.js`): two locks rooted on the
  upper lip under the nose, each laid over the face out across the cheek and drawn to a point. They are worn in the
  hair's colour, as the parts `hairMoustacheR` and `hairMoustacheL`.
  - **Its words:** `length` (a share of the face's half width), `width`, `droop`, `curl` (the tips turned up, a
    handlebar's) and `lift`.
  - **Absent:** no part, and every head's bytes stay as they were.
- **A hero's designed pieces sized by the figure** (outfit laws 3, `outfit-plan.js` `compileOutfit` `scale`): a hero's
  wings, belt, pauldrons and the rest of its pieces are now drawn at the figure's own scale, its cast's and its stature.
  - **Why:** a hero's plan has no creature neck to read its size off, so under version 2 every hero wore them at the
    canonical size.
  - **Unchanged:** a full-size hero and every row stamped laws 1 or 2 keep their bytes.
- **Ramba in Ceres's cast** (`gameworld/artesia.js` `RAMBA`): Casval's own fairy, the figure a close-up shows.
  - **His size:** the fairy folk are chibi. He is a chibi at a fairy's size on the light register: about 41,000
    faces, from 110,000 for a full-size figure.
  - **His look:** a stout old soldier with an ice-white crop and a curled handlebar moustache. He wears a steel-blue
    tunic over ice-white sleeves, silver pauldrons and bracers, and a belt painted at the hips. His wings are pale
    ice-blue.
  - **On the field:** he is a light at Artesia's shoulder, which is still to be built.
- **A gait at the figure's own size** (`hero-motion.js` `stampHeroMotion` `scale`, `motion-stamp.js`): a hero written
  now takes its gait's lengths at its own size against its cast's (its stature) (`GAIT_LENGTHS`: the stride, the step's width,
  the swing's clearance, the cross, the flight's lift).
  - **Why:** the tables give these for a full-size figure. On a chibi a fifth of a man's height, the full stride carried
    the hip past the leg's reach, and the walk could not be baked.
  - **Unchanged:** the creator's own dials are as given, and a full-size hero strides as before. A hero stored before
    keeps the walk it stored.
- **Wings rooted on the back** (outfit laws 3, `outfit-plan.js` `wings`): a pair of wings is rooted on the trunk's own
  back.
  - **Where:** at the shoulder blades (`WING_BLADE` of the way from the shoulders to the waist), `WING_ROOT` of the
    trunk's half width out from the spine, on the back's surface.
  - **Why:** under version 2 they stood at canonical offsets (28 cm under the trunk's top, 12 cm out, 5 cm behind the
    back), which left a chibi's or any small or narrow trunk's wings beside it.
  - **Unchanged:** rows stamped laws 1 or 2 keep them where they were.
- **A vibe's gait at the figure's own size** (`hero-vibe.js` `resolveMotion` `scale`): the lengths a motion page's vibe
  sets (`GAIT_LENGTHS`) are now taken at the figure's stature, as the hero door now takes the tables'.
  - **Wiring:** the hero's orders pass the looks' `tune.stature` (`hero-looks.js`).
  - **Unchanged:** at full size every dial is as before.
- **Amara in Ceres's cast** (`gameworld/artesia.js` `AMARA`): Artesia's own fairy, the figure a close-up shows.
  - **Her size:** a girl of the chibi fairy folk on the light register. She is a little larger than Ramba, because the
    girl's chibi legs are shorter and this is the least her walk reaches.
  - **Her look:** rose-pink hair in a side tail, big eyes and a smile, a cream top over an amber skirt and tights, gold
    bracers and sash, and pale gold wings.
- **A glow member: a fairy that follows as a light** (`characters.js` cast `glow`, `levels.js` `GLOW_FOLLOW` and
  `glowBody`, `runner.js`, the page's `mesh` body `orb`): a cast member with a `glow` goes on the field as a small
  glowing orb at the hero's shoulder, not as a figure. Its glow is `'#rrggbb'` or `{ colour, size }`.
  - **The orb:** an unlit additive core in two soft halos of its colour, bobbing on the air. It is drawn for almost
    nothing, and no figure is stood for it.
  - **How it follows:** the escort's trail, close behind and to one side (the next light at the other shoulder), at
    shoulder height. It is passive and passes through what it meets.
  - **Joining:** with no `joins` flag it is there from the start; with one it sleeps until the flag.
  - **The close-up:** its looks are still minted, as the figure a close-up shows.
  - **In Ceres:** Ramba glows a cool blue-white from the first scene, and Amara an amber-gold on `freed-amara`.
- **A routed level's bodies lit at its hour** (`runner.js` `levelLit`): the cast light of a level lit by its own cube
  now carries the level's hour beside the cube (`castLight: { cube, hour }`, which the page already reads).
  - **What it fixes:** the hero, the cast and the foes stand at dusk or by night as the land does, where before they
    stayed at the cube's noon while the land darkened around them.
  - **Unchanged:** a level with no hour is as before.
- **The fairies' light** (the page's orb, `index.js` `ORB_LIGHT`): a glow member's orb now lights what is near it a little
  in its colour, through the shot light's `more` hook, on a page that has an orb and carries no shot light of its own.
  - **Its core:** an opaque ball of its colour, so the hue holds by day; its halos still add.
  - **In Ceres:** Ramba's and Amara's colours are a little deeper (`#8cc8ff`, `#ffb43c`), so the two read apart.
  - **Everywhere else:** a page with no orb carries none of the orb's code.
- **A body's own key dimmed after the sun is down** (`color-theorist/cast-rig-core.js` `CAST_RIG_LAWS.night.key`): the
  night law now also dims a body's own key, to `key` of the world's as the night comes on.
  - **What it fixes:** a body took the moon's key, or a dusk's or a dawn's low sun, whole, so it stood lit in a dark
    land.
  - **What the rim reads:** the light before this dimming, the world's own.
  - **Unchanged:** the day is as it was.
- **A companion who leaves** (`playscape/ui/party.js` `leaves`, the cast's `leaves`): a party member with a `leaves` flag
  is gone from the level (`vanish`) when that flag is set or carried in. The flag is carried between levels.
  - **Never back:** once it has left it never joins again; its joins are held on the leave flag and looked at once more
    when every carried flag is in.
  - **In Ceres:** Ramba's light goes out on `ramba-falls`, the flag his last scene in Athlan's ruins will set.
- **Companion lights, never a party** (`playscape/ui/lights.js`, `play.lights`): a glow member, a solo hero's fairy, is a
  companion light, not a party member. The runner hands the level its `lights` apart from its `party`, and the level
  writes them as `play.lights`.
  - **What stays the same:** the same follow, join and leave as a party member's (`party.js` `readMembers`,
    `memberCues`), its cues `light-<who>-…`, its flags carried in the story slice.
  - **Never a party:** it is in no battle (`battles.js` `battleParty` passes it by), in no party list, and it is announced
    by nothing.
  - **Never a target:** its orb is no foe's target.
  - **Ramba:** he has only a leave flag, so a cast member's `leaves` now carries the story's flags as `joins` does.
- **The characters drawn with a thin outline** (`characters.js` `direction.outline`, `runner.js` `levelInked`):
  `outline: true | { colour?, width? }` on the characters' direction inks every level's bodies. Each part's silhouette
  is drawn as line art (the page's toon ink, bodies only, no crease lines), and the world's own faces stay as painted.
  - **Defaults:** `OUTLINE`, a near-black a little warm (`#241a22`) at 6 mm.
  - **Unchanged:** a level that carries its own ink keeps it; a direction with none is as before.
  - **In Ceres:** the outline is on unless its creator says `outline: false`.
- **Townsfolk by name** (`folk/folk.js` folk word `named`, `readNamed`, `nameFolk`; `gameworld/folk-cast.js`): a game
  names the people of a place.
  - **Its shape:** `{ <level> | <level>/<node>: { <role>: name | [name, …] | { name, say? } } }`. The first of a role is
    the name (a list names the second too), and with `say` their own words: a text, a list or pages keyed by their
    path.
  - **A stage's names:** a level's region village and town are its stages, and a stage's names lay over the level's.
  - **Recurring people** keep their own names, and a place with no table is as before.
- **Ceres's townsfolk** (`artesia.js` `CERES_FOLK.named`, `recurring`): every region's village and town peopled by name
  (elder, innkeepers, keeper, smith, apprentice, townsfolk).
  - **The names:** drift west to east as the road does: Celtic and Breton on Lagoona's coast, Latin at Athlan's shrine,
    Balkan, Byzantine and Armenian in Letzo, the Middle East's sound in Khabar, a court of every region's in the
    capital.
  - **Their lines:** each says one thing before the region's dragon is freed and another once its shard is held.
  - **Every town's priest** is the Amber's keeper, Brother Amberin or Sister Amberine as the game's dice roll them
    (`recurring` takes `he` + `she`, as a named person does).
- **Level 1 built and walked alone** (the fixes making Lagoona's first region its own game):
  - **A level's run takes no linked level** (`gameworld/chapters.js` `chapterSteps`): a chain's level names the next
    by its ref (a way out, a gate), so one level's run had taken the whole chain and every town's folk (113 of 123
    steps for the coast road). Another level is never a need.
  - **A skin's hero steps made as the hero they copy** (`design-game.js` `HERO_STEP`, `made.js` `MADE_KEY`): the
    wardrobe's steps had fallen through to the gear door.
  - **Rhayu made:** in the anime head's words (a stout build, short hair). `tune: 'stout'` and `crew` were refused
    there, so he was never made.
  - **The walk steers a camera-moved body in the camera's frame** (`scene/scene-three.js`, the capture bridge's
    waypoint walker): a body that moves in the camera's or the world's frame (`rule.move`) takes the target's direction
    there as its forward and side, read each tick. The tank steering the walker had (turn to it, then go) walked a
    camera-moved hero off at an angle wherever the camera did not face its way, so only levels laid along the camera
    were proved. Every page's capture bridge carries it, so the emission pins moved (re-pinned, dated).
  - **A zone page's way on first** (`gameworld/levels.js` `stageWays`): its gates that lead on along the region's
    route come first, the nearest first, then the ways back, so the walk that proves it (its first way out) takes the
    way on and never the gate it was entered by.
  - **An exported skin downloads only when worn** (`scene/channels/controllable/index.js` `poolFigureBuffers`): with
    skins in the bank, a buffer is pooled only where the hero's own figures use it; a skin's clothes stay in its own
    files, never in the pool every page fetches.
- **Ceres opens on foot, in an exile's cloak** (the first playtest):
  - **A skin worn as the story's opening** (`hero-wardrobe.js` `opening: { level, until }`, `wearOpening`; `runner.js`):
    a skin can be the outfit a level starts the hero in, whatever the wardrobe holds. The pilot plays its copies
    (`<figure>-in-<skin>`), and the hero's own figures are built beside them (`wears`). On the story flag `until`, the
    level re-dresses the hero in their own outfit with a puff of smoke.
  - **A cast op that re-dresses** (`worlds/controllable/cast.js` op `wear { figures }`): a character's body and its
    combat figures follow the map, in place, mid-play. The page builds each figure a character `wears` before play, so
    the change is instant (`scene/channels/controllable/index.js`).
  - **The coast road opens on a scene; play starts in the fight:**
    - Artesia comes home alone with her sword, in the exile skin: no horse and no fairy yet. Ramba joins at the harbour
      village.
    - The level opens on the encounter (the `robe-off` moment, `when: { start: true }`, once). She walks up the road in
      the cloak; Rhayu cries for help, goblins on him; she casts off the cloak mid-scene (`emit: 'flag:robe-off'`), and
      the camera is handed back in her own outfit, in front of the fight. The goblin up first is held on its mark while
      the scene plays (a walk that stays) and handed back to its mind as it ends.
    - The ambush stands a tile up from where she arrives, in sight of it (`world-map.js` `approachLevel` `inSight`).
    - Carried in already cast off (the road walked back to), she wears her own from the start (`flag-carried:<until>`).
    - **Her swings after the cloak** (`hero-wardrobe.js` `dressedLater`, `worlds/world-scene.js`): a figure is baked its
      swings by the body that fights in it, read off what that body wears and draws. Her own outfit, worn only once the
      cloak is cast off, matched no body, so it was baked none, and every strike after the cast-off played no attack. A
      body that wears figures to come is now read again as it will be dressed (its `wear` reaction's map), so what it
      wears later is baked as what it wears now.
  - **No vignette over play** (`artesia.js` `ceresWorld` `ui.theme`): Ceres's interface keeps the world's look (the
    storybook preset an action RPG starts from) without its overlay. That vignette is drawn whenever the HUD is up,
    which in an action game is always, so it darkened the screen's edges throughout play.
  - **The rail casts its foes** (`pitch-start.js`): the Fable of Artesia rail now applies its casting call when it
    pitches the world. Its levels had no foes, so the ambush on the coast road stood empty and nothing happened.
- **The posed cape on a library's clips** (`polygonizer/cape-poses.js` `posedCapePacked`, `worlds/world-scene.js`
  heroFigure), after the posed coat's principles on the fallen-angel rail:
  - **The fault:** a cape or a cloak (`cloak`, `fit: 'cape'`) hangs on strings of its own bones, and an outside
    library's clip knows none of them. The retarget hung each on the bone nearest it (`rig-tpose.js` tposeFrames), and
    on Artesia all of them rode the neck through their neighbours: in play her cape was a board that nodded with her
    head, the same in every pose.
  - **The law:** each library clip carries a cape by its family, as a posed coat's hinges are set (`coat-poses.js`
    coatFamily). It is framed from the trunk (the torso, else the pelvis, the neck or the head), so it turns with the
    chest and never the head, and it is swung back about its top by its family's angle (`CAPE_POSE`): 3° at a stand, 10°
    behind a gait, 24° off the legs on a run, 14° in a fight, 30° flown on a jump. The whole cape turns as one piece,
    since a body drawn as rigid parts (every hero but a realistic one skin) opens a gap wherever two strings turn apart.
  - **Kept:** a hero's own clips (their baked flow) and a hero with no cape, byte for byte.
  - **Ceres:** the exile's cloak is worn off the arms (`arms: false`, as her own cape is), so they swing outside it
    rather than through it, where the cloth on them had torn into shards at her sides.
- **One attack button: the cut string** (`worlds/controllable/combat-melee.js` CUT_STRING, `cutString`): a hero moved by
  the world or the camera (an action game's, Artesia) strikes on one button, its presses running a string of cuts in
  turn: the forehand, the backhand, the overhead to finish, whatever the stick holds. A press inside the window after a
  cut takes the next, a pause starts the string again, and a press made while a cut still swings is kept for its end, so
  a mashed button strings its cuts. The cuts are the variation, never a choice. Before, under such movement every held
  direction struck the thrust and the string was capped at two. A rule may name its own string (`cutString`), or none
  (`false`); a hero that steers its own facing keeps the cut by the stick.
- **A sword that cuts what it is made to cut** (`worlds/held-strike.js` `armHeld`, `BLOW_OF`): a foe's health is the
  hero's blows it takes times a blow (`foes/vocab.js` HERO.blow), but a plain held strike (no moveset to weigh its
  blows) landed its class's raw damage: a sword's 2 against a goblin's 60, thirty cuts a goblin, and a string never
  felled one. A plain held strike now lands the hero's blow by its class (a normal blade's cut one blow, a light's half,
  a heavy's one and a half). A moveset weighs its own, as it did.
- **A foe's own toughness** (`foes/resolve.js` `downs`, a bestiary entry's `downs`): the hero's blows it takes to fall,
  1 to 20, over its class's at its rank. Absent, the class's. And a bestiary entry's `hp` (`gameworld/foes.js`
  standFoe): its health as the game plays it, a number the designer names, over the class's, the rank's and the
  genre's.
- **Ceres's bands** (`artesia.js` `ceresBand`, `CERES_BAND`; `world-map.js` `approachLevel` `waves`): its goblins stand
  at 50 health (three cuts of her sword, a whole string), the coast road's ambush stands three and four more come after
  them, and each of Lagoona's fights with grunts stands two more of them. Its elite is pinned (`CERES_ELITE`): the orc
  captain with his spiked staff, whatever the casting call would choose (the candidate's casting now picks an unskinned
  lurker for that role).
- **The outline round a face's marks no more** (`scene/channels/controllable/index.js` `__inkRigPart`): a figure's ink
  hull on the page took every face of a part, the marks too (an eye's lenses, the strokes, the mouth's interior), so the
  eyes wore shards of ink and the mouth a doubled line. It now takes a part's outlined faces alone (`inkFaces`), as the
  rig preview and the GLB's baked ink do.
- **A firmer nose stroke** (`polygonizer/anime-sculpt.js` `noseWeight`): the anime face's sculpt names the nose line's
  weight (0.5 to 2.5), beside its length (`noseLine`). Artesia's line is a little longer and heavier (1.3, 1.8), so the
  shade under and beside her nose reads.
- **The HUD tells where, not what** (the second playtest: never spoil what is coming):
  - **The way on** (`level/guide.js` `HIDDEN`): a fight, a find, a secret or a climax is shown as the place it is in
    (the segment's name, with the bearing and the metres), never as what waits there. "An ambush on the coast road" is
    "The coast road"; "The first zone's captain holds the drowned ruins" is "The drowned ruins". Its words stay the
    book's (the journey's `say`). A traverse, a climb, a vista and a meet keep theirs.
  - **No count of who is coming** (`gameworld/foes.js`): the wave a fight's falls wake comes without its banner ("2
    more are coming"); they are seen as they come.
  - **A scene hides the whole HUD** (`scene/channels/scene-channel.js`): the game UI's HUD (its hearts, its radar, its
    objective: the HUD grammar's `.moj-hg` and mana-ui's `#moj-mana-hud`) steps aside while a scene plays, as the page's
    own did. Never the talk box, which is a mana-ui root of its own (its choices are pressed in the scene).
- **The hero's wardrobe: cosmetic skins** (`gameworld/hero-wardrobe.js`; `characters.hero.wardrobe`):
  - **The word:** `{ <id>: { name, unlock?, looks } }`. A skin's looks are an outfit build, colours, hair and a headgear
    word over the hero's own, never the body. So its rig is the hero's, and every clip the hero plays (the library's,
    retargeted by bone) plays on it.
  - **The run:** it makes a copy of each hero the levels play (drawn, sheathed, each weapon held) in each skin. Each
    level carries the skins' figures beside the hero's, and the pilot maps each of its own figures to them (`skins`).
  - **Worn before a level, never in one** (`wornSkin`): a level is made in the skin worn. Its figures are the hero's own
    names pointed at the skin's bodies, and every other skin is left out, so the page plays its hero as ever and
    carries one outfit. `resolveWorldScene` takes `skin`, and the world route `?skin=`; none worn, the hero's own and no
    skin at all.
  - **An export** (`skinBakes`) bakes every skin's figures to their own files under `assets/figures/`, shared by every
    level. They are never fetched up front: the page's loader takes the worn skin's files in place of the hero's, from
    its address.
  - **The shell:** a wardrobe on the level list (plain and mana-ui), between levels. Each skin is worn once its
    `unlock` gate holds in the store (the gate a level takes, checked by the game manifest). The one worn is kept with
    the settings, and each level is asked for in it.
  - **Ceres (`ARTESIA_WARDROBE`):** six skins for Artesia over her own body, face and golden bob.
    - Parade Dress, from the start.
    - Tidewalker, Pilgrim, Frostguard and Sandrunner, each once its region's shard is carried.
    - Exile, once Ramba falls.
- **Outfit laws 4: cloth hangs from the body, not from a tail** (`outfit/principles.js`, `outfit/expand.js`,
  `polygonizer/body-garment.js` `legHull` `hangFrom`):
  - **The fault:** a skirt, a coat's skirt or a drape panel took the widest ring it falls from off everything beneath it.
    That included a tail worn above, such as a vest's, a waistcoat's, or a top worn out. A tail's flared hem stands
    wider than the hips, so the cloth held out from it all the way down: an apron over an open vest stood off the legs
    as a board, and a knee coat over a waistcoat belled from the waist.
  - **The law:** under laws 4 the hips' ring is the body's and the legs' garments'. A tail lifts the cloth over its own
    heights only, and under its hem the cloth falls back in at 45°.
  - **Rows minted under laws 1 to 3 keep their bytes:** the pins of version 3 are now held beside 2 and 1. Version 4's
    seeded cards keep version 3's rings, since none hangs cloth over a tail. A law test pins the apron over an open
    vest falling nearer the legs.
- **A place's wardrobe and each one's figure** (`folk/garb.js` `WARDROBES`, `figureOf`; folk `dress`, `vary`):
  - **`dress`:** names how a place dresses over each person's role cut, for every town or by place (a level, or a level
    and its node). The wardrobes are coastal, pilgrim, northern, desert and courtly. Each sets the sleeves, hems and legs,
    the coats, robes, aprons and waistcoats, and gives the coats and aprons its own colours.
  - **`vary: true`:** a person's build reads as their body. A stout one is short and full, a lithe one tall and slight.
    Their own dice add up to 4% of height and 7% of girth. It stays within the tune's ranges and is the same on every
    read.
  - **Trims and headwear** (`trimOf`): a wardrobe finishes every person at the waist (a belt or a sash, in its colours)
    and adds its own detail by their dice:
    - a harbour's broad-brimmed hats;
    - a shrine's amber pendants;
    - a cold country's fur hats (a new headgear card, `furHat`: a deep fur crown and a thick band turned up round it,
      on the game body);
    - a desert's embroidered yoke and headscarves (a hood drawn close over no hair).

    A cloth's pattern shows only on the realistic body's lit export, so the game body's detail is all pieces.
  - **Heads** (`headOf`, under `vary`, on the anime head): each person's hair and face are their own dice's.
    - **Hair:** a style from their sex's wider pool (the head's families and its generic moves, never a named
      character's), at their own length, volume, fringe and part. An elder's is shorter and grey, and some seasoned
      heads are greying. Some older men wear a moustache.
    - **Face:** an eye and a shape from the face moves, their age's cast (a youth's younger, an elder's mature), and a
      little of their own on the head's width, the jaw, the nose, the eyes' spacing and the lower face, each dial
      within its range.
  - **Absent, both add nothing:** the bodies are byte for byte as before.
  - **Ceres:**
    - each region dresses its own way: Lagoona coastal, Athlan pilgrim, Letzo northern, Khabar desert, the capital
      courtly;
    - its folk vary.
