# 3.3 development log

This is the detailed working log behind the 3.3.0 summary in [CHANGELOG.md](CHANGELOG.md), kept as each theme was
written: the theme files (`control/changelog/<MMYY>/<MMDD>/`), oldest first by the day their branch is named for, from
2026-11-26 to 2026-12-08, when 3.3.0 shipped. A theme marked "still to come", "planned" or "built so far" records where
that work stood when it shipped. Add nothing new here: later work goes under Unreleased in CHANGELOG.md, as theme files.

### Artesia's heroine: a stance that breathes, cuts that flow, strings that fork

- **A body standing breathes** (the page's controllable channel): a standing body's idle, and a moveset hero's fighting
  stance, play on their own clock (the clip's seconds, three where it carries none). They had been sampled at the gait's
  phase, which stands still on a body that stands, so a hero's breath froze wherever her last step left it. A moving body,
  a held idle and a clip of two keys or fewer play as they did.
- **The fighting stance breathes** (`polygonizer/hero-swing-body.js` readyClip, `READY_BREATH`): the stance, a breath drawn
  in (the chest up, the knees a little straighter), the stance, the weight let down into the knees, every key on the
  stance's feet. It had been one key held.
- **A move's cloth answers the turn without tearing** (`polygonizer/hero-cloth.js` `CLOTH_SWING`): a moveset's swing turns
  the whole body through a blow in under half a second, and the cape's strings lagged so far behind it that their corners
  tore into shards. A move's cloth now sways off the drape it settles to at a fifth of what the solver gives.
- **The inspired art's off arm has give** (`SWING_STYLES.inspired.offElbow`): the counterbalance is still flung back
  through the blow, but its elbow is never locked into a rod.
- **Artesia's strings fork and flow** (`gameworld/combos.js` `ARTESIA_ARSENAL`):
  - **The blend:** each cut blends into the next over 9 frames (a sixth of a second), not 5.
  - **The forks:** the cuts' tree forks into four strings. L L L ends on the cleave, L L H on a lunging thrust driven
    through, L H on a rising upcut that throws the foe down, and L . L L (a breath after the first cut) turns into a
    rising cut from the other side and then the cleave.
- **The free arm is carried by the turn** (`polygonizer/hero-swing-body.js` counterArm, `COUNTER_ARM`): an art's
  one-handed move no longer places its off arm key by key. The arm is swung by the body's rotation, as a fighter's is:
  - **Coiled away:** as the trunk coils away from the target, the arm reaches forward and across.
  - **Turned through:** as the trunk turns through, the arm is pulled back to the hip, elbow driven back. That pull leads
    the turn and starts the unwinding.
  - **A mass on a spring:** the arm trails a little, overshoots on the pull and settles, then eases back into the
    stance, so a string still chains.
  - **Backhand:** in a backhand it is the mirror, drawn back through the coil and flung forward as the body turns.
  - **Its range** (`COUNTER_ARM.range`, `softRange`): the arm is never raised past the shoulder line or folded over the
    face, and is drawn back only as far as keeps the hand by the ribs. Past about 48 degrees back, the upper arm lifts
    the hand over the shoulder behind her. The elbow stays between the art's floor and a fold no counterweight needs,
    and each bound is eased into rather than hit.
  - **Scope:** a two-handed grip keeps its own off hand; the realistic and action swings are as they were.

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

### The bestiary: foes as bodies with attack cards, lit by their level, a cast of its own for each rail

- **A foe's attack is a card of its own** (`foes/attacks.js`, an entry's `attack`): the class's blow re-skinned, one
  body taking several (a wolf that snaps, the same wolf that mauls; a goblin whose club chops instead of a punch). A
  beast plays the card's strike clip, a person or a kin bakes the card's held swing from what it holds, each at the
  card's timing so the hit lands when the body shows it. Every body says its topology (`foes/fit.js`).
- **Foes walk as their bodies do** on a routed rail (`gameworld/foe-families.js`, Fable of Artesia first): made with
  gaits of their own, their strides measured off the clips they play (`figures/clip-travel.js`), walking on a patrol
  and running in a chase, a beast idling in its relax loop and a flier flying.
- **The foe audit** (`gameworld/foe-audit.js`, `scripts/foe-audit.mjs`): a level's foes read off its page, bodied, lit by
  the level and posed for every state they play.
- **A foe's blow is thrown at the hero** (`foes/zones.js`, the strike zone by height): a goblin cuts low at the legs from
  alternate sides, stepping in and stopping where its club connects; a wolf snaps at the legs; a tall foe brings it down
  from above. Its swing is carried by its whole body (staggered feet, the weight moved, the off hand countering) and its
  hit is its weapon's: reach and cone measured off the weapon's tip, or a beast's head, through the blow.
- **A tall foe's aimed blow never breaks its level**: a strike pitch whose pose the rig cannot stand (a boss's planted
  foot out of its leg's reach) is out of reach to the aim's search (`worlds/world-kinds.js` aimedKeys), which draws in
  to the last it can, where it threw and the level failed to build.
- **A flier dives from the air**: a swooper still rising to its perch, met on the ground where it spawned, climbs before
  it braces (`worlds/controllable/foe.js`), where it braced on the ground and its dive ended where it began; a routed
  flier hovers on its wings at rest. The foe audit reads the states a posed move and a thrown weapon play (`brace`,
  `dive`, `throw`), where it asked for a wind-up and a gun's fire they never play.
- **The minotaur, a bull-kin** (`bovine`: a lineage, egocube/ancestry.js; a kin card, beast/cards.js, a brute that
  stands tall and comes at you head down, hunched, its heavy arms held out, a hump of muscle behind the neck, a thin
  tail, a dark coat; its head the bear's skull re-drawn as a bull's, creature-heads/derive.js: a broad flat poll, a long
  deep muzzle with a wide nose, small red eyes, ears sideways under horns that sweep out and up). Artesia's minotaur
  stands bare with a great axe (the armory's `great-axe`, a long haft, its bearded blade grown to read at a giant's
  hand) and cuts down from its height. Its bull's head is ringed through the nose in brass under great horns that
  sweep out and up; it stands on heavy cloven hooves, and wears a steel breastplate across the middle of its chest,
  bronze bracers and leather gloves on both arms and a wide belt with a heavy buckle: a kin foe's `wears`
  (`foes/packs.js` readWears), the pieces it wears of its own on its bare frame in its sheet's palette, where a pack or
  the adorned are dressed by the principles. It STOMPS: rears up on one leg and drives its hoof down, and the ground
  bursts round it, staggering whoever stands near (the `stomp` card, a second attack whose burst is at its feet as the
  hoof lands, `from: 'feet'`, in the earth's colour; thrown by a folk's legs, `hero-foot-strike.js` FOOT_STRIKES, baked as its
  `fire` clip on its own rig).
- **New words on the shelves**: a kin card's `feet: 'hooves'` (`beast/legs.js` HOOF: the digitigrade foot's two middle
  toes fused into a cloven hoof, flat on the floor, in its `hoof` colour); a `gloves` piece (the hands and every finger
  the body has painted, a cuff at each wrist); a chest plate's `width` (the share of the chest's front width it spans);
  a bracers piece's `pair` (both arms whatever the order, as arm rings).
- **Held gear clears a beast's head as its skin measures it** (`polygonizer/hero-hold.js` headGirth): where the clearance
  rule read every head as a person's capsule, a head girthier than a person's (a bull's skull and muzzle, a wolf's) is
  read off its own parts, and beside it a long haft leans out from its grip past the shoulder, never across the face.
  The minotaur's great axe stood leaning in with its blade at its snout; it stands out at its shoulder. The hero's
  readout says each held item's clearance per clip against the same measure.
- **A taur: a people on a beast's body** (a people skin's `taur: <species>`, `figures/taur.js`): its torso, arms and head
  stood on a four-legged beast's withers in place of its legs, the beast's neck and head gone, one skeleton and one
  skin; it walks, trots and gallops on the beast's gaits and swings on its own, its swing's hit measured off its weapon
  as any; taller than its people, so it strikes from above. Artesia's centaur, the forest folk on a horse with a
  longsword, rides you down and cuts from above.
- **A second attack: a spit, a breath** (an entry's `also`, `foes/attacks.js` SECOND_CARDS): a beast that strikes
  spits a slow ball that bursts where it lands from a few metres out, or pours a jet of fire over the ground before it
  at close range, coming on while it throws and biting once in reach; its round its body's element (fire, venom, shadow,
  frost, storm) and fired from its head in its card's clip, a breath landing as one hit however many of its rounds
  catch you (a weapon's `hitGap`, combat-ranged.js). Artesia's venom drake spits, its fire salamander breathes.
- **Throwers throw** (the `throw` and `toss` cards): the body winds a real throw and the round leaves at its release.
- **Fable of Artesia's cast**: the goblin band (raiders who chop, a slinger who throws) under orc leaders who maul, and
  the monsters of its wilds, never its small animals: skeletons risen from its ruins with rusted swords, a manticore (a
  lion grafted with wings, horns and a dragon's tail by the chimera dial) that bites and breathes fire, gloomwings (a
  bat grown dire and dark) that dive from the air, a chimera (a goat so grafted) and a crystal behemoth that brace and
  charge, a venom drake lying in
  wait in the grass, a fire salamander that hunts (a family's `extras`, each a beast grown by its oozes or a people; a
  people's `arm` from the armory); foes lit by each level's own cube, the target rim only on a lock.
- **Fable of Artesia's swordswoman, cleaned up** (`gameworld/hero-rows.js`, Lucien's lessons in Fallen Angel carried to
  the anime body): her skirt three petals open at the front over the tights, where a front petal hung between the legs
  as a flap; her cape stood off far enough that her collar and her shoulder caps no longer come through it at the back,
  the caps sat close on the shoulders over it; her arms drawn with a shoulder, a biceps and a forearm by a new muscle
  card of the arms alone (`musculature/cards.js` `arms`: a body's arm groups, its chest and what is drawn on it
  untouched), the arm's girth a little fuller.
- **Her neck, belt and cape**: a fuller neck; the cape behind her, hung from a cowl (a new piece, `cowl`: soft rolls of
  cloth draped round the neck, each lower at the front and wider over the shoulders than the one above, a U at the
  throat, lying over a hood worn down where one is; laid as a necklace's loop is, the two now one `neckLoop`); her braid sewn flat (the bands' `standoff` and
  `thick`); a tall belt cinched at the waist, worked with a pattern and clasped at its middle. On the game body a belt
  piece's `tall` (a cincher's band up to 10 cm, where a belt's is held to 5.5, read row by row so it follows the waist
  in), its `motif` drawn as a pattern on its face (a border top and bottom, a row of diamond plates or a zigzag between:
  `beltPattern`, where the motif's threads were dropped) and its `clasp` a round plate centred on its front
  (`beltClasp`), each bound as the belt's face under it. A hood worn down takes its own `wrap` round the throat; a crest
  made `round` keeps a circle's sides at any target (`adorn-tier.js` ROUND_DISC); a polyline's section may be squashed.
- **Her tunic's fronts cut away**: below the belt it is one piece each side, from a split at the clasp round to the back,
  its fronts curving open over her tights as a tailcoat's do (a panel's `hem: 'cutaway'`: its edge nearer the front swept
  out toward its side as it falls, at most 70 degrees; a panel's `width` up to 2, a front pair that meets at the back),
  her top's own hem at the waist.

### Bloomquarry: the dock, the pay and the shop

- Warlords of Mars's third chapter, Bloomquarry (gameworld/warlords-campaign.js): the company's station outside Mars's orbit. No
  fight: the Iron Rose docks while the yard's mass driver throws a chunk of rock down to Mars, the quartermaster says
  the pay is in and the shelf is open, and the hangar opens with the yard's shop. Sortie ends it. The campaign is now
  the Survey, the Escort and Bloomquarry, linked.
- Pay (gameworld/frame-goal.js `operation.pay`): an operation's dollars go into the save's `wallet` as it is won
  (assault-frame/hangar.js `WALLET_SLICE`, `MONEY`), garage or none. The Survey pays $40,000, the Escort $65,000. The
  results screen reads money as money (+$65,000).
- Prices (assault-frame/parts.js): every part has a `price` in dollars; `partPrice(id)`.
- The yard's shop (`airspace.frame.shop`, only in a garage; frame-garage.js): a slot's list shows the shop's parts beside
  the player's own, one not yet owned with its price. Choosing it buys it from the wallet (its price consumed and the
  part granted, on the level's events) and fits it; one the funds cannot cover is said, and nothing is spent. Funds on
  the frame's sheet and the parts screen's title.
- A hangar in a level that opens on a scene waits for that scene's end; Sortie is said on the level's bus
  (`garage:sortie`), an objective's to wait for. An operation may have no groups when every task is an `act`.
- Bloomquarry's props (groundforce/index.js): the mass driver, a docking cradle, a breaker gantry, a hauler, the station
  hub and an ore chunk. Its ground, the `quarry` field form (assault-frame/field.js, geocubes.js `bloomquarry`): the
  belt's rock with Mars large and red in its sky.
- A scene's shot can stand on a bearing (playscape/ui/scenes.js `yaw`, degrees from east round to north, the sky's
  azimuth): what it looks at past its subjects chosen, Mars over the yard.

### The dragons: a family of bosses that share their idioms

- **A family of dragon bosses that share one fight** (`boss/dragons.js`): five dragons the boss director fights (Ember,
  Rime, Storm, Venom and Gloom), each a human boss of the shelf whose laws hold. Every dragon fights in TWO FORMS: it opens
  on four legs (its tail at your legs, its charge, its breath), and hurt to 55% it RISES onto two (its `risen` look, the
  director swapping its risen figure onto its body), wings spread, and fights risen (its wings beaten down round it, its
  dive, its breath) with its SIGNATURE joined (fire rain, ice lances, a lightning lock, venom spat, a shadow swoop),
  relentless at the last. The IDIOMS and their answers are the family's; each dragon IMPLEMENTS them in its element's own
  pattern and words: Ember's breath a gout of flame swept across the arc, Rime's a cone of frost shards, Storm's walked
  down the line strike after strike, Venom's a checker of sick tiles, Gloom's black fire spat round where you stood;
  the tail a lash, a slam whose ice ridge runs out, a thunderclap rolling out. Its rise can bring an arena event (Ember
  sets the hall's rim burning). `dragonBoss(id)` is its boss row, `dragonLaws(id)` the family's laws over its own (one
  language: an implementation is a pattern its answer answers, `ANSWERED_BY`; two forms: each form fights only its own
  idioms, the risen phases wear the risen look). A new dragon is a row.
- **A dragon stands in a game** (`gameworld/foes.js`, a bestiary entry's `dragon`, or a routed family's `boss`): fought
  in its own lair as the hydra is (`gameworld/lair.js`), stood as a human boss of the director's with its two figures
  (`dragon: { id, form }` on the page, `gameworld/beast-boss.js` `dragonFormFigure`), closing to its idioms' reach between
  its moves, its class's weapon left off (its idioms are all it does).
- **A tell language** (`boss/bosses.js` ANSWERS, a move's `answer`): what the body does about a move, its hazard's tell
  drawn in that answer's colour, the same in every boss that says it: roll out of what cannot be blocked, jump what
  comes low, back off from what reaches round it. A move with none is told in its boss's own colour.
- **The dragons' snouts** (`creature-heads/derive.js` `drake-*`, from the dragon's skull): Ember's deep, square furnace of
  a snout with raised nostril bosses; Rime's short, high, pointed face under crests swept back off its brows; Storm's long,
  narrow blade finned down its bridge; Venom's broad, flat shovel with spikes off its wide cheeks; Gloom's long snout
  hooked down at its tip, tusks at its lip. Each drawn and checked all round.
- **The dragons' primary forms** (`figures/dragon-primary.js`, `gameworld/beast-boss.js` `dragonFormFigure(id, form)`):
  each dragon on four legs, the beast its risen form rises from: a monitor lizard's body and walk, grown to a beast's size
  and bulk (its trunk barrelled, its neck and limbs thickened, its tail kept long), wearing what tells the dragon in either
  form: the same head (its snout, horns, crests and eyes, with its neck and jaw), the same wings (spread out off its
  shoulders), the same dorsal spines (in its horns' colour, down its neck, back and tail) and the same scales (the
  body's own light and dark kept, its value the dragon's). Its risen form is grown to stand beside it (the same head and
  the same wings at the same size), towering over the beast it was.

### X2-A78: the mobile refinery and its fortress mode

- Warlords of Mars's fourth chapter, X2-A78 (gameworld/warlords-campaign.js): Rock Hydra's own prospect, the rock the patrol was
  running a line to. It opens on a real briefing: the rock, the mobile refinery the scouts saw and the formations they
  reported (a drone picket, a spider-bot screen, a Jackal pack), never its guns. Capture it: clear the picket and the
  escort, close on it, and it goes into fortress mode; knock out its guns, then its power cells, and hold it while the
  boarding crew goes in, a strafing flight called in. It pays $120,000.
- Bloomquarry's scene gains the breakers on the Rose's rock, the clue (the patrol's trajectory run back to X2-A78) and
  the rearm; Quattro sends the pilot to the holo table.
- A fortress (gameworld/frame-goal.js `operation.fortress`, FORTRESS): a mobile refinery parked on the field, its guns
  and its power cells two part groups (`<id>-guns`, `<id>-cells`) asleep till the task it `wakes` with, when its shell
  rises round it; each part shielded till the task that downs it begins. Its bar the sum of its parts' (the ship's
  carriage at no height); its cells all down, it powers down. A ship's and a fortress's parts are named by a host and
  an each (the ship's ids as they were).
- Its cards (groundforce/index.js): the refinery, its fortress shell, a fortress gun, a power cell, their places
  (FORTRESS_GUNS, FORTRESS_CELLS); the briefing reads the cells as the refinery and the guns as heavy guns, their minis a
  tank and a turret (campaign/holo-minis.js).
- The `prospect` field form (assault-frame/field.js, geocubes.js `x2-a78`): a belt crag's spurs on its own seed.

### Every frame's edge: a retractable titanium composite blade, one cut on its own key

- A frame carries an edge (`assault-frame/pilot.js` EDGE, the frame rule's `edge`, `rules-frame.js`): a titanium
  composite blade folded along its right forearm, on its own key (R, a pad's west face). Pressed, it springs out, the
  frame closes on the locked foe within its reach (straight ahead when none) and cuts once, a melee blow on its bar, and
  the blade folds away; again only after its cooldown, drawing on the generator. A frame's mind cuts with it in close,
  the more the more it presses; an ace in a phase keeps its own told rush.
- Drawn on the page (`scene/channels/controllable/frame-edge.js`, the figure's `edge`, `assault-frame/figure.js`): hung
  off the forearm's bone, out past the fist as far as the rule says, the cut's sweep a crescent of light round the
  frame's front. Heard: the cut's rush of air and steel struck (`sfx-shelf/frame-sounds.js` FRAME_ARMS `edge`). A page
  with no frame carries none of it.

### Frames: no chain stagger

- A frame out of its reel stands with its bar full (rules-frame.js): before, the bar came back from nothing and only
  after a second unhit, so a foe's steady fire broke it again as the reel ended.
- The pilot's frame is steadier (assault-frame/pilot.js `PILOT_STEADY`): its bar twice as deep and refilling twice as
  fast, so foes' rounds and blows stagger it half as much.
- A foe frame fires from a magazine (`FOE_CLIP`): an automatic gun a few seconds of its fire, any other a few shots,
  then its reload (a floor for a gun with none of its own), and its mind fires in bursts. The Rhino's gatling is a
  stream no more.

### The Hydra: a big boss of heads that take turns and fall in an order

- **The hydra** (`boss/vehicles.js`, the first of the big bosses): a many-headed beast rooted in its lair, turning to
  face you, its five heads each an element and an attack of its own (Ember breathes an arc of fire, Venom spits, Rime
  calls hail down, Storm's lightning follows and strikes, Gloom lashes at the chest). Its heads take TURNS round the
  ring: the awake head's eyes light, it attacks, then it hangs low and gasping, its opening, the only time it can be
  cut. They must be severed in an ORDER that is not the turn order; a head struck out of its order shrugs the cut off
  and every head rears at once (its retort). A severed head's turn is skipped; with the last one down its heart is bare.
- **New words on the vehicle shelf**: a part's `order` (its place in the sequence the parts fall in) and `open` (struck
  only in its turn's opening), a state's `head` (a part's turn, passed over once that part is broken), a vehicle's
  `retort` (its move when a part is struck out of order), the `blow` hit kind (a blade's: the director judges a swing
  that lands on a vehicle boss by part, as a round). `outOfOrder`, `nextInOrder`, `turnPast`; the `order-reached` law
  (each part in its place reached in a turn by what is in hand, with a retort). The director says the head to strike
  next (`state.bosses[id].next`), and a way on by parts broken comes before one by seconds.
- **The hydra drawn as itself** (`figures/hydra.js`, `gameworld/beast-boss.js`): a sea serpent's humped body in the
  water and five copies of its rising front fanned round its breast, one skeleton, each head tinted toward its element's
  colour; every neck sways, the awake one rears, strikes as its move lands and hangs its head low and gasping through
  its move's opening (`boss/vehicles.js` turnTimes: the clip timed to the director's own move), where the head's box
  is (a test holds the boxes to the figure). A severed head's neck is hidden (the boss view's bone hook, now a beast's
  too); a vehicle boss with a `figure` stands as a figure-rig and plays its states' clips; no part marks over a beast.
- **Fable of Artesia's boss is the hydra** (`foe-families.js` `boss: { vehicle: 'hydra' }`): a bestiary entry may stand
  as a boss of the boss shelf (`vehicle`, `gameworld/foes.js` isDirected), fought by its director under the foe's own id
  (so a page won by its foes down counts it), its figure built on the page from its row (`{ beastBoss }`,
  `worlds/world-scene.js`), no figure minted for it. Its lair, a level of its own after the castle heights, is next.
- **The hydra taller and set off its ground**: its necks rise 6.5 m, its heads hanging 8.7 m out in their openings (the
  boxes with them); its coils and lower necks drawn toward its own `body` colour (`hydraFigure` `body`, the row's: a warm
  bronze), so it stands off a cold cave's rock.
- **A faced foe on the chase camera** (`worlds/controllable/rules-basic.js` follow `face`, with `faceRate`, `faceMix`,
  `faceH`): the chase held behind its target on the line from a foe, its look lifted toward it, so a boss looms over the
  hero whichever way she turns (a boss arena's). Absent, the chase as it was.
- **The hydra's lair, a level of its own** (`gameworld/lair.js`, `levels.js` lairLevelOrder): a world map whose climax
  calls a boss of the boss shelf has it taken off the climax (the castle heights end at their keep's door, which leads
  on) and fought in a cave chamber after the last page: cold, mid-dark rock under one live fire so the beast stands off
  it, the hero come in at its mouth with the world's own fighting pilot, the chase held low behind her on the line from
  the boss, looking up at it; won by bringing it down. A world whose climax boss is a foe like any, as it was.
- **The hydra's skin read**: a pack's corner colours are linear light, and its tints now are too (they were mixed toward
  sRGB values, washing the body out flat); each tint moves a corner's hue and keeps its value, so the serpent's dark back
  and pale belly read its form under any colour. Its necks SEGMENTED: a seam ring every 0.3 m up each neck, standing
  just off its skin (its girth read off its tube, the fin's spines aside), in the neck's own colour a step down in value.
- **Its heads come at you**: an awake head swings from its place in the fan onto what the body faces, the hero (the
  director turns the body on her), as it wakes, and is held on her through its strike and its opening (the parts' boxes
  moved with them, in front of its breast).

- **A lair lit by itself** (`color-theorist/cave-rig.js`, a manifest's `castLight: { cave }`): a place with no sky draws
  its bodies under the cast rig solved from its own light, the fire's warm key thrown high from one side, the rock's
  cold fill, the floor's bounce, the walls' faint rim (as bright as the place's light, never lifted with a dark body, so a
  thin wing seen edge-on is not lit white). A boss's lair asks for it, so the hero, the hydra and a dragon (both its
  forms, built lit: `animalFigure`'s `lit`, `dragonFormFigure`'s) are drawn under the level's light and not each its own
  baked one: the foe audit's foe-lit holds there.

### What is ground: a land's scatter is decoration, and the ray budget names any that a probe still meets

- A gen-7 land's scatter is no ground, on every page: its stones (`form-land.js`, every page's, where it was a frame
  field's alone), the terrain world's grass, its blown leaves and petals and its plants (`terrain-grass.js`,
  `terrain-wind.js`, `terrain-plants.js`), the form's footprints (`form.js`) and the crystal light's pools and glows
  (`crystal-light.js`). The page's ground index took every instanced mesh for footing, and three tests one instance by
  instance: every probe of the land, a walker's feet, a mind's sight, a round, met the whole scatter. A frame's rugged
  field ran at 150 ms a frame of nothing but its ground probes.
- The ray budget names it (`controllable/ground-grid.js`): an instanced mesh of GRID_SLOW_INSTANCES or more that a ray
  reaches is counted in the frame's cost (`window.__mojCost.slow`), as a big mesh tested triangle by triangle already
  was; the in-Chrome budget (`ray-budget.chrome.test.js`) adds a frame on the crag, its stones laid still, and fails
  naming each scatter a probe meets.
- What is ground is said (`scene/channels/footing.test.js`): every page channel that makes an instanced mesh makes it no
  ground, or is named as ground with why (a flight map's buildings, traffic, trees, fauna, sea life); a new scatter that
  forgets fails there, before any page is slow.

### The land is cover: rounds, shots and sight stop at the ground, in every world

- The ground stops what is fired (`worlds/controllable/core.js` `landT`, `combat-ranged.js`): a round meets the world's
  own ground (its terrain, its heightfield or its decks, the step's ground hook) where its travel goes under it, found
  along the travel every couple of metres and closed on, and bursts there; a rise between a gun and its mark is cover.
  Before, a round met the ground only on the flat plane z = 0, and a round that opts out of that plane (`noGround`: every
  frame's, the frame field's foes', a missile's, a buster's) flew through every hill. `noGround` now means the plane
  alone. The same cut stops an instant shot's line, a tracer, the crosshair's point and a lobbed round's shown path.
- The ground cuts sight (`core.js` `sightBlocked`, read by every mind): a rise between a mind and its mark hides the mark,
  so a foe behind a hill neither sees nor fires on the pilot; the last few metres at each end are let be, so the ground at
  a body's own feet on a slope never hides it.
- Every game on the engine, not a game's own rule: the frame fields, the flown levels' ground stages, the shooters, the
  side maps. A world with no ground hook is as it was.
- A storey is not land: a surface over the line counts as land only where nothing stands under the line at its own
  height (a heightfield, the inside of a hill on one layer). A line under a deck, an upper floor, a bridge or a lintel,
  with a floor beneath it, is in air, and the colliders keep that cover as they did; a mission's gunner on a map or in a
  building fires up its stairs and across its storeys again.
- The land remembered (`core.js` landT): a page's ground probe is a raycast, and every mind's sight and every round in
  flight asked it tens of times a line, every frame (some 770 probes a step with a level's waves up, against 40 without
  the land). The land is now probed at a metre grid's points and each point's answer kept until the step's ground hook
  is another one or half a second of the world has passed: a pure function of the point, so the same lines give the
  same cover, at a fraction of the probes.
- A still field's stones are their blocks (`scene/channels/form-land.js`, a frame level's land): its biggest stones,
  laid once, drawn as the block of a few dozen facets, never the chipped shape (ten times the triangles: a rugged field's
  stones were near eight million triangles a frame, again in the shadow). Seen from a frame's height a stone is a few
  pixels. Every other page's stones as they were.
- A still field's stones are no ground to a ray (`form-land.js`): the page's ground index took their instanced meshes
  for footing, so every probe of a frame field's ground (a walker's feet, a sight line, a round) tested its stones one
  by one, near a millisecond each: most of a frame's time, and more with every mind on the field. A frame never stands
  on a stone; a walk page's stones as they were.

### Artesia's towns: a fantasy village, level and open, its streets of brick lined with houses in their own palette

- **A town's region** (`level/grid.js` region word `town`, `era/village-look.js`): a glyph map's region that says
  `town: 'storybook'` is built as an anime game's village. Absent, every byte is as it was.
  - **Level ground:** its land is laid level. The map's rise carries a mask (`rise.flat`), so every reader of the land
    reads the same ground, and the level's hills ease back in half a tile past its edge (`TOWN_LAND`).
  - **Open meadow:** its tiles keep one grove and one boulder, the meadow and its flowers left. Each building's ground is
    kept clear of trees 7 m out and laid as the land's own levelled ground, never a poured slab.
- **Its buildings in a palette of their own** (`VILLAGE_LOOKS.storybook`), apart from the land's grass, leaves, rock and
  soil:
  - **Walls and footing:** warm lime plaster, dark warm timber, a cool blue-grey stone footing.
  - **Roofs:** hues the meadow never wears. The hall is cobalt and the tavern terracotta. A home draws teal, plum,
    indigo, amber or slate blue by its dice, never a hue beside the tavern's.
  - **Paint:** shutters and doors are the roof's hue taken deeper, window frames white.
  - **Light:** each face is lit cleanly, its shade side lifted and never grey (`villageLight`).
- **Each building dressed** (`villageDress`, `gableDress`):
  - **On the walls:** a stone footing; timber at the corners, under the eaves and at the upper floor of a tall wall;
    studs between the windows; a white frame and a pair of opened shutters by each window, set on the shell's own face;
    a timber frame round the door.
  - **On the gables:** barge boards, a tie beam and a king post.
  - **By use:** a chimney on a home or a tavern, a hanging sign by the tavern's door, banners either side of the hall's.
- **The action RPG's world map asks for it** (`gameworld/world-map.js` `town`, `gameworld/compose.js`): the village's
  block and the first town's say `town: 'storybook'`. A world designed before keeps its stored plan, and takes the look by
  adding `town: 'storybook'` to those blocks' keys.
- **Its streets: the geocube's street town laid on a flat map** (`era/stage-buildings.js` `town.places`,
  `era/village-look.js` `villagePlaces`, `VILLAGE_LANGUAGE`):
  - **Places, not a trail:** the geocube's street town (its lots, each house spoken in a building language) now takes its
    lots' places as well as laying them along a trail. A lot stands at a given door and facing, and may stand past its
    map tile's edge over the open land beside it. Laid on places, it leaves its hall and its civic uses to the map's own
    places.
  - **The map's street:** a town region's straight way lays a house each side, facing the street, wherever the land
    beside it is open (never against a place, another way or the map's edge).
  - **The language:** its houses are spoken in a fantasy language written as its elements. A stone ground storey under a
    timber-framed plaster one; a steep gable with gold finials, a cornice and painted bands; round-headed windows on
    sills under keystones; an arched door; quoins, shutters and a chimney.
  - **The paint:** each house in the village's palette by its groups (`villagePaint`).
- **Brick roads** (`VILLAGE_WAY`): a town's ways are paved in brick (`brick-paving`, herringbone) and are at least a
  street wide. On a clean land too, the paving's tile is laid on the way at the least grit, so its bricks read as
  bricks and not a colour. A region's own `path` surface wins.
- **More fantasy, less 18th-century** (`villageTurret`, `turreted`, the palette):
  - **Turrets:** a round turret at a front corner of the hall, the tavern and two houses in five, its shaft past the
    eaves, a cone roof in the building's hue, and a gold finial.
  - **Pastel walls:** cream, blush, lavender or butter, by each building's dice.
- **Its surfaces textured** (`VILLAGE_TEXTURE`, a town dress laid by `era/town-dress.js` `dressTownFace`): each surface
  carries its relief over its own colour, so the palette stays the village's and the material shows.
  - **Plaster:** a clean stucco.
  - **Stone:** tooled in courses.
  - **Footing:** long pitched blocks.
  - **Roofs:** every roof (a street house's, the hall's and the tavern's, a turret's cone) its tiles in lapped courses.
  - **Brick roads:** the herringbone laid at more grit, so each brick stands in relief.
- **Each house its own door and windows** (`villageVariant`, a street place's `anchor`): a house's dice pick its door
  from `VILLAGE_DOORS`:
  - an arched boarded door in a frame;
  - a panelled one under a hood with a radial fanlight;
  - an arched glazed one;
  - a boarded one between pilasters under a square fanlight;
  - a panelled one in a frame.

  They also pick its windows from `VILLAGE_WINDOWS` (arched lattice, casement or sash; square casement or ornamental),
  their trim, and its shutters (boarded, louvred or flat). A round window wears a keystone, a square one a flat lintel.
  - **The door's paint:** its boards' joints a shade under the leaf, its raised panels a shade over, its surround the
    white trim, its hood and pilasters the stone.
  - **The doorstep:** kept clear of grass, and the house's socle stops at the door's jambs. Without that it ran the
    wall's length over the door's foot. This is speak's `doorway` option; absent, a house is byte for byte as it was.

### Warlords of Mars is the rail's starter: the Survey, then the Escort

- The Warlords of Mars rail lays its campaign (`gameworld/warlords-campaign.js` `warlordsCampaign`, offered by
  `warlords-of-mars.js` `warlordsOfMarsStart`, the producer's pitch and the sentence door alike): Warlords of
  Mars, Chapter 1 the Survey on a belt asteroid, Chapter 2 the Escort on the crag, the second linked from the first,
  in the game's own look (the Field theme). A fresh game minted on the rail had laid the first starter's operations on
  Mars (Landfall at Tharsis and the Hellas road); those are kept, each a field with its garage and rewards, on their own
  starter (`warlordsOperationsStart`).
- The rail's row says it (`gameworld/rails.js`): its name the game's, its first level the Survey, `warlords of mars` among its
  words.
- Captain Quattro's portrait travels with the campaign (`gameworld/warlords-portraits.js`): a still, a few
  kilobytes.
- The Escort shuts its candles down for the fight: as the first wave drops, Captain Quattro has them doused for their
  safety (a plume's `douse:<who>`, `scene/channels/plume.js`: drawn back into its bell, its light and burn going with
  it; `ignite` lights it again), and the outro relights them. Its candle shots frame the candles from high in a corner,
  pulling out, where a level wide on their pads showed only their legs.
- A shot stands further off on its `far` (`playscape/ui/scenes.js`, `rules-basic.js` shot), and a corner stands high by
  an angle at any distance, where its few metres over a look point a hundred off were level. The Escort's opening pulls
  back: the Iron Rose framed from two and a half times as far, the candles from high and further out.
- The patrol ship roams (`frame-goal.js` a ship's `roam`, `rules-frame.js` frame-ship): a slow loop of that many metres
  round where it came, turned along it, its parts riding with it; its pods down, it settles where it sinks. The Escort's
  carries three guns.
- A patrol ship whose guns no task downs is beaten by its pods (`frame-goal.js` `whole`, `rules-frame.js` frame-ship):
  its bar its pods' alone, its guns armoured turrets till then; the last pod down, it is beaten whole, its guns with
  it, and sinks to be seen going down. The Escort's ship falls with its engines, its guns' task gone.
- The Escort's candle shots are held where a pull would end, standing off the pilot's line: no shot opens on a frame's
  legs.
- A briefing tells only what is known (`campaign/operation-brief.js` a briefing's `known` and `goals`): the groups it
  knows of are the only ones stood on the holo table and in its roster, its objectives in its own words; absent, a
  briefing is as it was. The Escort's is three steps: the candles, the patrol ship on the Iron Rose's six (the rest not
  made out yet), and the post.
- The full game opens on its front (`warlords-campaign.js` CAMPAIGN_FRONT, the light shell's title): its title and a
  start menu, nothing of a level loaded until start is picked, then the shell's loading screen and the chapters in
  order; its levels entry plays one alone, as each level's own page does. A level hosted in its game shows its
  chapter's card as it begins (`game-screens.js` `__mojChapterCard`, `game.js`), its opening being the shell's.
- A display entering letter by letter keeps each word whole (`mana-ui/kernel.js`, `css.js` `.mana-word`): a title
  that wraps breaks between its words, never inside one.
- The frames' score gains four tracks (`gameworld/frame-score.js` FRAME_TRACKS): Basalt and Overdrive, the field's
  second pair (Regolith's and Hardpoint's siblings), the Holo Table for the briefing and Bay Nine for the hangar. An
  operation names its loops (`score: { explore?, combat? }`, frame-goal.js), the Escort Basalt and Overdrive; a frame
  level with a briefing carries the Holo Table as a piece, played while its table is up and given back at the launch
  (`briefing-page.js`, the page's music by name, `scene/channels/audio.js`); a frame game's screens play Bay Nine
  (`runner.js`, its menu cue minted from the composition, `design-game.js`).

### Hijack City drivers: a taken car's driver gets out, hands up or fists up

- **A taken car's driver gets out.** Stop a car in Hijack City's traffic and take it, and whoever was driving it climbs
  out of the open door. With your gun out they come out with their hands up and their head down, stand a moment, and
  run off while you get in. With no gun out they come out fighting: you don't get in until they're down (or you leave
  them behind), and then the car is yours. A parked car has nobody in it.
- **The police only see what happens near them.** Two patrol cars now cruise the district's streets in the traffic,
  light bars and all. A carjack within about 40 m of one, or of an officer or a patrol car already out, raises the
  wanted level as before; anywhere else you get away with it.
- Under the hood: `worlds/controllable/drivers.js` (an opt-in runtime piece, after the mount), the law's `drivers`
  (a pool of people of the city, asleep until a car is taken), a `surrender` pose layer, a geocity's `beat` (patrols
  among the traffic) and the cab pool's witness (`carjackSeen`).

### Steel Serpents' full rail: a stealth game led by radio and cutscenes

- **In progress.** Steel Serpents taken onto the full game rail a frame operation stands on (its opening and chapter
  card, its script said as comms, its lessons and guide, its objectives with their pauses, retry and alarms, its
  results), in the stealth game's own idioms: no ally on the field, the player led by the radio and the cutscenes.
- **The ledge in the infiltration yard** (`worlds/controllable/ledge.js`, from the cinematic rail): the operative takes
  a lip. Walked or dropped off something taller than a body, the hands catch its edge and hang; the stick shimmies
  along it, the dive's button pulls up over it (a body that dives on the jump's button has the dive's press as its jump
  while it hangs, `dive.js`), held away it lets go. The bus hears `ledge:catch | pull | leap | drop`. Absent, a page
  emits none of it.
- **The ledge's poses** (`playscape/player.js` `STUNT_CLIPS`, `stuntStates`): hung by the hands, the arms up to the lip
  and the legs loose; the hands drawn together and spread again along it; the elbows driven down and a knee brought up
  over it. The yard's stand-in carries them, and the free run's climb now plays the pull up where it played the jump's
  start; a made hero minted with them says so (`stunt: true`), else it hangs on its jump's flight.
- **The registry**: `space.traversal=ledge` built.
- **Hidden Jericho, the prologue's model** (`scripts/spikes/jericho/prologue.json`, a spike: no recipe key reads it
  yet): a solo mission led by the Liaison on the radio, drafted as a walled-core dungeon. The supply boat outside it; a
  big circle in from the hangar dock by the cliff yard and the research wing to two prototype bays (a walker that only
  walks, the armed personnel walker), back round to the engineering lab over the hangar; the walker bay its core. The
  card's three inserts raise its clearance on the screen and unlock the walker bay's elevator for another; the hold-up,
  the escape and the cargo submarine as shot beats. Every one of the dungeon's laws holds on it.
- **A stealth level a designed game lays** (`levels.<id>.infiltration`, `gameworld/infiltration-level.js`; world.js reads
  it, levels.js lays it as one stage): a level's floor (a walled square, `ground.half`), its cover (boxes, each a
  collider), its guards (a patrol from `at` to `to` and back, or a post looking toward `facing`; `cone`, `range`,
  `speed`, a look round at each end), the garrison's `alarm` numbers and its `backup`, and its `tasks` (reach, take, act
  on a bus event) done in order before its `exit`. The operative is the infiltration yard's, the world's own hero where
  made; each guard is the yard's guard on its own round. Being seen loses nothing: it raises the alarm, and the way out of
  it is to hide. Laid as every designed level is, so a level's `opening`, the results, the saves and the objectives reach
  it. Played in headless Chrome: the opening loads and waits, the operative runs, a guard's sighting raises the alarm, no
  page error. Not yet: the task's words on the HUD (the count alone), a geocube's land under it (a greybox floor), the
  cover's look.
- **The radio call** (`gameworld/script.js` `calls`, `scene/channels/calls.js`): a level's script makes calls beside
  its lines, each at its moment, and a call stops the game: the world held as a menu holds it, a screen over it with the
  two on the line (the one called on the left, the caller on the right, the speaker lit and named), the words; Enter,
  Space or a click passes a line, Escape ends the call. Made once unless it says `again`; a call waits while the game's
  opening is up and its turn behind another; its end is said on the bus (`call:<id>:end`, `:skip`), so a task or another
  call can wait on it. A moment may now be any event the bus hears (`{ event }`: the garrison's `alarm:found`, a hand on
  a ledge, a scene's end), and a sequence on the alarm's or the ledge's events has the runtime's facts fed to the bus
  (playscape/ui/cast.js). A level writes its own `script` (`levels.<id>.script`, its tasks numbered as its objectives
  number them); the script book reads it, its calls' lines among its lines. Played in headless Chrome on the
  infiltration level: the opening call after the title, the world held and the keys its own, each line passed, play on
  where it was; a call on the first sighting, ended with Escape. Absent, a page emits none of it.
- **A ship's deck, the sea and what is seen across it** (infiltration-words.js, infiltration-level.js): an infiltration
  level's ground may be a deck (`ground.deck`: its length, its beam, a rail round it whose collider is deeper than a
  vault crosses, so the free run never carries a body over it), the sea under it lower than a vault lands (`sea`), boxes
  seen and never walked (`scenery`: an island's cliff, a fortress, `lit` the colour a window keeps at night), cover
  raised off the floor to crawl under (`cover[].z`), `night`, the operative's `kit` on this level (a quick kit's arms in
  place of the world's), and `marks`, named places its scenes frame (levels.js stageSpots). With no `exit` the level is
  won as its last task is met (a scene's end). A call waits out a scene as it waits out the opening.
- **The prologue's first level** (`scripts/spikes/jericho/world.json`, `build.mjs`): Hidden Jericho's supply boat, a
  designed world through the real doors. The title and the chapter's card, the opening scene (the boat on the night sea,
  the fortress on its island off the bow, then Coral at the stern), the Liaison's call, the lessons as calls (the deck,
  the pipe run crawled under, the crates vaulted and the container climbed by its lip), the package taken at the bow,
  the keycard scene, the results. Played end to end in headless Chrome by a bot on the stand-in: every task met, no page
  error. Coral made through the character door on the operative's body (stubble, swept hair; the watch cap not yet).
  The lessons' words are placeholders in brackets, for the person's own.
- **The bandana tied lower and narrower** (headgear/realistic.js `bandana`): its front a little over a third of the way
  from the brow to the hairline (half before), its back near the skull's back point, its band 26 mm (34), its cloth
  thinner, so it reads as cloth knotted round the head with the hair standing above it rather than a rim round a helmet.
- **A vest without its back panel, and a piece worn in place of its card's** (polygonizer/outfit-plan.js `vest.back`,
  outfit/expand.js `outfitPieces`): a vest's `back: false` leaves the panel hung high on the back off (the "backpack"); a
  build's piece that says `replace: true` stands in for its style card's pieces of its kind, where the build's and the
  card's were both worn (the security card's slick vest under the operative's plate one, its back panel with it). Absent,
  every outfit as it was.
- **A dressed realistic hero's brows painted again** (lib/mcp/tools/layered.js `realisticExpand`): a dressed hero's
  recipe is expanded afresh on the body's slice, and only the head's fit was carried over from it; the painted brows,
  the beard's and the scalp's coats (`faceHairPaint`) and the clipped hair's shadow (`hairClip`), which the realistic
  laws set on the slice, were left behind, so the skin was painted without them. Both now ride the recipe. Every dressed
  realistic hero re-renders with its brows and its lash line; an undressed one, as it was.
- **A call just after a scene holds the world once the camera is back** (channels/calls.js): the follow camera rides the
  world's step, so a call that held the world on a scene's last frame kept the scene's camera (a high, close frame over
  the player's head) under it. A call raised as a scene ends comes up at once, its keys its own, and holds the world
  1.5 s and 45 frames after the scene's end (a slow page eases its camera a frame at a time), the camera behind the
  player by then.
- **A military supply ship on the craft shelf** (craft-shelf/boat-odm.js `hull-supply-70`, `superstructure-supply`,
  `funnel-supply`, `mast-pyramid-supply`, `crane-deck`; boat-archetypes.js `supplyShip`, its role `supply`;
  boat-drive.js; the registry's `supply ship`): a 70 m logistics vessel built as the shelf's warships are, its fuller
  hull drawn from its lines with a flush weather deck level to its bow rail, its house aft in tiers to its bridge, a
  funnel, a mast with its arrays, a deck crane, a sea boat under its davit, twin screws; the naval look's haze grey, no
  number asked. Floated by its weight (about 4 m draft). The destroyer's tests pick their ship by its escort's role.
- **A ship's deck to play on** (gameworld/ship-deck.js; an infiltration level's `ground: { ship, speed? }`): a boat of
  the shelf by its word, held still with its weather deck at the floor and its bow along +y, drawn as a world draws a
  craft (its form render under the level's sky). Its walk is the hull's outline, its rail a collider deeper than a vault
  crosses round it, its house a wall to go round by its side decks, its sea boat and davit cover; every place the level
  names is held to its deck.
- **The sea under a ship held still** (channels/controllable/boat-water.js `boatWaterScript(ship)`, a level's `shipSea`):
  the boat water's live sheet, its swell, the hull's Kelvin wake, its foam and its spray, under a ship no one drives, as
  if it made way at its speed: the swell read where it has come to, the trail and the spray running astern, the sheet at
  its waterline. At night its look reflects the level's sky, its tint deeper and its foam the moon's grey. The boat
  level of the prologue stands on the supply ship over it.
- **A covered sea pen to play in** (gameworld/sea-pen.js; an infiltration level's `ground: { pen: { ship? } }`): a dock cut
  into a cliff's foot, a ship of the shelf moored in its basin (held still, its water the boat water's under a calm
  swell), quays at its deck's height down its two sides and across its head, each railed at the water's edge deeper
  than a vault crosses, rock walls and a roof, the sea gate open astern, sodium lamps on the walls. Over the head quay a
  control room on its block and on the wide quay a gantry, each a raised place a guard can stand on (a guard's `z`); in
  the back wall the cliff stair's door. Its places are named for scenes to frame (`sea-gate`, `west-quay`, `head-quay`,
  `control-room`, `gantry`, `stair-door`), and every place a level names is held to its quays.
- **Every place a level names is checked each time it is laid** (infiltration-level.js): a ship's deck and a sea pen are
  built once and kept, and the check of a level's start, tasks, exit, cover and guards ran only with the first build,
  so a second level on the same ship went unchecked. It now runs on every lay.
- **The prologue's second level, the hangar dock** (`scripts/spikes/jericho/world.json`): Coral's first quiet way in,
  tuned as the old rail's approach level (the alarm's 30 s found and 40 s detected, two backup from the stair, posts on
  the gantry and the control room at a narrower cone and a longer reach, a slow sentry, patrols at the default pace).
  The arrival scene, the Liaison's calls (the arrival, the lessons on being seen and on the dart, the alarm up, found
  and stood down: placeholders in brackets for the person's own words), and the card reader at the stair door as a
  scene on using it, its end the level's last task.
- **A won level stays won** (channels/game-screens.js, channels/calls.js): the results card now holds the world as a
  menu does, where before the level went on under it (a guard who had found the player kept firing after the last task
  was met). And no call opens once the results are up: what was waiting is dropped, and a call that is showing ends.
- **What a level only shows is never footing** (infiltration-level.js, worlds/world-scene.js): a stealth level's stage
  names the groups no body stands on and no scene's camera is lifted onto (the sea pen's roof and its gate's lintel, the
  scenery seen beyond the play), and the page is given them as its `footless`. A shot under the pen's roof stood its
  camera on top of the roof before, framing nothing. Absent, a page as it was.
- **A garrison of made guards** (infiltration-words.js, infiltration-level.js; levels.js `guardRefs`): a stealth level's
  guard says who of the garrison stands there (`wears: 'rifleman'`, and the backup's `wears`), and the level is given the
  made guards by those names (`refs.guards`); each name is a figure of its own, the yard guard's on a made body. A name
  with no made guard, and a guard that wears none, is the yard's guard as before. The prologue's garrison is the comic
  pack's private military in urban grey under the night's look: a rifleman, a sentry and a breacher, one of each made
  through the character door (`scripts/spikes/jericho/build.mjs --garrison name=<ref>,…`); on the dock the patrols are
  riflemen, the posts sentries, the stair's guard the breacher, the backup riflemen.
- **The sea pen built, not boxed** (gameworld/sea-pen.js, gameworld/stealth-dress.js): the dock in the facilities'
  military construction, every surface a textured face of the bay kit's tiles. The quays are poured concrete with a
  hazard stripe along the water's edge, mooring bollards on them and rubber fenders on their faces, a rail of posts and
  two rails in the signal paint. The walls are lined to the crown (a plate kick band, board-formed concrete, a corrugated
  crown with its lip, cable trays under it) and raw granite above it to a rock roof, steel I-beams across the span. The
  control room is plated with its booth's glass lit, the gantry steel legs under a grated deck, the stair's door a blast
  frame in the signal paint with its threshold striped. Sodium lamps hang from every other beam and stand on the walls,
  and their light is baked into every corner over the night (era/stage.js bakeStageLight): pools on the quays, the dark
  between them. The beams and the lamps are footless with the roof.
- **Cover stood as facility pieces** (infiltration-words.js, `cover[].piece`; stealth-dress.js `pieceFaces`): a stealth
  level's cover box may stand as a piece of the facilities (`container`, `crate`, `drum`, `barrier`, `ammo-crate`), laid
  along its long side, as many as fill it, its colour the paint of its body; textured and lit as the stage is. A box
  with no piece is the flat box it was. The dock's boxes are shipping containers, its low ones crates, its drums drums.
- **A stealth level's cast lit by its night** (infiltration-level.js `castLightOf`): the cast rig a stealth level's bodies
  took was the practice room's studio light (`theatre-grey`, a day's), which lifts a dark suit near six times to read
  and rims it near white, so in a dark level every body looked picked out. A night level now lights its cast as its
  night does (a night cube, its moon the key): in a sea pen the lamps' sodium from overhead, on a deck at sea the moon's;
  a faint rim (0.12), a dark suit lifted three times at most. By day, the room's light as it was. (Seen on the way: a
  night cube asked for an hour solves no key, NaN; the night cube here is lit by its moon, no hour asked.)
- **The target's highlight quieter in a stealth level** (infiltration-level.js): the rim round the guard the aim is on
  is an additive shell (a wash over the whole body and a bright edge), drawn in the world's warm near-white, so the one
  targeted lit up as if picked out. A stealth level's guards now ask for it dimmer: at night in the night's own light
  (the lamps' sodium in a sea pen, the moon's on a deck) at a third of its strength, by day the world's at 0.6. The
  page draws it as before; every other game's guards as they were.
- **A cliff yard to play in** (gameworld/cliff-yard.js; an infiltration level's `ground: { yard: true }`): a fenced
  compound on a clifftop at night, built as the sea pen is in the military kit and lit by its floods. An asphalt apron
  inside a concrete verge, the cliff's edge railed along the south (its collider out over the drop, deeper than a vault
  crosses), the granite face down to the sea below. Chain-link fence on posts round the west, the north and the east;
  the barracks, the motor shed, a generator shed and the stair's kiosk plated over a kick band under a corrugated crown
  and roof, each door framed in the signal paint with a lamp over it, lit windows on the long sides; the research wing
  closing the north side, its door the way on. A watchtower's steel legs under a railed deck and a cabin, a lookout's
  raised post; floodlight masts whose light is baked into the apron as pools, the lanes between the buildings left dark.
  Its places named (`stair-head`, `apron`, `barracks`, `motor-shed`, `tower`, `wing-door`, `cliff-edge`) and every
  place a level names held to its apron, off its buildings (a raised guard on its own). A built ground's hooks in the
  level (its faces, colliders, lamps, night, footless groups and marks) are shared by the pen and the yard.
- **The prologue's third level, the cliff yard** (`scripts/spikes/jericho/world.json`): Coral up the cliff stair into the
  yard, Chandler's call, and the research wing's door at the far end (a card reader's scene). Tuned as the old rail's
  perimeter: the straight way up the middle under the floods, the apron patrol and the door's post; a way unseen along
  the motor shed and another behind the barracks; the breacher at the wing door the takedown; the tower's lookout over
  the west side; a post watching the cliff path. The garrison in urban grey (riflemen on patrol, sentries posted, the
  breacher at the door, two riflemen as backup); containers, crates, drums and concrete barriers for cover. The lines
  are placeholders in brackets.
- **The island round the cliff yard** (gameworld/cliff-yard.js `CLIFF_YARD.far`): what stands round the yard, seen and
  never walked (footless). The island's granite rising inland behind the research wing to a plateau; on it the
  fortress's great block, plated and crowned, rows of its windows lit here and there and floods on its face, its tower,
  a radar dome on its plinth, and a comms mast with the red lights a mast wears at night. The headlands rise east and
  west of the fence, their cliffs down to the sea; dark pines in their hollows and up the ridge's flanks, kept a ring
  clear of the yard, placed by seeded dice.
- **An open night's sky** (infiltration-level.js): a night level not under a roof has a low moon over the sea and thin
  cloud painted round the dome (matte-paint/sky.js `cloudBand`, its tops lit by the moon), and a sea haze that softens
  the far land and the fortress into the horizon. A level's own `haze` now reaches the page (worlds/world-scene.js); a
  sea pen's sky as it was.
- **More than one way across the cliff yard** (gameworld/cliff-yard.js, stealth-dress.js, the prologue's level), each
  laid to the operative's own reach (free-run.js: a vault 1.15 m, a climb 2.2 m; stance.js: a crawl under 0.45 m):
  - **under the edge**: a shelf of rock the length of the yard 2 m below the apron, reached through a gap in the cliff
    rail by the stair's kiosk and left by another behind the generator shed (the edge within a climb), its outer lip a
    collider deeper than a vault crosses so the sea is never a way down; the rail's collider runs out over the shelf, so
    a run never vaults the rail onto it and only the gaps lead down. Then the lane behind the barracks to the wing.
  - **over the roofs**: a crate, a container stood against the barracks, the barracks' roof, run along and dropped off
    (or hung from) at its north end behind a container by the wing.
  - **under the pipes**: a pipe rack (`cover[].piece: 'pipes'`, a raised cover box drawn as pipes along it on their
    supports) from the motor shed to the wing, crawled under lying down, out of the tower's sight, to come at the wing
    door's guard from the side.
  - **through the middle**: more concrete barriers to vault and duck behind between the floods.
  Chandler names the ways (a placeholder call). New marks: `cliff-shelf`, `shelf-climb`, `east-lane`.
- **No ledge taken in the middle of a climb** (worlds/controllable/ledge.js): a climb's arc leaves the body in the air
  with its hands on the very edge it is going up, and the ledge caught it there, so a body climbing a crate stack hung
  from its face. The ledge now takes no hold while the free run carries the body (a vault or a climb, `e.fr`).
- **Found laying the yard's routes**: the free run reads what stands on and against a thing, in the body's way, as one
  thing with it (free-run.js `ahead`, the body's width included): a solid cliff under the whole yard made every building
  in line part of the edge, and a crate stack 0.4 m from a container read as one 2.6 m block. The cliff is now a strip
  under the edge, and the roof's steps stand side by side (the crates beside the container's end, the container along
  the barracks' wall), each a climb within reach, nothing between them to fall into.
- **A stealth level stood on a site the geocube builds** (gameworld/infiltration-site.js; an infiltration level's
  `ground: { site }`): the level's ground said in the geocube's own words and built by it, as an industrial level is
  (mission-industrial.js), nothing of ours drawn. Its land, sky, clouds and night the cube's, in the seventh generation's
  form render; its buildings from their programs on their aprons (era/stage-buildings.js), the main one's yard its own
  pieces (stacked containers, concrete barriers, floodlights on masts, a tower's deck on its stairs, chain-link round
  it); vehicles parked from the registry; tall grass where a body hides. Every place the level names (its start, its
  guards, its tasks, its marks, the yard's pieces, the other buildings, the trucks, the grass) is said from the main
  building's door and carried onto the land at the apron's floor (`buildingSeat`); its cover is the yard's, a box of
  our own refused there; the cube lights its cast. The geocube kind carries a designed level's radio calls, its comms
  and its scenes (era/geocube.js LEVEL_KEYS: `calls`, `comms`, `play`). The prologue's cliff yard stands on it: played
  headless from its arrival to its results, no page error.
- **A site's ground, weather and sky** (infiltration-site.js): a stealth level's site may say its trail's ground (the
  far cliff at the base's back, `cliff`; cliffs laid by hand along a side, `edits`; era/out-ground.js), its `weather`
  (the live state: rain's streaks on the camera and rings at every step), its `clouds`, its `wet` ground and the
  trail's boulders (`rocks`). The prologue's cliff yard: rain under a heavy overcast at night, the ground wet, the island
  rock on two sides. The research wing turned to back onto the trail's own far cliff (39 m of beds and blocky joints,
  its scree at the wing's back wall), the yard opening the other way into the room, and a 30 m wall laid by hand past
  the shed. Found sampling the built land: the base first faced the far cliff and its yard, the barracks and the shed
  were graded level across it, so no cliff stood; and a building's bank eases the land back over up to 18 m, so a
  cliff or a rise said nearer one than that is levelled into it (the east wall stands past it, in the widest room the
  trail takes). (A coast on the open side takes no room for a base's ground, era/out-ground.js, and lays a beach, not a
  drop: the sea waits on another way of laying it.)
- **Rain's rings quieter** (scene/channels/weather.js): the rings a drop leaves on the ground were hoops, a band four
  tenths of their spread, growing to over a third of their landing's scale at half the light; they read as painted rings
  on every wet page. A ring is now a thin line (a tenth of its spread), spreads to a fifth, at under a third of the light:
  a drop's ripple. Every page that rains (the live weather's `rings`; a downpour's crowns share the line).
- **The cliff yard's barracks and motor shed** (the prologue's level; infiltration-site.js): two more buildings from their
  programs on the site, each on its own apron beside the yard, its front to it: the barracks single-storey on an I plan
  (22.5 by 18.5 m), the motor shed a workshop in the utility construction. A site's other building may be left unplaced
  for the builder to seat beside the trail. The yard's chain-link taken down: the compound is closed by its cliffs and
  its buildings. Found laying them: the trail's own ground and the main apron take no building, so a place is read off
  the land first (the old rail's `groundOf`).
- **Rain falls from cloud** (skyscape/sky.js `GROUND_SKY.kinds`): a land's heaped cumulus (the flight sky's, laid over a
  walker's world) grew only on a clear, fair or hazy day; under an overcast or a storm the sky was a painted lid and no
  more, so rain fell from a sky with no cloud in it. An overcast now heaps the fair layer's cumulus thick (more than a
  fair day's), and a storm (the rain's, the downpour's, a thunderstorm's: CLOUDS_OF_WEATHER) its towering cumulonimbus.
  A high sky still has none. Every rainy land page gains its cloud.
- **A trail's ends fall to the sea** (era/out-water.js `water.ends`; era/isekai.js): a trail's land could meet the sea
  only on its open side, by a beach (`coast`). `ends: true | { drop?, depth? }` breaks both ends of the site off in a
  cliff: a little in from each end the land, the far cliff's rock and the open side alike fall `drop` metres (14) to a
  sea that runs on to the horizon past them, the edge wandering, nothing growing at its lip, the water a hazard at its
  foot. The far layers sink under the sea toward the ends, as they do toward a coast. Not laid with a coast (their seas
  would stand at different levels). A trail without it is built as before, to the byte. A stealth level's site may
  name it, and its `run` (how long the land is). The prologue's cliff yard: an island headland, the far cliff behind
  the research wing, a rock wall past the shed, and its two ends falling 16 m to the sea, the run lengthened to 23 s so
  the base stands clear of both lips.
- **A cavern spans a hall** (era/cavern.js `span`): a cavern's open-side wall stood just past its walk's edge, so a
  cave was a passage as wide as its walk. `span` (0 to 40 m) stands it further out: a hall in the rock (a sea pen, a
  hangar cut into a cliff), its floor the land's, shaped by the trail's edits; its floor's dressing, its wall rocks and
  its walls' feet read the same line. Absent, the cavern is built as before.
- **A cavern on a gritty land** (era/isekai.js): on a gritty cube (limestone crags) every cavern failed as it was laid,
  its land's rims broken as an island's are and a face left with no corners for the stones. Underground the rims are
  the cave's walls: a cavern's stones are strewn the cave's way on any cube.
- **The hangar dock on the geocube** (the prologue's level; infiltration-site.js `ship`): the sea pen re-said as a cave
  cut into the cliff's foot, built by the geocube: a cavern with a hall's span, its quays the floor laid level, the basin
  cut nine metres under them, the supply ship moored in it with its deck at the quays (ship-deck.js, the boat water
  under it on a calm swell), the stair's passage out at its north end. Its containers, its barriers, the gantry and the
  control room's raised post are the head-quay workshop's yard (stacks, barriers, towers). A site may moor a ship
  (`ship: { vehicle, at, heading? }`); the geocube carries a level's `shipSea`. Every place the pen's, carried.
- **A cavern's floor swept** (era/cavern.js `swept`): a cave strews loose stones along its walk and heaps rocks at its
  walls' feet, as a wild cave's floor is, and lays the land's own rocks on it (the talus, boulders, pebbles, the
  landmark stone); a made floor (a dock's quays, a hangar's) is kept clear. `swept: true` lays none of them. The
  prologue's dock: its quays swept, no stalagmites standing on them.
- **A moored ship at its waterline** (infiltration-site.js `ship`): the ship's figure stands from its keel, its deck
  that far over it (ship-deck.js `at`); the site stood the keel on the quay, so the ship rode ten metres high, its screws
  in the air. It is stood with its deck at the floor.
- **A ship's gangway, and a moored ship walked** (gameworld/ship-deck.js `gangway`; infiltration-site.js; the geocube's
  `moored`): a ship at a quay could not be stepped off. `gangway: { side, at, reach }` opens its rail the plank's width
  and lays a plank out over the water level with its deck, railed each side. A site's moored ship is walked: its deck's
  walk, rails, house and gangway carried onto the land (a quarter turn at a time), the page taking them as ground and
  colliders (`moored`, worlds/world-scene.js). The prologue's dock: Coral starts aboard on the stern deck, the quays at
  the deck's height, and goes ashore by the gangway onto the west quay while the quay patrol's back is turned.
- **A cave's floor no brighter at night** (era/cavern.js floorDress): underground the lamps are lifted by the hour's dim
  so they light a night palette's rock as they light a day's; the floor, drawn as a tile at its own colour that no hour
  darkens, took the same lift, so at night every cave's floor (eight times lit) went past white, flat and glaring
  against its dark rock. The floor is lit by its lamps at their own strength: the same at night as at noon.
- **The dock lit as a place under rock, the prologue in its own interface** (the prologue's levels; era/geocube.js
  `manaHud`): the dock's cave was lit as the island's night outside, a sun and a sky's fill through the rock, so its
  quays, ship and guards read bright and flat. Its site names the cube's interior light (`light.interior`,
  form/interior-light.js): a void behind, a haze, cool fluorescent rows under its roof the only light, the sun an
  overhead key a third as strong. The Jericho game names its interface as the old rail's did (`ui.radar`: the square
  radar that draws the floor plan, in the game's own theme), and a geocube level carries its HUD (`manaHud`), as every
  designed level's.
- **A sea pen** (era/programs.js `sea-pen`, a base building; era/stocking.js): the hangar bay's plan, its tall room a
  covered dock (`pen`, 52 by 112 m, 18 m up, its doors on the sea), its quays stocked with containers along its walls,
  crates, drums and barriers; harbour ops at the top. Its basin is the level's: `basement: { hall, lift }`, the
  undercroft its water and the floor's opening the basin a ship lies in.
- **Nothing stands over a lift's opening** (era/compose-dress.js keepOuts): the dressing kept off doorways, stairs and
  vents but stood a room's centre pieces over a hole cut in its floor for a lift. It keeps off a lift's opening as off a
  stair's well.
- **A stealth level in a building** (gameworld/infiltration-building.js; an infiltration level's `ground: { building }`):
  a building its program builds, played in its hall, its places said from the hall's middle on its floor, its cover its
  rooms' stock, a ship moored in it as on a site (`ship`, its deck and gangway walked). The prologue's hangar dock is now
  a facility: the sea pen in the bunker look, the supply ship moored bow to the head in its basin, Coral ashore by the
  gangway onto the east quay, round the head quay and down the west quay to the doorway into the building, its card
  reader; a patrol on each quay, a sentry and a post on the head, a breacher at the door.
- **A moored ship's cargo, and the prologue's interface military** (infiltration-site.js `ship.cargo`; the Jericho
  game's `ui.theme`): a moored ship came into the pen with a bare deck, its load the boat level's own cover, left at sea.
  A moored ship carries its `cargo`, said as a deck level's cover is in the ship's own frame, laid on its deck wherever
  it lies: the supply ship brings its pipe run, its crates, its container and its stacks into the pen. The game's
  interface is the field brief's (dark steel plates, an amber line, upper case, cut corners) in its own colours, the old
  rail's HUD, where it had fallen back on its intent's brighter register.
- **The sea pen stocked as a working dock, its vehicles parked** (era/stocking.js `pen`; infiltration-building.js
  `parked`): the pen's quays held a handful of pieces in a hall of 52 by 112 m. Its stock is a dock's: containers,
  crates, racks and drums along its walls, barriers, carts and sandbagged posts on its quays (some forty pieces, none
  over the basin). A building's level may park vehicles in its hall (`parked`, vehicle-registry/parked.js: a truck and
  a carrier by default), laid on the wider end past the opening, in the half away from its doorway. The dock parks
  them on its head quay.
- **A room's stock along an opening's rim** (era/compose-dress.js, era/stocking.js `rim`): a stock line laid along the
  edge of an opening in a room's floor (a lift's: a sea pen's basin), a walkway kept at the edge and a lane left
  between each piece. The pen's freight lines its basin, containers and crates down both quays and across the head.
- **A tall hall's lamps light its floor** (era/bay.js): a high-bay's reach was its card's fifteen metres however high
  it hung, so in a hall a lamp hangs fifteen metres up in its light died at the floor and the floor read dark. A
  high-bay now reaches at least twice its height over the floor; a hall under seven and a half metres is as it was.
- **A building's cast lit by its hall** (infiltration-level.js castLightOf; jericho build): a stealth level in a building
  lit its cast (the operative, the guards, a moored ship) with the night's moon, as if outdoors. Under a roof its cast
  takes its hall's light: the high-bays' cool white from nearly overhead, at their strength, a faint rim. The prologue's
  building levels are drawn in the form render, its rooms lit by their own lamps and its craft drawn as the shelf draws
  them.
- **A moored ship worn by its working life** (gameworld/ship-deck.js `wear`; a site's or a building's `ship.wear`): a
  ship's figure was the shelf's craft drawn clean, one flat paint, a toy's. A ship may be worn as the shelf's vehicles are
  (car-designer/mil-wear.js: grime, streaks and chips on its paint), its panels and fasteners drawn as the form render
  draws a made craft. The prologue's supply ship: used, in ash.
- **A bay at night** (era/bay.js, era/bay-glass.js, era/stage.js): a bay kit had no night, so a hall stood in daylight
  whatever its level's hour: its windows a bright day's sky, the day thrown in through them. A stage on a bay kit may be
  laid at `time: 'night'`: the dark beyond its glass, a night's sky up it lit a little, no daylight let in through its
  windows or its north lights, its own lamps its only light. A stealth level's building at night is laid so: the
  prologue's sea pen.
- **A ship's brow, and a gangway modelled** (craft-shelf/boat-parts.js `fittings.brows`; gameworld/ship-deck.js): a
  ship's guard rail ran unbroken where its gangway went over the side, and its gangway was a flat plank. A hull's
  fittings may name its brows (`brows: [{ at, width }]`): its rail opened each side there, a stanchion each side of the
  opening, its lifelines in a run either side. The supply ship has one forward of its house. A ship's gangway is put
  over at its hull's brow nearest where it is asked, its width the brow's, and is modelled as a steel brow: its plank
  treaded across, a stanchion every 0.8 m along each side, a top rail and a mid rail.
- **A building played whole** (gameworld/infiltration-building.js `in`, `scale`): a stealth level in a building was
  played in its hall only, so a building with none (a lab building) could not be a level. `ground.building.in:
  'building'` plays the whole of it, its corridors and rooms: its places said from its way in, the middle of its lobby's
  front doorway on the lobby's floor, y going in; `scale` lays it larger (1 to 2, a third-person camera's room). The
  prologue's research wing: the lab building at night, its lobby, its stair core, its two corridors of labs and the
  instrument hall at the east end, a patrol down each corridor, a sentry over a lab door, the freight lift down to the
  prototype bays its way on.
- **A place said quietly: the location toast** (game/hud-widgets.js `as: 'place'`, game/hud-mana.js,
  scene/channels/mana-hud.js; game/objectives.js `say: 'place'`, a task's `where`): a level's task was said as a banner
  across the middle of the screen, an order in capitals. A HUD row may be a place (`{ on, text, sub?, as: 'place' }`): a
  location toast, the place's name and a quiet line under it, at the side, standing its seconds (4), one at a time; a
  HUD on mana-ui draws it as its toast moments at the left, a page's own HUD its name as a toast; a HUD with none
  carries not a byte of it. The objectives may say each task so (`say: 'place'`, its words a place's name and its
  `where` the line under it), and a stealth level's always do: never an order shouted. The prologue's tasks are its
  places ("The instrument hall", "Research wing, east end").
- **No spoilers on a stealth level's screen** (gameworld/infiltration-level.js, gameworld/levels.js): its tasks are not
  counted on the HUD (how much of the level is left is not the player's to know), and the keys are not written along
  the screen's foot (the yard's legend named every move, the takedown, the climb, the weapon menu, before the level had
  taught one); the Liaison's lessons say each key as it is needed.
- **A test bay, and a walker parked in it** (era/programs.js `test-bay`, era/stocking.js; vehicle-registry/parked.js
  parkIn): a new base building, the hangar bay's plan with its hall a prototype test bay: the instruments that read the
  machine on its floor and the consoles that run it along its walls, benches and tool chests, its parts crated, carts and
  barriers round the floor; the test control room at the top. A walker could be named parked but not laid in a room
  (parkIn sized every vehicle by its class and a walker has none): it is laid by its frame's envelope at its stance, as
  the world already boxed it. The prologue's prototype bay 1: the all-terrain walker on the test floor, terminal 1 at the
  test control desk (the card raises its clearance to two), the bay doors the way on.
- **A shot under a roof stands on its floor** (worlds/controllable/rules-basic.js `shot`): a directed shot kept its
  camera over the ground by reading the ground from the sky, which in a building is its roof, so every shot in a hall
  was lifted onto the roof or into the ceiling (and none passed its clear-view test). Where the ground read from the sky
  stands well over the subjects (a roof, a deck overhead), the camera stands on the floor just under it; inside a hill
  nothing is under it, and the hill's top still lifts it.
- **A bay's lamps at night** (era/bay.js `BAY_NIGHT`, era/stage.js): a bay at night kept its reference's daytime ambient,
  only its windows dark, so a hall read lit through, its floor near white. At night its ambient is taken down and its
  high-bays turned down and reaching less far, so they lay pools on the floor with the dark between them.
- **A stealth level's building laid as a fighting map** (gameworld/infiltration-building.js `fight`; era/stocking.js; vehicle-registry/parked.js
  parkedSize): a building's words may ask the program's fighting-map dials (`fight: { cover: true }`: its halls broken by
  their own stock on a seeded lattice, a baffle off each doorway), and nothing it is dressed with stands over a vehicle
  parked in it (its stock and cover laid, those over a vehicle's floor and a stride round it left out). A test bay's
  cover is its parts' containers, two cells long and turned by the dice: walls a body is hidden behind, lanes between
  them. Prototype bay 1 is laid so: the corridor door baffled, the floor a maze of container walls round the walker's
  apron, its guards re-plotted along the lanes (a patrol down the west wall, one on the south lane, a short beat in the
  middle, the north lane, a sentry watching the desk, a post behind the bay doors' baffle).
- **A machine caged, a console of screens before it** (gameworld/infiltration-building.js `cage`; era/compose-dress.js
  `test-console`, the `glow` part): a stealth level's building may stand its parked vehicles behind a locked cage, the
  cage layout's own mesh (its panels and roof, no gate), a stride off the machine and stood to its height, a test
  console before it facing the hall. A piece may have lit parts (`['glow', …, colour, strength]`: a screen, a readout on
  it), drawn in their own colour and glowing as a booth's screens are; the test console is a desk before a panel of
  three screens, a status table, a histogram and a trace under its red limit. Prototype bay 1's walker is caged, its
  terminal the console: Coral reads the gait trials through the mesh, never at the machine.
- **An assembly bay, its machines on a line** (era/programs.js `assembly-bay`, era/stocking.js; gameworld/infiltration-building.js
  `line`, `layouts`): a new base building, the hangar bay's plan with its hall a long assembly line,
  doors at both its ends, its tools, parts and instruments along its walls; the line's control room at the top. A stealth
  level's building may stand its parked vehicles in a line down the hall's middle (`line: true`: along its length, each
  in its station, the line's floor kept clear its whole length, the line's console at its far end facing back down it),
  and may lay its rooms in the program's layouts (`layouts`). Prototype bay 2 is laid so: four armed walkers on the line, islands of benches either side with
  their instrument racks, walkways along the walls and lanes between the pods, terminal 2 the line's diagnostics at the
  far end, the far doors the service passage on.
- **An engineering lab, its design boards** (era/programs.js `engineering`, era/stocking.js `beside`, era/compose-dress.js
  `design-board`): a new base building, the hangar bay's plan with its hall a drawing floor: the drafting desks in the
  level's layouts, the design boards along a wall with the test console beside them; the chief engineer's office at the
  top. A design board is a lit blueprint of a siege walker on its stand (its hull, cupola and howitzer, four legs, its
  dimension lines in amber, a title block). A stock row may be laid `beside` the row before it, along the same wall past
  it, and a room laid in a figure (room-layouts.js) keeps its walls' stock where it stands clear of the figure (it had
  dropped all its stock: a workshop's tool racks, an assembly line's walls). Prototype bay 2's walls take their tools,
  racks and instruments back by it. The prologue's engineering lab: islands of drafting desks, the six boards and the
  console on the north wall, terminal 3 the console (the card accepted, nothing more said), five of the lab's soldiers
  on its walkways and lanes; where its downed soldiers and Krait will lie marked for the hold-up.
- **Screens that stream** (era/compose-dress.js `screen` parts; scene/channels/screens.js): a piece's screen says what it
  shows, `text` (a log scrolling up, its warnings in amber, a cursor), `numbers` (a table of figures ticking over, the
  changed ones bright) or `diagram` (a walker's frame on a faint grid, its joints blinking, a sweep crossing it, a gauge
  filling); the stage draws its dark glass and lists it, and the page lays a canvas on it redrawn on its clock (a
  capture's pinned clock draws the same frame). A page with no screens carries none of it. The test console's three
  screens stream so, in place of the still readouts.
- **Bodies that lie, and rise** (gameworld/infiltration-words.js `lying`; worlds/controllable/knockout.js `lies`,
  cast.js `rise`; playscape/ui/cast.js): a stealth level may lay bodies down from the start (a room's downed soldiers:
  `{ id, wears?, at, heading? }`), a guard's figure, still, knocked out from the first step and already on its back, and
  inert: the pilot takes no hold of it, a teammate never finds it, the alarm never counts it, the radar does not show
  it. A scene's `{ rise: who }` gets one up, off its back and on its feet, a body to walk.
- **A scene arms, disarms and aims a body** (worlds/controllable/cast.js, playscape/ui/cast.js `holster`, `aim`, `arm`):
  `{ holster: who }` puts its weapon away (the weapon menu's unarmed); `{ arm: { who, slot, draw: true } }` takes one it
  carries back in hand (and picks one up, as before); `{ aim: { who, target } }` turns it to the target with its gun
  raised at it (its figure's `fire` clip, the weapon up), no round fired, and with no target lowers it. `{ strike: { who,
  target, push? } }` lands a blow in a scene: the striker turned to the target, the target's hit shown (its flinch),
  knocked back along the line and turned to face it, no hp taken. A stealth level's `things` are small objects a scene
  shows and moves (`{ id, at, size, colour, z?, hidden? }`: a box of their size and colour, unlit, hidden till spawned):
  the keycard slid across the floor.
- **Krait's hold-up** (scripts/spikes/jericho/world.json; era/compose-dress.js `lift-door`): the engineering lab's service
  lift on the north wall (its frame, the dark of its car behind, its call panel lit; its two leaves the level's things, a
  scene opens and shuts them), the console and the boards beside it; Krait and two of the
  lab's soldiers lying by the boards from the start. The third card in, the hold-up: the lab's soldiers gone from it, Coral
  to the boards with his gun put away, Krait up in the lane behind him and four metres off it, his gun raised at Coral
  ("Freeze. Hand over the key."), a low shot on him, the exchange, the keycard slid along the floor halfway between them
  (seen over Coral's shoulder), Krait lowering his gun to bend for it and Coral's dive, the fight held in one two-shot
  (blows traded, each a strike and a flinch, knocked back, dust and shakes, the explanation said between them:
  "Why did you even bring me here?", the encryption) then in close cuts, the roll past each other (Coral up with the
  pistol in hand, Krait backed to the lift with the card), and the lift: its doors open behind Krait, he is through them
  into its car, and they close as Coral fires, his rounds sparking off them.
- **Floors opened more than once, machines a scene moves, a ship seen and not walked** (era/program-core.js
  `basement.lift`, era/storeys.js; gameworld/infiltration-words.js `machines`, a moored ship's `walked`): a building's
  basement may open its floor several times (`lift: [{ w, d, at }, …]`, each its own opening, each named): a sea pen's
  basin and a platform's well beside it. A stealth level may stand machines, the shelves' own figures still (`{ id,
  mecha | craft, pose?, at, z?, heading?, hidden? }`: a mecha frame in its stance, its rolled form a `pose`, or a craft),
  which a scene glides, walks, spawns, vanishes and transfigures; its things may be as large as a lift's platform. A
  moored ship may be `walked: false`, its figure alone over its sea with no deck laid on the stage, so a scene can take it
  away whole.
- **The aftermath** (scripts/spikes/jericho/world.json): the sea pen laid half as large again, its basin long enough for
  the submarine, the walker bay's platform well at its head quay, the siege walker standing on its platform in the
  undercroft. The klaxon and its warning band, the hall pulsing red; the platform raised with the walker; the walker out
  to the basin's head in its footfalls, turned on the ship; its howitzer, the ship's facade blown off in blasts and smoke,
  a submarine under it; the walker folded into its rolled form (the morph) and onto the submarine's casing and gone; the
  dive out under the sea doors; Chandler and Coral on the radio, and the fade.
- A scene's shot takes a SET camera, `from` (a point [x, y, z?] or a spot): the camera stands there whatever the frame
  and turns with its subjects, for what no frame holds inside a hall, a submarine the basin's length or a walker walking
  off (rules-basic `shot`, the scenes reader and card). The aftermath's shots are set cameras: high over the well, low on
  the quay as it crests, down the west quay as it walks, high behind its gun, the east quay for the hull, the dive.
- A machine takes a `palette` (the mecha shelf's paint) and a `fold` into another of the level's mecha, the same frame at
  another stance, in `steps` poses between: each joint and the pelvis carried a step of the way, each pose a machine
  `<id>-fold-<k>` asleep. A transfigure `with: 'cut'` swaps one for the next in a frame, no transit, so a scene runs a
  machine through its fold as an animation. A building's `clear: true` leaves its hall bare of its stock (the program's
  `bare`, by role: a sea pen's quays without their freight). The aftermath's walker is painted arctic white against the
  dock, folds into its rolled form in eight poses, and its quays stand clear.
- Night Op, a theme card for a stealth game's quiet (`theme-cards/night-op.json`): low glass, a hairline, a cold
  blue-grey, no tape, slant or slam; the jericho world wears it. A moored ship's sea in a building keeps its hall's
  second opening dry (`shipSea.dry`, the building's `wells`): a platform's well over the undercroft is not the basin.
  The jericho build hears its levels as the runner does (the world's `sound` sheet and its `music` cue for the level).
  The aftermath: no boss band, the klaxon a sound; a sound on each beat (the klaxon, the platform's creak, footfalls,
  the gun, the blasts, the fold's clanks, the dive); its score tension under the level, battle as the floor opens, the
  level's own again at the dive; the radio over the action (both ends surprised) and, at the close, Chandler telling
  Coral to get out.
- A machine's `rig: true` stands it as the artillery range rigs its frame (combat/frames.js: each body on its bone, its
  walk keyed by its own gait, its tank form and the fold between), its gait's stride on its body and, a frame that
  rolls, its two forms (forms.js); this replaces the fold in poses. A glide that walks (`walk: true`) moves a body at an
  even pace facing along its way, its gait's phase on a cycle a stride, its height still carried; a scene's `form`
  asks a body with forms for another, its own transform clip played over its beat. A night building's bodies take its
  lamps (the stage's `shade`, HALL_SHADE): each lit by the lamps that reach it and throwing its shadow on the floor from
  the one that lights it most; while a scene's camera directs, the lamps nearest what it looks at. The page's sound
  unlocks on a key's release and any press too (a scene takes the keydown), and a level with an opening framed where no
  shell answers (an artifact) shows its title, so the press that starts it is the gesture its sound waits for. The
  aftermath: nothing said over the action, the two of them taken aback after it and Chandler telling Coral to get out;
  its walker rigged, walking off the platform and folding with its own clip.
- Hidden Jericho is played as one game: the prologue's build writes, beside its chapters, the light shell the runner
  gives a designed game (its title in the Night Op look, the chapters in order each opening the next, options, an end
  card) with its score rendered beside it, and its credits read from the recipe: a quick roll, `A game by Fulgren`,
  the studio with the version that built it, and the cast.
- An infiltration level plays a made hero's own moves where it is given them (`infiltrationCast` `moves`, from a level's
  `castMoves`): its crouch and its crawl, its climb up over a lip, its vault, its dive's roll and its throw, each the
  clip the hero was made with; given none, the yard's fallbacks as before. Coral plays hers in every chapter (her cast's
  `moves`), where she had crouched in the jump's wind-up and crawled at a walk.
- A made hero hangs from a ledge and shimmies along it in its own poses where it was made with the ledge's (`moves`
  `stunt: true`): Coral is made again with them (hang, shimmy, pull up and slide beside her crouch, crawl and climb), so she
  no longer hangs in the jump's flight.
- Hung from a ledge, a body puts what is in hand away, as the free run's climb does, and has it in hand again once it
  lets go or is up over the lip (unless it was put away for good meanwhile): its hang and its shimmy are seen with both
  hands up on the lip, not round a pistol.

### Multiplayer fixes: what the couch left over

- The gaps the couch work left: a pickup walked back over counts once, solo too; players 2 to 4 take supplies, hold a
  point and score their own; the gunner aims by a reticle; and on a split screen each player's view pulls in against a
  wall, carries its own HUD, and draws the page's finish.
- A coin or an item walked back over counts nothing more, in a one-player level too. Every level with coins or items to
  collect now records them this way, so its recipe changes.
- Players 2 to 4 take supplies (health into their own health, ammo, a power-up, a gun), hold a point for their side, and
  score their own coins in their corner beside the team's count.
- A driver-and-gunner level's one screen is the driver's chase view, no longer the gun's scope, and the gun's aim shows
  as a ring in the gunner's colour.
- On a split screen every player's camera pulls in against a wall as player 1's does, and the views follow the players'
  corners (player 1 bottom left, 2 bottom right, 3 top right, 4 top left), so each player's HUD sits in their own view.
  The camera's own effect passes (the creases, the occlusion, the fog) still show in player 1's view only.
- The hill-climb registry dates the Hijack City movers' `movers` mechanic (11-27), which came in without a date.

### Ebon Spirits: the knight's combat, slower and more deliberate than Fallen Angel's

- The Ebon Spirits template (the God of War and Dark Souls rail) is retuned so every blow is committed and paid for, and
  it is slower than Fallen Angel on every dial, with Fable of Artesia's sword between them. Its numbers come from the
  Souls games' frame data, doubled to 60 fps:
  - The roll is 40 frames, invincible for 24 of them (Dark Souls 3's 433 ms), and its tail is open to a blow.
  - The parry is open 12 frames after the guard goes up.
  - The lock-on reaches 15 m, and the camera sits 4 m back over the shoulder.
- The knight has no jump. A feel blended toward a template that jumps still jumps.
- One stamina pool, as in the Souls games. The sprint, the roll, every blow and every block spend it. Its refill waits
  half a second after a spend, runs at a fifth of the speed behind the guard, and runs dry into being winded. A blow is
  taken at any stamina above none.
- The knight's kit, a sword and shield:
  - Three cuts, each 44 frames or more, the blow 18 frames in.
  - The overhead heavy, 31 frames to the blow.
  - The lunging thrust on back + heavy.
  - No launcher, no juggle, no sidearm.
  - A world on the Ebon Spirits feel now finds this kit, where it used to borrow Fallen Angel's.
- Poise is a threshold in the knight's games. A blow chips a foe's poise (a grunt 30, an elite 60, a boss 110), and only
  a break, or the killing blow, staggers it. A chipped poise waits before it refills (Elden Ring's stance). Every other
  game keeps the rule that a melee connect always staggers.
- A hit freezes both bodies longer the harder it lands: a short freeze on a light cut, a held one on a heavy, God of War's
  beat.
- The knight carries a flask, a heal you commit to (the Souls games' Estus):
  - Three charges, each giving back four tenths of the body's health.
  - The drink takes 66 frames, and the heal lands at the 40th. The walk is slowed and no blow, guard, roll or sprint is
    taken through it.
  - A blow taken before the heal lands spills it: the flask is gone and nothing is healed.
  - It is drunk on H, or the D-pad's left on a pad. Only a game whose hero carries a flask has the key or the code: every
    other page keeps every byte.
- In a level fought room by room (the citadel's kind), the flask heals the level's own health, and the flasks left show
  on the HUD as a counter with the potion icon.
- Shrines, the Souls games' bonfires. A level's tasks may name a shrine between its fights (`{ rest: true, at: '<room>' }`):
  - A font stands at the room's middle. Walked into, it is a rest: the health full, the flasks refilled, and the place a
    death goes back to.
  - A death after it puts the hero back at the shrine. Every fight from the next one on is fought again, its foes stood
    again and its doors open until the hero walks back in. The fights before the shrine stay won.
  - A shrine after the last fight is left out, and the readout says so.
- Shortcuts: a door shut from this side that the far side opens for good (the wave gauntlet's `shortcuts`), so the way
  back to a shrine gets shorter.
- Five places for the knight's levels (`gameworld/ebon-levels.js`), each a building fought room by room, a shrine in
  the room before the boss's so a death in the duel is a short walk back:
  - the barrow (its mouth, the long passage, the burial hall, the king's tomb), in wight-light;
  - the dwarves' deep hall (the gate, the hall of pillars, the bridge over the deep, the throne), in ember;
  - the watchtower climbed a fight a floor, in gloaming;
  - the elven ruin (the porch, the colonnade, the court, the sunken garden), in starlight;
  - the fallen keep, in ashen grey.
  A pitch's words pick one (a barrow, the dwarves, an elven city…). The barrow, the deep hall and the elven ruin are new
  buildings (`era/programs.js`); the tower and the keep are the ones Fallen Angel uses.
- Seven new light moods, rows any building level can name: ashen, ember, gloaming, wight-light, starlit, snowlight and
  fenlight. Each keeps its
  shrine's flame lit and keys its boss's room brighter than the way to it.
- The knight's foes are orcs that come on, orc archers and the barrow-wight that takes several blows, fought one or two
  at a time. A knight of the foe shelf stands in for the Ebon Praetors until they are designed.
- The Ebon Praetors (`gameworld/praetors.js`): the knights who corrupt the world, the rail's duels, a row each. There
  are nine, then a tenth as the final boss. 1 to 3 escalate, 4 to 8 come in any order, 9 is the hardest. Each Praetor's
  fight is played by the boss runtime. Its named moves are told and have an opening after, and come faster as its
  health falls. Between them it fights as its foe class does, blows the guard blocks and the parry meets. Its moves are
  held to the boss laws measured on the knight's own body: its run and its roll, no jump. It stands in the boss room of
  the level its row names, at its own size; a level whose Praetor isn't designed yet keeps a dark knight.
- Svothrir, the First Praetor: a hulking hooded knight with a flail, fought in the fallen keep's treasury. He is slow and
  readable, and teaches the roll's timing: Gravefall (the ball hauled over his hood and brought down), Iron Crescent (the
  flail swept at chest height), and below half his health Chain Wheel (the chain let out and wheeled round him) and
  Rampage (a charge, spiked shoulder first). His figure is made from the drawing: a black hood with amber eyes in its
  shadow, pale plate banded across the chest, spiked pauldrons, a gold crescent and a gold toothed belt, a violet cloak
  torn to the floor over black rags, and a flail in his left hand.
- Volgoth, the Second Praetor: a tall, lean knight of a serpent cult, with a bear's head worn for a hood, dark arms under
  silver plate, a spear and a tall shield, fought in the deep hall's pit. He teaches the approach: his spear outreaches the knight's sword, so close in after its thrust or
  come round the shield. His moves are Adder Thrust (a coiled lunge), Hide Sweep (the spear at chest height), Shield
  Drive (a rush behind the shield), and below half his health Serpent's Spit (venom where the knight stood).
- Caillus, the Third Praetor, closes the first three: a knight in full plate and no cloak, a spiked helm streaming a white
  mane, a toothed greatsword in both hands, fought in the barrow's tomb. He teaches patience. Hew (the overhead
  blow) has a twin, Held Hew, whose wind-up is the same but whose blow lands six tenths of a second late, punishing a
  roll pressed too early. His other moves are Reaping Arc (a flat sweep) and Run Through (a lunging thrust), and below
  40% of his health Ground Splitter (the blade driven into the floor, a shockwave out). He fights in three phases.
- Horthval, the Fourth Praetor, the first of the five fought in any order: a horned warlord of the north with a great
  warhammer, fought atop the watchtower. His hammer breaks the floor, and he teaches the ground: read the floor and keep
  moving. His moves are Thunder Blow (a front rolling out from the blow), Skull Splitter (the overhead), Broad Swing (a
  flat sweep), Mountain Fall below 60% (stones brought down where they are marked), and Earth Breaker below 30% (a ring
  across the whole room). He fights in three phases.
- Hokkori, the Fifth Praetor: a wiry pale mage under a tall domed helm, his face a grin of gold teeth, fought in the
  elven ruin. He keeps his distance and his spells land where the knight stands, so he teaches the chase. His moves are
  Gilded Bolts (a fan), Hex Lance (a line that follows, holds and fires), Grinning Nova (a burst round him when the
  knight closes), Sigil Field below 60% (a checker of burning tiles), and Falling Stars below 30%. He fights in three
  phases.
- Nekros, the Sixth Praetor: a shadow mage, a bare flat-topped skull of layered bone (ivory brow, ashen cheekbones, a
  stained jaw, each stepped out from the next) smoothed into a flat dome, bone spikes arching up off his shoulders, a
  gorget of bone plates closed round his throat and ribs of bone on his breast, his robes torn into black blades, gold smoke coiling up his side, fought at the black altar
  of a new place, the dead temple. He teaches sight: he melts into smoke and falls from above, and the dark rises out
  of the floor under the knight. His moves are Shadow Fall (a plunge onto where the knight stood), Grasping Dark
  (spikes out of the floor, one after another) and Night Tide (a wave rolling out), then Soul Tether below 60% (a line
  that follows, holds and strikes) and Umbral Rain below 30%.
- A sixth place, the dead temple: a temple of the dead in corpse-light, with a porch, a long nave, a cloister, a shrine
  and the black altar. It is a new building (`era/programs.js` `dead-temple`), lit in wight-light, its altar keyed for
  the duel.
- Steelhead, the Seventh Praetor, the most capable duelist of the nine: a man of segmented steel, his head a tall dome of
  banded plates with a slit to see by, a black fur cloak whose beast still glares amber out of the pelt, pale fur on his shoulders, a katana, fought
  in the high court of a new place, the frost hold. He teaches the read: watch the hand on the hilt, hold the roll for the
  draw, close in when the blade is out. Cold Draw (the blade drawn across the chest) has a twin, Still Draw, the same
  stance held half a second longer. His other moves are Frost Step (he is past the knight down a lit lane), then below
  two thirds of his health Riven Air (the air cut open where the knight stands, cut after cut) and Steel Sleet (a fan of
  steel shards), and below a third White Silence (the whole court marked with cuts to come). He fights in three phases,
  the quickest of the Praetors so far.
- A seventh place, the frost hold: a hold on the high pass under snow, with a gate, the barracks, the wall-walk, a shrine
  and the high court. It is a new building (`era/programs.js` `frost-hold`), lit in a new mood, snowlight (a white cold
  fill off the snow, one flame for the way, the court in a hard white key).
- Morguis, the Eighth Praetor, the reaper of the dead marsh: a towering shape all hood and black robe, the hood's edge
  banded grey, nothing in it but two amber eyes, spikes along one shoulder, a great scythe. He is slow and lumbering and
  he calls the dead: barrow-wights rise round him two at a time, and fall when he falls. He teaches the caller: cut a way
  to him, never stand and fight what he calls. His moves are Reap (a wide marked arc) and Harvest (the blade at the
  chest), then below two thirds of his health Drowned Hands (the black water stirring where the drowned will reach up)
  and Knell (the scythe swung back, the air tolling before it falls), and below a third Grave Wheel (the scythe turned
  round him, the floor cracking). He fights in three phases, the slowest tempo of the Praetors.
- An eighth place, the drowned abbey: an abbey sunk in the dead marsh, with a causeway, the flooded hall, the ossuary, a
  shrine and the chapter house. It is a new building (`era/programs.js` `drowned-abbey`) in the drowned shrine's stone,
  lit in a new mood, fenlight (the marsh's corpse-candles: small wavering flames, a green murk, the chapter keyed pale).
- A Praetor may be a summoner (its row's `summons`). In a level fought room by room its summons are laid asleep with it,
  and a death puts them away with its fight (the wave gauntlet's arena `kin`), so the duel begins clean.
- Fixed: a summoner still asleep (a fight not yet begun, or one that comes after another) no longer calls its summons
  when the hero comes near; it calls once it is woken.
- A Praetor's hands are sized to its arms. A Praetor whose arms are thickened past the body's own (a brute's, a warlord's
  plated forearms) has its hands grown with them, a little more under a vambrace, so a hand no longer hangs small out of
  a heavy arm; a thin-armed mage keeps the body's own hand.
- The hero's body takes a `hands` word in its `tune`: the hand's size, palm and fingers together, about the wrist, for a
  body whose arms are tuned thicker. At 1 it changes nothing and is not stored, so every hero already made keeps every
  byte.
- A Praetor's figure is baked in its own arena's light (the plan's cube and shade), so it is made to be seen where it is
  fought. Its row may name a finish: the metals it wears and their wear (`materials`, the cube's: `{ age, <group>: … }`),
  the painted finish of its parts (`bake`) and its rim light (`rim`); and its body's effects: a flaming body in its
  colour (`states`) and how it goes when it falls (`vanish`).
- Every Praetor is finished in its arena's light: its metals real (worn steel, gilt, bronze, silver, the gold of Hokkori's
  teeth), its cloth, fur, leather and bone given their finish, its rim light tinted to its arena, and how it goes when it
  falls (Svothrir's and Steelhead's armour coming apart empty, Nekros dissolving, Volgoth and Morguis sinking into the
  ground). Volgoth's shield is planks bound in bronze; Morguis's cloak falls to the floor in one mass, his scythe crossing
  his front.
- Fixed: a figure remade from its words (design_game's make over a figure already made) keeps its painted finish and its
  rim light; they went into the remade hero's words, where the door does not read them.
- Svothrir's gold belt crosses only his breast, and his hood's opening is banded pale; Horthval's warhammer is heavier, its
  head half again as large; Volgoth's legs are armoured, slim silver greaves and knee cops bound in bronze, a band chased
  with serpent scales at each knee.
- Horthval's, Volgoth's and Hokkori's plate keep their drawings' colours, painted with a metal finish where a real metal
  read white in their arenas' light; Caillus's violet-black plate is lifted a step and edge-lit, his pale helm and
  pauldrons brightened, so he reads in the deep hall's dark.
- The knight's arenas have air. Each light mood names it, the building's own words (`atmosphere`, `fire`, `gate`, `grade`):
  - the haze thicker or thinner than the look's (the fen's thickest, the starlit garden's thinnest), and dust hung in the
    light;
  - the torches burning live: real flames that sway, flicker their light, throw embers and smoke; the barrow's and the
    dead temple's in a pale corpse-blue, the drowned abbey's corpse-candles green;
  - the fog gate, the veil each fight seals its doorways with, in the mood's colour (ash grey, ember, dusk violet,
    wight-green, starlight, snow, fen-green) where every gauntlet's was the same dark red;
  - its own grade, so each arena keeps its mood's colour where one game holds several.
- A building level may say its own `atmosphere`, `fire`, `grade` and `gate`; a wave gauntlet's arena its own `gate`
  (`{ color, w, h }`). Unsaid, every level and gauntlet is as it was.
- The duel's music: a building fought room by room with a boss's fight asks the score for its fights and its boss, and
  the boss's piece comes in once the boss's arena is sealed (the score's `audio.bossVar`), as a side map's does when its
  room shuts. A Praetor's waking is tolled by the great bell, its first move.
- A Praetor may carry a shield. Between its moves the shield is up and blocks a blow at its front; it never parries.
  Three blows in a string break it open for two and a half seconds; a pause lets it mend. It is down through a move and
  its opening, which is the time to strike.
- A flail on the equipment shelf: an iron eye on the haft, a chain arcing out and down, a spiked ball at its end
  (`{ item: 'staff', parts: { hilt: 'arm', end: 'flail' } }`).
- Fixed: a fight or a shrine up a stair (the keep's solar and treasury, the tower's guard room and lookout) is now laid
  on its own floor. It was laid on the ground floor under it, in Fallen Angel's keep and tower too. A death in a fight
  before the shrine last rested at now begins that fight again; it used to leave the hero fallen.
- The fallen keep's treasury at a Praetor's scale (the arena vertical slice): about 24 by 34 metres under a 14-metre vault,
  a great window on its far wall behind Svothrir, its cold light the room's backdrop, so he stands as a silhouette
  against it; a beam of that light falls through the air across the floor where he fights.
- The treasury's floor is designed, not one field of tile: a dark course of the trim's stone along its walls, a worn
  processional walk from its way in to the great window, a duel medallion inlaid where the fight stands (pale and dark
  spokes between two pale bands round a dark heart), and ledger stones, the room's dead, set in rows either side of it.
  A plot room may name its floor (`floor: true | { border?, walk?, medallion?: { r, spokes? }, ledgers? }`): laid flat
  over the floor, so the floor stays one plane to fight on.
- The treasury's walls are hung with Svothrir's banners where a crypt's burial niches stood: a dark violet cloth in every
  other bay, hung from an iron bar under the string course, its hem cut in a swallowtail, edged in gold and bearing his
  gold crescent, the gold catching what light there is; the great window's bay left bare. A plot room may say its walls
  (`walls: { banners: true | { cloth?, trim?, gold?, device?: 'crescent' | 'none' } }`): banners in place of niches.
- The treasury's walls in rhythm: piers stand at every bay line, tall ones rising to a carved capital over a gilt ring,
  an engaged column on their face, and short ones to the string course, by turns out from each wall's middle; the bays
  between hang banners and carved shields by turns (a pale heater shield, its rim and its crescent gilt), each wall
  symmetric about its middle, an odd wall's middle bay the house's sigil (a framed dark panel, its crescent in gold), the
  bay before the great window bare. A plot room may say it (`walls: { banners, piers: true | { w?, out?, gold? } }`).
- The treasury holds an obelisk where the crypt's tomb stood: a marble needle on a stepped pedestal, tapering to a gilt
  pyramidion, about seven metres under its vault. A plot room may say its set piece (`focus: 'tomb' | 'open-tomb' |
  'altar' | 'well' | 'obelisk'`). Its banners hang plain, no trim and no device (a banner's `trim: 'none'`).
- How a Praetor's arena is designed, distilled from the treasury: the principles every arena keeps and the dials each
  turns to be its own, [docs/praetor-arenas.md](../docs/praetor-arenas.md).
- The barrow's tomb, Caillus's duel, by the arena formula: raised to an 11-metre hall under the mound, square, keyed by an
  oculus in its vault whose cold green light falls straight down on an eight-spoked ring, bronze-ringed piers tall and
  short over its burial niches, wet green-grey rubble walls, and the barrow-king's throne at its far end, broad, its
  back banded in bronze. New room words: `oculus: { r?, strength?, color? }` (its shaft too), `focus: 'throne'`, and
  `walls: { piers }` alone, the kit's niches kept under them.
- Volgoth fights in his own guard, low behind the tall shield with the spear couched at his hip, and winds up and
  strikes in his own poses: the Adder's Thrust coiled back behind the shield and struck out long, the Hide Sweep swung
  wide across, the Shield Drive set low and driven in, the Serpent's Spit reared back and struck forward. He walks a
  serpent's walk, low, long and level, leaning in.
  His spear leads with its blade: a held item may say its `hold` (`'blade'`: its head leading from the fist along the
  arm, a spear's; `'haft'`: its head up past the hand, a staff's), where a pole was always held as a staff and so thrust
  butt first.
- The pit, Volgoth's duel, by the arena formula: the deep hall's throne room made a colosseum, about 32 metres square
  and 16 high. A sand floor, round, its stone kerb at its edge, raked in rings and stained; a drum of stone tiers
  stepping up and out to the walls round it, a colonnade on the top tier; a ring of live braziers on the first tier, the
  room's only light; a passage cut through the tiers from the way in down to the sand; and across the sand the
  champion's gate, its portcullis raised, the dark behind it. The tiers are solid to walk into. The hold takes a warm
  palette of its own (a rust-brown rock, an iron-red accent). New room words: `pit: { r?, rows?, rise?, step?,
  braziers?, colonnade?, sand?, stone? }` (era/pit.js) and `focus: 'gate'`; a dungeon kit's dressing leaves a pit's sand
  and walls clear. A fight laid in a pit is laid on the square round its sand (its ring and its boss on the sand, the
  tiers bounding it) and leaves the sand bare of its pieces; the sand is wide enough for a boss fight's ring.
  Its braziers light it warm: a lamp may keep its own hue in a toned room (`ownHue`, form/room-light.js), its colour as
  written, where every other lamp's hue is read against the building's median lamp (in the deep hall a red glow two
  rooms off, against which the braziers' orange read blue). The pit's braziers keep theirs; no other lamp changes.
- Caillus fights in his own guard, the greatsword two-handed and low, its point at the knight's chest, and strikes in his
  own poses: the Hew and the Held Hew lifted over his helm and brought down, the Reaping Arc drawn back low and swept
  across at the knee, the Run-Through set at the chest and driven out level, the Ground-Splitter raised high and driven
  point-down into the floor. He walks a champion's walk, measured and upright. His blade's point kicks up the barrow's
  grave dust where it runs near the floor and bursts it where it is driven in (a figure's `drag: { tip: true, dust? }`).
- The fallen keep's walls are laid in finer, longer courses with thin joints close to the stone's tone (its cube's
  `surfaces.wall` over its reference's stone): dressed masonry, not a child's blocks.
- A plot room may name a great window (`window: { w, h, strength?, color? }`): large on its far wall, its light the
  room's backdrop, and its shaft, the light falling through the room's air from the window to its floor (a page
  channel, `shafts`, only on a page whose stage has one; every other page keeps every byte).
- Fixed: a fight in a room up a stair stands its foes on that room's floor. Its spots were read against the ground, so
  every spot a storey up counted as a perch, and a foe with no perch to take was stood on the floor under the room: the
  fallen keep's Svothrir fought from the gatehouse under his treasury, the watchtower's Horthval from under his lookout,
  their blows still landing through the floor.
- Fixed: in a lamp-lit room upstairs with a laid floor (the treasury's), the fighters cast no shadow and a dark square
  stood round each one's feet instead. Three causes: a building's upper storeys' lamps (their torches and their great
  windows) never reached the page's lamps, so a body upstairs stood in no lamp's light and threw no shade from one; its
  shade (its copies thrown from its key lamp and the soft pool at its feet) was drawn before the floor's blend layer,
  which painted over it; and the pool wrote its depth across its whole square, cutting the floor out round each body.
  Every storey's lamps now come through, lifted to their storey; the shade is drawn after the floor's blend layer; the
  pool writes no depth. Svothrir now throws his shadow from the treasury's window across the floor.
- Fixed: live fire in a room drawn as form (the gen-7 rooms) left its walls black: the fire's light and the room's shader
  each declared a variable of the same name, and the room's shader no longer compiled.
- Svothrir winds up and strikes with his flail: the chain hauled up over his hood and brought down (Gravefall), the flail
  drawn back behind his left hip and swept across at chest height (Iron Crescent), raised and wheeled then flung round
  (Chain Wheel), his spiked shoulder lowered and driven in (Rampage). Between his moves he stands in his own guard,
  stooped over his feet planted wide, his right foot forward and the left heel up, the flail hung at his knee. A
  Praetor's row may say its `stance` (a clip's keys, its idle in the duel) and its own `poses` per pattern
  ({ wound, struck }); every Praetor now winds up and strikes on its moves' patterns, its own poses or the shelf's,
  turned to the hand its weapon is in, and every key of them stands on its stance's planted feet, never feet together.
  A Praetor with no stance of its own stands in the Praetors' guard (`PRAETOR_STANCE`), turned to its hand.
- The Praetors stalk: each walks on its own baked walk instead of the library's walk and jog: a wide base, the knees
  bent, slow and heavy, the weight rolling over each foot, the body hunched forward, the arms held (`PRAETOR_WALK`, the
  hero door's walk dials). A row may say its own (`walk`): Svothrir's the heaviest, Morguis's a slower, lower drag,
  Steelhead's a duelist's, lighter and quicker on a narrower base.
- Svothrir drags his flail: its chain runs from the haft's eye to the floor and the spiked ball drags behind him as he
  walks, scraping sparks off the stone, swung up off it when he hauls it and throwing a burst of sparks where it is
  brought down hard. A figure may say `drag` (`{ hand, ball?, slack?, links?, iron?, spark? }`): the World page hangs
  the chain and ball from its held haft's end and swings them (a page script only on a page with such a figure; every
  other page keeps every byte). A Praetor's row may say it. The armoury has a new end for a haft, `eye`: the flail's
  iron eye alone, its chain and ball left to the page.
- The boss shelf poses three more patterns for a person's body: `scythe` (a sweep at chest height), `ring` (a weapon
  wheeled over the head and flung round) and `charge` (a shoulder lowered and driven in), and `mirrorPose` turns any pose
  to the body's other side for a left-handed boss. A castle boss's clips are unchanged.
- Every exported game page carries the new runtime code, so their recipes change, but the new rules are opt-in: a game
  without the knight's feel or kit plays exactly as before.
- Ebon Spirits has a look of its own on the game UI runtime, the `ebon` theme card: bone serif on near black, gold
  hairlines that catch the light like a Praetor's gilt, the focused item glowing gold, a slow dip to black between
  screens, a vignette, the crypt's sounds; life in blood red, stamina in moss, the boss's bar a deep red. A rail may
  carry a look over the one its genre gives it (`POLE_LOOKS` in `playscape/ui/interface-look.js`): its world wears it
  with no `ui` written, in the card's own colours (the world's palette only with `ui: { colour: 'world' }`), and the
  interface review says it is the rail's own. An Ebon Spirits game now draws its title, pause and results, and its HUD,
  on mana-ui in that look: a bare HUD on the scene (no cards, the level badge left to the status page), the knight's
  life and stamina at the bottom left, the flasks at the top, and the Praetor's name, title and health in a long bar at
  the top of the screen through the duel. Other games are unchanged.
- Fixed: a mana-ui HUD's banners and toasts lost the fields of the event that called them (`{event.n}` said nothing):
  the bus's log keeps an event's type alone. The HUD now keeps each field its rows name as a var of its own, set by a
  reaction it adds once; a page whose rows name no field carries none of it. And the wave gauntlet's count of waves is
  carried as `waves` (`of` is a word of the bus's own and was never on the event), and a gauntlet of a single wave says
  no "Arena 1 of 1 · Wave 1 of 1": a duel's read is its boss bar.
- The Warrior: Ebon Spirits has a hero of its own, and the rail's pitch lays him where the pitch writes none
  (`EBON_HERO` and `EBON_CHARACTERS` in `gameworld/ebon-levels.js`). A grown man on the realistic body under a dark
  gambeson, dark steel knight's plate over it with its gorget and brass trim, a great helm shut over his face, a straight
  sword in his right hand and a heater shield on his left arm; no powers, a heavy composed walk. His face is never seen,
  so no one's face is carried as the player's. The game calls him Warrior: his name over his health in the HUD and on his
  mints' titles.
- The great helm (`greatHelm`, headgear/cards.js) on the realistic head (headgear/realistic.js, a `helm`): a dome fitted
  over the head and its hair with no brim, its band low at the nape and in brass, set flush on a plate wrapped all the way
  round from the brow to under the chin, held flat across the face, the ears inside it; a dark slit across the eyes and a
  brass bar down from it to the chin. Its tiered-body side is a faceless kit with the same cross. A hat may now be built
  with no brim.
- A gameworld hero may wear armour and headgear: its adornment page's `wear: { armor?, headgear? }` (an armour build
  without its type, and a headgear word, each judged as the hero door judges it) is worn by the equipped hero, the one
  that plays, over its bare base. And a hero may be `called` something (`characters.hero.called`): what the game's
  screens call it, as a co-star's `name` is; the mana-ui HUD says it over the hero's health (`hudToMana`'s `heroName`,
  nothing where none is said) and its mints are titled with it.
- Fixed: a boss whose fight is not the first of its level (its wave not called yet, dormant and off the field) was read
  as downed on the first frame, so its fight, and with it the level, was cleared before it started (the boss runtime's
  alive check took `gone` for felled). A boss not on the field is now neither downed nor on the boss bar until it is
  called. The single-room duels never met it: their boss's wave is called at once.
- A building level with a name is titled by it on the game's screens ("The Fallen Keep", not "fallen-keep · building"),
  and the Ebon plans' names are in title case.
- The knight rolls on Space: a feel with no jump whose dodge is a roll takes the dive on one press (`rule.dive: { jump:
  false }`, feel/lower.js), and the dive reads the jump's press where the page sends no dive of its own
  (worlds/controllable/dive.js); the level's legend says "Space roll". The double tap of the sprint still rolls.
- Fixed: a boss's fight could be missed for good: a level's fights were armed only in order, so a room passed by (the
  keep's armoury, off the way up) kept every later fight, the Praetor's with it, from ever beginning. A wave gauntlet may
  now `skip`: a later arena walked into before its turn begins, those before it passed by and never woken; a fight under
  way is never left. A building level with shrines (the knight's) skips.
- Fixed: a great window's shaft of light was footing: the ground's probe took it as a floor, and the knight walked up the
  light. The shaft now takes no ray.
- Fixed: the knight's rooms pulsed: a torch's light followed its flames' flutter (their length to the power 1.4), so a
  stone room lit by one torch swung about a third of its brightness several times a second. A fire may say `steady`
  (0 to 1, how much of the flutter its light leaves out; the flames still dance), and the Ebon levels' torches hold 0.8
  of it.
- Ebon Spirits has sound and a score of its own, laid by the rail's pitch beside the Warrior where the pitch writes
  none (`EBON_SOUND`, `EBON_MUSIC`, ebon-levels.js): the sound sheet in the realistic style (steel and stone, never the
  mouth's foley), solved from the knight's kit (each cut's swing and blow by its weight, the guard's block, parry and
  break, a blow taken), its foes' shouts, grunts and falls, and each room's floor underfoot; the orchestra's score, each
  level its exploring piece, its fights' and its Praetor's own once the boss's arena seals; the menus' crypt set.
- The Warrior runs as a hero: a long open stride, the knee driven and the arms pumping, on a fighter's broad base, where
  he had plodded with his feet on one line (they landed about 11 cm apart; now about 20 in the walk and 22 in the run).
  The hero's motion has a sixth axis, `base` (narrow ↔ broad: how far apart the feet land, the walk's and the run's,
  hero-vibe.js), and two words over it: `heroic` (the athlete's stride and flight, bold, on the broad base) and `broad`
  (the base alone). The Warrior moves `heroic, heavy, composed`.
- The Warrior's skin is the gambeson's dark brown, so the little that shows between plate and helm reads as the same
  cloth, not a pale body under the armour.
- The Praetors' capes no longer fold through themselves when they move. A cape's lower half was skinned like a skirt,
  to the nearest thigh, so a stride or a swing scissored the cloth with the legs and tore it into creases (the cause the
  fallen-angel rail's posed coat found in its coats: cloth carried by the thighs shards, cloth carried by the pelvis
  holds). A cape takes `hang: 'hips'` (body-garment.js, carried by the outfit's cloak): below the waist it rides the
  pelvis alone, blending from the back to the hips down its length, and every Praetor's cloak wears it with
  `arms: false`. Measured on the First Praetor's clips, the cape's area turned face-down against its rest went from
  up to 0.9% to none in every clip; the torn hem stays torn.
- A knight's level is the room and the battle: the Praetor's arena laid alone, the duel its one task, no rooms walked
  to it and no shrine before it (a death goes back to the arena's door). A building can be one of its rooms:
  `rooms: { <room>: { only: true } }` lays that room by itself on the ground, its entry and its goal, a room the template
  stands a storey up over another taking that room's size where it gives none (era/programs.js). `ebonLevelPlan(id)`
  lays the arena so; `ebonLevelPlan(id, { walk: true })` keeps the whole building, fought room by room to its shrine.
- The Warrior runs the sprint, the heroic run, on W with nothing held, where he had jogged until F was held; it spends no
  stamina, Z still walks and backing off keeps the run. A feel card's `ground.pace: 'sprint'` says so (feel/lower.js,
  the platform rule's `runSprint`: the sprint's pace, stride and clip running forward). And he carries his shield: a
  weapon's `offhand: 'still'` holds the off arm where the fighting stance holds it through the walk, the run and the
  sprint, a small sway with the step, where it pumped with the stride (hero-swing-body.js `offhandClip`); the sword arm
  keeps its carry. The knight's sword and shield say it. The sprint he runs is his own: a hero whose motion carries a
  sprint (a vibe that moved it, hero-vibe.js) sprints it over the animation library's, at its own stride (player.js
  `HERO_GAIT_STRIDE.sprint`, 2.93 m a cycle, the platform rule's `sprintStride`), so the heroic stride and the held shield
  are what plays; a hero without one sprints the library's as before.
- The deep hall opens on the pit's sand, at the ring's edge on the way in, where it had stood the Warrior up the tiers
  outside it (the follow camera pressed into his back by the tiers behind); a death there puts him back on the sand too
  (tasks.js: a level whose first fight is in a pit in the room it is entered by says its `start`, the hero placed there,
  levels.js; the arena's own start brought onto the sand).
- A Praetor's blows hurt. Its hazards took the knight's body's hp, which nothing reads, and never his own (the
  gauntlet's, his bar's and his death's), so no Praetor could wound him: a boss whose hazards `count` makes each one
  landed a hit, the bus's `hit:<id>` the gauntlet's hp takes as it takes a foe's blow (boss.js; every Praetor's rule says
  it).
- A Praetor closes before it swings: its move is picked among those whose `reach` covers the knight where he stands, and
  none while none does, so it walks on in (the boss director's opt-in `closes`, boss.js; every Praetor's rule says it).
  Caillus had opened with a hew from five metres, out of its reach, and swung at the air while the knight held off; he
  now opens with the Reaping Arc that reaches him, hews once he is close, and his first phase carries the Run-Through
  too, so a knight who keeps his distance is closed on.
- Volgoth no longer vanishes from his pit. His shield drive carries him sixteen metres and his thrust nine, along their
  lanes with nothing in the way, so a charge from the middle of the sand ran him up the tiers and into the wall, out of
  sight. A Praetor is kept to its fight's ground: the boss director's opt-in `field` (boss.js), a charge or a carried
  lunge stopping at its edge, every Praetor's the sand or the room it is fought on (tasks.js). And the pit is larger: the
  deep hall's throne room 44 metres square, its sand about 34 across, where it was 32 and 22.
- A Praetor walks at its own walk's pace. Each stalked on its slow, heavy walk at its bestiary class's speed (3.6, 2.4
  and 5.1 m/s for the first three) over a jog's stride, so its feet slid and it read as a body that only follows the
  knight. Its pace is now its walk's: the ground its walk covers a cycle (praetors.js `PRAETOR_STRIDE`, measured on its
  cast's body as the hero door walks its row's dials), at its tier, over the walk's seconds (`praetorPace`; Svothrir
  0.62 m/s, Caillus 0.71, Volgoth 0.72), its stride the same ground, so its feet stay planted; it closes on the knight
  with its lunges and charges. A Praetor walked faster is its row's walk words (`seconds`, `strideLength`).
- A blow is seen, given and taken. The Warrior flinches when he is struck, on his own stagger (the world's `moves`: its
  people take blows on their own rigs), the stick not his for a third of a second, then stands invincible a second, his
  body shimmering, so the next blow of a flurry does not land too: a feel card's `hurt.flinch` (the clip, a hero with no
  takes), `hurt.stun` and `hurt.mercy` (feel/lower.js; the platform rule's `flinchClip` and `mercy`, rules-platform.js);
  a blow taken mid-cut breaks the cut off, as a roll does, and none is begun while he flinches (combat-melee.js).
  A cut that lands on a Praetor lights it ember-hot for a fifth of a second (its body's `hitTint`, the page's, emitted
  only where a body says it). And a Praetor's blows are read off its body, not the floor: no mark under them (the boss rule's `marks: 'none'`,
  boss-view.js), its wind-up told by its body and its strike's follow-through held, struck, until its opening is half
  spent, then given back to its stance (`recover`), so a blow that lands is seen to come and to be spent.
- Volgoth reads as the others do, and his shield too: a blow his guard turns aside flashes his steel cold blue (his
  body's `blockTint`, the page's, beside the hit's ember), so a blocked cut is told from one that lands; and the one blow
  his body cannot show, the Serpent's Spit that lands where the knight stands, keeps its mark on the floor (the boss
  rule's `marked`: a Praetor's moves of a thrown pattern, boss-view.js; tasks.js lays it). He stands a gladiator's
  guard: his feet three hips apart and split long, his hips sunk deep (crouch 0.58 where it was 0.3) and the trunk
  hinged over them, every blow thrown from there; his walk wide-based and deep in the knee, its pace measured again.
- A bar's figures are whole (mana-ui's `bar`): a boss a cut took a fraction off read "66.69999999999999/75"; the value
  is now rounded up, so a bar never reads nought while anything is left of it, its max rounded.
- A Praetor keeps the knight before it. Svothrir saw and Volgoth remembered, so out of their eye they searched: in a
  duel with the knight circling, Svothrir faced half a turn off him for most of it (121 degrees, measured) and Volgoth
  swung as far. A Praetor now always knows where the knight is (its mind's `perception` unsaid), never stands off its
  blade when its swings do not land (`meleeGiveUp: 0`), and turns to him between its moves wherever it walks (the boss
  director's opt-in `faces`, radians a second, boss.js), never while it reels or lies: all three hold him dead ahead.
  The boss bar says its name alone, no "the First Praetor" under it. And the Ebon look's loading screen shows its bar
  without the share done in figures (a theme's `progress: 'bar'`, mana-ui theme.js; unsaid, every look as it was).
- A hero is credited by the name the game calls it (credits.js `castOf`: its `called`, else its `name`), so the knight's
  game rolls "Starring: Warrior" under its derived credits.
- A Praetor is solid: the knight is stopped at its body and never walks through it (each Praetor's body `collide`, its
  egg's, and the knight's beside one: core.js stepBodyCollisions, the Praetor holding, the knight given way).
- A blow is seen thrown. Between its named moves a Praetor's mind throws its class's plain blow, and its figure had no
  clip for a swing, so that blow landed with nothing moving: a knight standing close was hurt by a body that only stood
  there. Each Praetor now carries a `blow` clip (praetors.js praetorClips: from its stance through its first blow's
  wind-up and strike and back, the cleave's where it has one), every swing state its figure's (PRAETOR_MOVES).
- A blow taken is felt: the camera shakes (the wave gauntlet's opt-in `struck: { shake }`, a feel card's `hurt.shake`)
  and the knight lights blood-red a moment (his body's `hitTint`, the card's `hurt.tint`), beside his stagger, drawn whole
  while it flashes and shimmering in his mercy after. A body drawn unlit (no light of its own to add, the knight's) takes
  the flash in its colour, turned to the tint and brightened, its own given back after.
- A Praetor's blow reaches as far as its weapon, and no further. Its moves were laid at their patterns' own throw: the
  First Praetor's Iron Crescent swept nine metres and his Chain Wheel rolled out to eleven, a flail's swing that found
  the knight wherever he stood, unseen now its floor is unmarked. A Praetor's rule says its weapon's reach, `arm` (its
  row's: Svothrir's flail on its chain and Volgoth's spear 3 m, Caillus's greatsword 2.6, PRAETOR_ARM else), and the
  boss director holds each hazard of a move it does not throw to it (boss.js): a blow's line and a ring's front to the
  arm, edge and all, a sweep's and a cone's reach no further, and a charge or a lunge a disc of the arm's reach that
  moves with the body down its lane, never the lane lit at once. Each such move is taken only from within its reach
  (`closes`), and its mind's plain blow is struck at it. Measured on a knight standing still: each of the three's blows
  lands to its weapon's length and not a step past it; a charge reaches as far as the body runs; the Serpent's Spit, a
  throw, keeps its mark.
- The knight is played on the orbit camera: W A S D move him by the camera, and the mouse or the right stick turn the
  camera, never the keys (the rail's start lays `camera: 'orbit'`, pitch-start.js; levels.js's action hero on it, `move:
  'camera'`). Where he had W / S to run and A / D to turn him, the camera behind him. He runs into the duel as out of it
  on it (levels.js `runsInCombat`, the knight's beside the stylish games'), and an action hero's legend on the orbit
  camera says what it is: "W A S D move · mouse / right stick look", where it said A / D turned him.
- The knight's camera frames the fight, not the hall: a shoulder card's orbit (levels.js `shoulderOrbit`, the feel card's
  `view.off`) stands over his right shoulder and is never lifted by a tall room, where in a 16 m hall it had stood 5.5 m
  up and aimed over his head, the knight falling out of the bottom of the frame. Its distance and height stay a person's
  chase (hero-chase.js); the card's own D and h were set in the feel lab's wider view. A third-person card's chase, and
  a building's tall rooms for it, as they were.
- The knight holds his guard: always in combat (rules-platform.js `combat.always`, levels.js `HOLDS_GUARD`), his sword
  drawn and his shield up from the first step, moving in his guard at 3 m/s with nothing held and running while F (the
  pad's LT) is held; the legend says "F run" where it said "Z walk". Where he had run with the blade on his back until a
  Praetor came within 10 m.
- His sword is a long blade, 100 cm where an arming sword's is 76 (ebon-levels.js `SWORD_BLADE`, the build's
  `parts.endLength`), one hand's beside the shield, and his blows reach the further for it (the held strike's reach is
  the blade's length and the arm's). His swings cover more ground: the kit's art is `inspired` (docs/sword-arts.md: the
  wind-up and the follow-through wider, the stance deeper, the arm and blade one line at the blow), the two side cuts
  sweep 200° and the first 160° where the default cone is 140°, the overhead 110° and the thrust a narrow 60°, and every
  blow steps or lunges its full travel (combos.js EBON_ARSENAL).
- Volgoth's shield gives: two blocked blows break it where three did (half its pool a blow, `PRAETOR_SHIELD`), it mends
  at half the rate (a tenth a second) and a break staggers him four seconds where it was two and a half; and he turns
  slower behind it than the other two (tasks.js `PRAETOR_SHIELD_TURN`, 1.5 rad/s where they turn 4), so the knight can
  come round it, as his habit says. Measured face on (the knight cutting for 30 s at a standing Volgoth), the knight's
  blows land about 84 % of what they would with no shield, where they landed 66 %. (And frost-hold, a plan outside the
  demo, stood a pack's ring too small for the knight's longer string: its barracks are 20 m across where they were 18.)
- Horthval, the Fourth Praetor, fights in his own body: his guard (the warhammer two-handed across him, its head up by
  his right shoulder, feet planted wide and low), his blows each posed wound and struck (the Thunder-Blow heaved over his
  horns and beaten into the floor, the Skull-Splitter drawn back over his shoulder, the Broad Swing hung low and swung
  round flat, the Mountain-Fall driven up into the stone over him, the Earth-Breaker raised at full stretch and brought
  down on the floor on bent knees), a heavy warlord's walk (his stride measured, 0.794 m a cycle), and his hammer's reach
  (`arm` 3). His hammer is gripped as a blade is (`hold: 'blade'`), its head leading from the fist, so his blows bring the
  head down and not the heel; at rest it lies over his shoulder as drawn. His touch: dust where the hammer's head drags
  and, where it is beaten down on the stone, a burst of dust and embers (a figure's `drag` with its tip, and its new
  `spark`: flail-drag.js; a drag without `spark` throws none).
- The watchtower's lookout is the arena formula's fourth room (docs/praetor-arenas.md): 30 metres square under a
  13-metre roof (the base 30 across, the lookout its twin three storeys up), the dusk low and orange through a breach in
  its far wall and laid long across the floor (the great window's new `breach`: a broken outline, the wall opened from
  near the floor, its shaft run long), a compass rose at the fighting centre (a medallion's new `rose`), amber banners
  between piers of black iron, its walls a weathered hill-stone laid as random ashlar, and the tower's alarm bell hung
  high in a frame of black iron before the breach (a focus's new `bell`, era/crypt.js). The demo carries it as its fourth
  level.
- Volgoth fights from his crouch. Every key of his blows is laid over his whole guard (a Praetor row's new `onStance`:
  what a key does not say, its hips' depth, its trunk's hinge and lean, its head, is the guard's), so no thrust, sweep,
  drive or spit stands him up out of it; the spit's rear is lower. He walks lower, the knees deeper and the trunk further
  over them, at the same pace on a quicker step. He presses: a move every 1.8 seconds where it was 2.6, the spit his from
  the first, and every 1.4 below half his life.
- What stands in a great window's light now throws its shadow on the floor, live (a window's new `cast`, era/stage.js;
  scene/channels/shafts.js): the shaft's light falls parallel, so the page draws a depth map along its fall, clipped at
  the wall's face so the wall, the opening's glow and the sky beyond stop nothing, and lays a patch under the beam that
  darkens the floor where the map says the light is blocked. In the lookout the bell's frame and the bell lay long
  shadows down the floor toward the door, and Horthval and the knight cast theirs as they move. A casting window's light
  also leads the page's relief lamps wherever the eye is (a light's `lead`, form/room-form.js, scene/channels/form.js).
  A page with no cast window emits its shafts byte for byte as before.
- A room's floor can stand its tiles proud (a plot floor's new `lift`: 1 to 4): the form render reads its tiles' relief
  that many times as deep (form/room-form.js), so a joint sinks and a tile's edge turns the light. The lookout's is 3.

### Action games: no counter tackle, no clash

- The counter tackle is gone. A tackle into a foe that is mid-swing is the plain body-check it is into anyone else: a
  small chip and a stagger. It no longer topples the swinger, refills the tackler's boost, or plays the shove-down
  cinematic with its side-on camera. `counterDamage` is no longer read.
- The clash is gone. Two swings that meet no longer lock the pair face to face, invincible, and shove them apart: each
  blade lands as a hit. `rule.clash` and `clashRetreat` are no longer read. A hero whose blows clang (`rule.clang`) still
  rings on a blade it meets. The contact sparks every hit leaves (`clashes`) stay.
- Foes no longer use either. The opportunist temper no longer charges a raw swing it sees, and no longer holds back its
  own blade for fear of that charge; a mind no longer rolls back off a clash. The `counter` and `retreat` strategies
  leave the mind's repertoire.
- Foe casting no longer steers away from the counter: a hero who plays strings can now meet an opportunist foe, and a
  boss's phases in a world armed with a kit are the mind's own again (no `bossPhases`). The action RPG's foes drop
  `clash: false`.
- Every page that embeds the action runtime changes, and its byte pins with it.

### Astro Girl's saber: drawn only to cut, its slash a crescent off the blade

- Astro Girl's light saber (and Zero Boy's, the same kit) is out only through a cut: standing, running, jumping, dashing
  or on a wall her hand is empty, the hilt, its light and its ink gone; a cut brings them out. Vampire Sonata's steel
  sword stays in her hand. A saber feel's rule carries `sheathe` (feel/saber.js); its hero's figure marks what the hand
  holds (`heldM`, world-scene.js: the hero baked bare, the held piece's corners those laid past the bare hand's), and the
  page's cel body draws them, and their ink, only while a cut plays.
- A light saber's slash is its blade's TRAIL (round-look.js `SABER_TRAIL`): the blade kept through the cut's own window
  (not its wind-up), the tip's path kept an arc between frames, a ribbon continuous off the blade whose older end draws
  in toward the tip as it ages, so it thins to a crescent along the tip's arc and fades; the slash's light across it
  (the white-hot edge along the tip's path, the hue, the hue deep inward). The arc slash stays for a blade with no
  strand of light (the steel sword's), now itself a crescent tapering at both ends (`SLASH_LOOK.crescent`).
- Fixed: the light saber's blade stayed drawn, floating where the cut ended, after every swing. Its shown was `undefined`
  between cuts (no `saberOut` set) and three.js hides only `visible === false`; it is a true or false now.

### Director offload: refusals at the write, not at export

- A world's `play` block is checked when it is written, whether or not it asks for a UI direction: an item of a kind
  the game does not have (`keepsake`), a cue or a menu that does not read, is refused at `mint_building`,
  `create_sketch` or `update_sketch`, naming what it may be, instead of first at export. A house's play block was not
  checked at the write at all.
- A building level's goal is checked when it is written: a goal that names no room is refused at the mint or the
  edit, listing the rooms it could name, instead of failing at the level's first read.
- A building level's goal may name a room by its glyph (`'B'`) or its name (`'lounge'`) when exactly one room has it.
  A goal that resolved before resolves to the same room.
- The cues card (`get_play_vocab({ id: 'ui-cues' })`) carries a worked "things found" example: each thing opens its
  menu every time it is used and counts once (a cue on `cue:<id>` with `once: true`), and the ending reads the count.
  It says what one press of the interact key does where use zones overlap: it answers the place nearest the walker,
  so two cues that each declare an area at one spot leave one never fired, while two that name the same anchor or
  spot share its place and both fire.
- A new UI law, `use-apart`, advises when two use cues each declare an area at one spot, and names the fix.
- A building's rooms, doorways and pieces can be named by a play block's cues, as a stage's anchors are: a room by its
  tag (`'101'`), a doorway by its door's (`'101A'`), a piece as `<room>/<type>@<n>` (`'201/dresser@1'`), or an item the
  person placed and named by its name. A cue such as `when: { use: { anchor: '201/dresser@1' } }` is placed beside the
  dresser with no coordinates written. Ids are scoped to their room, so furnishing a room again renumbers only that
  room's pieces.
- A cue on a building's anchor reaches in feet (about five, more for a long piece) and holds to its own floor, so an
  upstairs dresser is not reached from the room below. With no `r`, a cue on a room watches the room itself.
- `mint_building` and `update_sketch` answer with a building's anchors when it is a level or carries a play block, and
  a cue naming one it has not is refused where it is written, listing the anchors it has.
- A building without a play block is built exactly as before; a stage's cues lower exactly as before.
- A game that is a walk through a place (a quiet walk through a home, its things opened as they are found) is routed
  to its door: `forward_context`'s house row names it, and `design_game`'s rail step, when no rail fits the ask's
  words, says to make it at a door of its own (the building as a level, a play block on its pieces, `create_game`)
  rather than naming the nearest action rail. The rails card lists it under "not on a rail".
- A designed game's first call may carry its intake and its rail in the `world` it writes, with no patch after it: the
  producer and rails cards now say so, and show `rail.departs` with an example. `departs` written as a list is refused
  saying it is keyed by tuning, with an example; an intake item's `answers` may name one goalpost alone.
- A main quest beat planned (`built: false`) on a level the world now holds is said by a new law, `planned-ready`,
  until its `built: false` is dropped: the beat is never made on its own.

### Galaxy Boy & Astro Girl: the game, its character select and its first level

- The Galaxy Boy rail's co-star pick is a CHARACTER SELECT: "Choose your hero" (who goes into the level), asked as the
  game starts and before each level after, Galaxy Boy (the arm cannon) or Astro Girl (the saber)
  (`platformer-game.js` `setup.picks`).
- Fixed: a saber drawn only to cut stayed out at rest on a STORED hero (a game's adopted hero or co-star, a figure by
  `heroRef`): its held corners are marked from the stored recipe's bare twin as an inline hero's are (`world-scene.js`
  `heldM`), so Astro Girl's saber shows only through a cut in the game too.
- The CHARACTER SELECT shows the heroes: Galaxy Boy's picture on the left, Astro Girl's on the right (a pick option's
  `art`, game/turn.js: a sketch's ref drawn as its portrait, or an image's address; `art: 'hero'` and `'costar'` name the
  world's own, the runner giving them the refs they stand as, setup.js `setupArt`). Options that each have a picture are
  laid side by side as faces (mana-ui's pick screen; its `portrait` takes a `src`); export_game bakes each sketch's still
  to `assets/portraits/<ref>.png` (`pickArt`), the served game shows the server's still.
- Then THE POWER: "Choose your power", Regular or Full Power (where either hero has a full power form). Full Power stands
  the picked hero in its full power form (`hero-full`, `costar-full`, side-map/level.js): its look the full form's
  (`herobotSpec(id, { full: true })`, her red galaxy), its play every power the game would hand out (Galaxy Gear's parts
  it wears; a saber's every Star Saber ability). The page takes the FORM of the pilot another pick names
  (`<pilot>-<pick>` where the level stands one).
- The first level is called DEMO LEVEL on its screens (the rail's side map's name).
- NO STOMP on the side map: its foes are never stomped. Landing on one hurts as running into one does, and every one of
  them hurts to touch (a turret too); the hit KNOCKS the hero back along the lane and lifts it (`SIDE_KNOCK`; a pilot's
  own `stomp.knock` and `stomp.hop`, worlds/controllable/foe.js, else the default's). The metroidvania boxes keep theirs.
- Its foes carry no target rim: the cel bodies' own light alone.
- The DASH'S DUST on the ground, never over the body: its puffs at the floor a little behind the body from the eye, so the
  body is drawn over them, hanging low (rising little, swelling less).
- The Galaxy Boy rail's side-scroller level is scored DRIVE, the club's acid techno (127 BPM or so), where its place alone
  asked for lo-fi (`music.cues['level:<id>']`); its fights still rave and its boss peak.
- The LEVEL'S SOUND starts on a host that delegates no autoplay (a claude.ai artifact's frame, a phone's browser): the
  level unlocks it on a press anywhere on its page (a touch pad's over the world too, scene/channels/audio.js), and the play
  shell, whose page the player's keys and taps land on, calls the level's `__mojAudioUnlock` inside its own gesture, sound on.
- Fixed: a level played in the play shell had no keys until it was clicked (a hero picked on the keys walked nowhere, and
  the level heard no key press to start its sound by). The shell gives the level's frame the focus as it is shown and as
  its pause closes, takes it back for the pause's menu, and keeps it for its own screens (`play-shell.js` focusLevel).
- THE GAME'S SOUND IN ONE CONTEXT, the play shell's: started and resumed inside the player's own presses, which land on the
  shell's page, where a host's frame (a claude.ai artifact's) lets sound start only in one. The screens' score and the
  stingers play in it as buffers, not audio elements; a level of the shell's own page plays through it too, its engines out
  through its own channel (`__mojAudio.bus()`), cut as the level ends (scene/channels/audio.js `__beatsShared`); a page
  alone keeps a context of its own.
  The context is kept awake: a host may start it suspended, or suspend it, outside any press; sound on, the shell wakes
  it on the second (a resume outside a press sticks once the page has been pressed) and as the page is shown again.
- A LEVEL OF ANOTHER ORIGIN (a host whose page is sandboxed apart from its frames, a shared claude.ai artifact's) has its
  sound and its keys too: the player's first press during the level gives the level the keys inside that gesture (a host
  refuses a focus given outside one), so its own presses start its own sound. Locally under a sandbox with no same origin:
  the level's score running after the first key, the hero moving.

### Galaxy Gear: Galaxy Boy's armor parts, dark with stars inside

- The look of Galaxy Boy's earned armor, the Galaxy material: a gear piece is drawn near-black with a field of stars
  inside it (in three depths, twinkling and slowly drifting, a faint violet nebula through it) and a light rim along its
  silhouette. The cel step still reads on it and a charging buster still lights it.
- The gear has its own design, not the suit's recoloured: where the suit is round toy volumes, the gear is heavier and
  angular. The boots flare to the ankle as boxy bells, taller up the shin under a thick rim, on longer deeper soles, a
  faceted fin swept back on each boot's outer side; the buster's cannon is fatter and boxier, a raised ring round it
  short of a wider muzzle, a vane along the forearm; the chest is a broader, boxier barrel under a heavier rim, faceted
  plates arched over both shoulders; the head's helm takes the Galaxy material whole (its shell, its ear domes, its
  gem's setting; its window's rims, its V and its gem as they were) under a CREST, a blade along its middle line from
  the brow over the crown, swept back, its top edge trimmed in the suit's light rim.
- The toy suit takes a `gear` word: a list of `boots`, `buster`, `chest`, each laying its own pieces in the Galaxy group
  (their trim kept). A part the gear marks is drawn as gear even where the light splits its bakes its own way. `herobotSpec(id, { gear })` wears them (`GALAXY_GEAR`: the suit's three and the `head`), the Galaxy colour in its
  palette only then. The hero robot's helm takes a `crest` (`h`, `w`, `from`, `to`, `peak`, `sweep`, `group`, `edge`). A hero without gear,
  and every page without it, is as it was.
- The stars are held in the view by default (a window onto space the piece moves over); the piece-anchored field (the
  stars riding on the armor) is one setting away while the look is chosen.
- The parts as play (`gameworld/galaxy-gear.js` `galaxyGearRule`): without the boots Galaxy Boy has no air dash and the
  boots give it back; the buster makes the tap a double shot (two rounds a press), hits harder at the second charge
  (80 for the card's 50) and adds a third, the GALAXY SHOT (held 2.5 s): a dark starfield orb in a violet halo, bigger
  and harder than the full charge, that PIERCES every foe in its line (a round's `pierce`: each body it meets struck
  once, the round flying on at its height till a wall or its life ends it); the chest halves the damage he takes (`rule.armor`, read where every blow's damage is counted, at a foe's
  touch and in a side map's energy) and carries Galaxy Crush; the head marks the ceiling break (its gate is still to
  come). XenoJager and Vampire Sonata, also on the Galaxy Boy feel, are unchanged: only a game that hands out the gear
  reads it.
- GALAXY CRUSH (`worlds/controllable/crush.js`, `crush-view.js`): the hits he takes fill it, eight to full, a block a hit
  in the side map's HUD beside his energy; full, B (L3 on a pad) sets it off. He floats where he stands, invincible,
  while a black hole opens behind him (a black horizon, a hot photon ring, a violet accretion disk swirling round it,
  the screen's stars spiralling in, the light round it drawn away); at its beat it bursts in a flash and a violet
  shockwave, a nuke striking every foe on the screen for 120, then falls in on itself and he drops back into play.
  The bus hears `crush:ready`, `crush:on`, `crush:burst` (what it struck) and `crush:off`. Only a page whose hero carries
  it emits any of it.
- In full gear (all four parts) Galaxy Boy is no longer green under it: his suit turns a plum violet in the gear's own
  key (`GALAXY_SUIT`: the armour the gear leaves a deep plum, the bodysuit a dusty lilac, the rims a pale lavender as
  the gear's light is), his red gem kept. A part short, his green.

### The wall slide: Galaxy Boy and Astro Girl on the wall

- Sliding down a wall, the run-and-gun heroes (Galaxy Boy, Zero Boy, Astro Girl) play a wall slide of their own: the
  back to the wall, the knee away from the gun arm drawn up and bent hard with its sole tucked back against the wall,
  the gun side's leg hanging, the off hand flat to the wall at the hip, the gun arm free to fire out. Before, the slide
  played the jump's fall.
- They are drawn against the wall while they slide, with no gap: the body is held off a wall by its shoulders'
  half-width but slides with its back to it, so the page draws it nearer by the difference, measured off the slide's
  pose on each hero's own figure. The physics, the kick and the slide's speed are unchanged; a buster fires from where
  the slide holds the arm.
- A feel card names it as `jumps.wall` (a `hero-jump.js` clip, `wallSlide`), lowered as `takes.wall`. A game made on the
  Galaxy Boy template bakes the new clip onto its hero, so its recipe's figure changes; any other card is as it was.
- The wall's DUST, for a hero whose dash raises dust and who clings to walls (Galaxy Boy, Astro Girl): sliding down a
  wall, a puff a beat where the feet and the hand meet it, left behind as the body slides (a trail up the wall), the grit
  falling; the WALL KICK a LIGHT IMPACT where the feet left it: a small white flash, a few sparks flicked out off the wall
  and a little dust, drawn over the wall's near edge (a side view sees the wall edge on). The kick is
  read off its new kick vector, not its lock (a few frames, gone between two draws). A page with no such hero keeps every byte.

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

### RC follow-ups: a beat's level under the world's camera, a goal that is the start, item kinds said

- A main quest beat with no `as` (laid its own level from its words) is laid under the world's camera: in a
  side-camera world its level has no climb and no inside, so the run no longer refuses a stage (`<beat>/lookout`)
  the author never wrote.
- A building level's goal named as the room the walker starts in (by tag, role, glyph or name), or so near the way
  in that its zone holds the start, is refused at the mint, the edit and the read, naming the rooms that would work.
  A level that ends as it begins was accepted before. The default goal (`'top'`) is unchanged.
- The menus card says the item kinds (`thing`, `consumable`, `key`, `equipment`, `currency`), that `thing` is the
  default, and that a thing found only to open its menu needs no item; the cues card's things found says the same.

### The Star Saber: Astro Girl's boss abilities

- Felling a boss gives Astro Girl an ability of her Star Saber (S-Saber), each boss its own (`BOSSES[id].saber`: the
  Crucible gives Stardust Crusade), a boss with none the next of the saber's order (`gameworld/star-saber.js`
  `starSaberRule`, `bossSaber`; the game handing them out comes with Galaxy Gear's capsules):
  - CRESCENT CUTTER: the double jump (she has none before it), a spinning cut: she balls up (the knees to her chest, her
    free arm round her shins, the saber arm straight out as the spoke) and turns end over end inside a wheel of light,
    a pizza cutter's
  - MOONSAULT: a jump after an air dash (her air jumps spent or none), a dash after the double jump, once each an airtime
  - STARDUST CRUSADE: the saber purple; a cut turns back a foe's round it meets (not a blast or a beam), hers now
  - LIGHTNING STEP: the air dash with down held, a DASH ACROSS THE SCREEN in ONE STRAIGHT LINE: a short wind-up held in
    the air, coiled and leaning into it, then at 30 m/s along the diagonal of the rectangle from where she is to the
    ground 5 m ahead (its angle her height over that span, held between 8° and 45°), her body pitched along it head
    first, the saber a LUNGING BACKHAND (wound up with its elbow leading and the forearm folded back, the blade behind
    her; then the forearm whipping out round the elbow, the blade sweeping to ahead and leading the rest of the dash), cutting through every foe it passes once each; it moves in short slices, each held to the walls, so
    the ground, a wall (however thin) or the line's end stops it; then a short recovery righting her to the stand
  - MOONDRAGON: down-forward + special (pad east, K) on the ground, a rising anti-air cut in an uppercut's pose (the
    saber arm sweeping from the hip to straight overhead, the lead knee driven up, the other leg trailing), invincible as
    it rises
  - ASTRO MASTERY: the attack held charges the saber (her body lit in its colour, the saber drawn); let go, a heavier,
    wider cut
- The moveset takes the beats these need (combos.js `L+` held light, now played; `dS` down-forward + special; `J` the
  jump in the air; `D` named for an air dash with down, the dash itself the runtime's), handed in by `worlds/controllable/saber-arts.js` (`input.beat`), an
  opt-in runtime only a page whose hero carries a Star Saber emits. The special also answers K.
- A saber's trail is drawn through a curve between the blades it keeps, round where it was faceted; a cut all round (a
  spin) keeps its trail a whole turn.
- The three poses are hero clips of their own (`hero-jump.js` `saberUppercut`, `saberTuck`, and the dive's `saberDive`), named for whatever gives her
  the abilities as the figure's takes (`STAR_SABER_TAKES`), played through their moves in place of the swing.
- ASTRO GIRL'S FULL POWER (`herobotSpec('astro-girl', { full: true })`, `FULL_POWER` in `gameworld/herobots.js`):
  the helm, boots and chest of Galaxy Gear in a RED galaxy (`GALAXY_TINTS.rose`: a deep crimson night, a red nebula, a
  rose rim; still stars), her stockings rose. A figure's `galaxy` tint reaches the page as its galaxy shader's colours
  (the default night's untouched); the gear chest over a heroine's bodice is a bodice of its own (`armor/toy.js`
  `GEAR.bodice`), fuller, so the bodice under it stays under it.
- ASTRO MASTERY's full cut is a short-range CHARGE SHOT: its contact throws a crescent WAVE of the blade's light ahead
  (`STAR_SABER_PLAY.charge.wave`: 18 m/s, 6 m, 2.5 × her blow), through every foe it meets once, a wall ending it; drawn
  as a standing crescent with a fainter echo behind, swelling and fading over its flight, a small flash of its light where
  it cuts (a page whose hero has no Star Saber keeps every byte).
- Her full power's whole suit goes red: the arms and the bodice crimson, the armour a deep wine, the rims a rose white
  (no lavender or indigo left), the stockings rose.

### Credits: who made the game, read from the recipe

- A game's credits can now be derived from its recipe, at two depths. Quick (the default) says `A game by <alias>` and
  `Made with mojulo studio <version>`. Detailed lists the creator's lines (the material they brought, the departments
  they supervised), puts the studio's work in one line, and then the cast. The roll never detects AI. It reads two
  records the studio already keeps: material the creator brought and placed (the intake), and their verdicts on its
  pages (the review). A chapter nobody reviewed is credited to the studio.
- The creator's alias (a name, an alias or a tag) is a saved default that is written into each game's recipe when it
  is first stored. The studio version that built the game is stamped by each run. The same recipe gives the same
  credits on any machine.
- Material can be added to the intake after a game has started, with the name of whoever made it, so a friend's
  concept art is credited to the friend. Scripts, music, sound and voice are new kinds of material.
- A game with no `credits` in its recipe shows the same roll as before.

### A metro's landmarks, and Monas

- **`landmarks`** (`geocity/metro.js`, opt-in on any card): the landmark library's own, each standing on a core square
  in place of its kiosk and planting, built by the library at its real size.
  - Each takes the square nearest the seat that seats it largest.
  - One no square holds at its real size gets a site of its own in the core neighbourhood nearest the seat that does,
    its streets laid round it as round a park (`blocks.js`).
  - The readout's `landmarks` gives each one's block and its scale. The skyline draws them with the tall buildings.
- **Monas** (`landmark: 'monas'`, `landmarks/monas.js`): Jakarta's national monument, 132 m. Its white obelisk stands
  on the cawan, a square cup flaring out above its terrace, and carries the deck's smaller cup under the gold flame of
  independence. One builder for every city, its metro bytes the same everywhere.
- The Asian cards name theirs: Jakarta stands Monas, Kuala Lumpur the Petronas Towers on a site of their own, Manila the
  Rizal Monument. A card without `landmarks` is laid as before.

### Asian metros: a geocity card for each of the machi's locales

- **A metro card per locale** (`geocity/metro.js`, its id the machi region's: `japan`, `taiwan`, `korea`, `china`,
  `thailand`, `vietnam`, `malaysia`, `philippines`). Each sets an Asian city's grain over the same procedure:
  - arterials closer together, so a neighbourhood is a few hundred metres across rather than a kilometre;
  - its locale's heights by ring, little lawn, few parks;
  - its own faiths, each in the library variant it is built in (`civic.variants`, new): pagodas, a stupa, the
    nusantara mosque, the basilica;
  - its own city flavour.
- **Machi neighbourhoods.** A card's `machi` (`{ region, share, pieces? }`, new) gives a share of its frame's and
  outskirts' neighbourhoods to the region's machi, each on its own dice (`geocity/towns.js` `machiTowns`):
  - never a park, never one its industry would take, never one the recipe composes itself; `machi: false` lays none;
  - each machi is fitted to fill its neighbourhood, every piece a lane's by its ring's weights, a shrine or a temple at
    its middle, the strip it leaves paved;
  - drawn in full where an evocation centres on it, otherwise as massing (its buildings as concrete boxes, its
    apartment blocks taller).
- **The urban machi** (`urban: true`, new). A machi laid as a city's neighbourhood rather than a town in its fields:
  - no band of paddies round it, and its edge lanes open outward to meet the city's streets;
  - what its rows leave is a back lot (a coin car park, a kitchen garden, scrub), never paddy;
  - it may run to more pieces a side than a town.
- **The apartment estate** (`estate`, a frame and outskirts segment, new; `geocity/estate.js`): rows of slabs or point
  towers facing south, each row its sunlight apart from the next, parking along their north faces, a play court
  between. It stands for the danji, the xiaoqu, the danchi and the condominium blocks. A card's `estate` sets its
  forms, its storeys' rail and its sun.
- **City flavours for the locales** (`city/city-flavors.js`): Seoul, Taipei, Shanghai, Bangkok, Hanoi, Manila and
  Kuala Lumpur, each with its skins, signs, balconies, rooftop tanks and green, and their perimeter blocks in pale tile
  rather than brick. Bangkok and Kuala Lumpur drive on the left. Their cities' and countries' names now read as them
  (`Manila` as Manila, no longer the South-East Asian flavour).
- **Fixes on the way:**
  - a geotown composed into a metro whose outskirts pattern lacks the ring's streetscape takes the pattern's own,
    rather than refusing;
  - the `parks` and `soft` laws leave a neighbourhood given to the geotown to its own laws.

### A tier-one Chinese metro: Shenzhen's urban villages, rimmed estates, supertalls and skybridges

- **`metro: 'shenzhen'`** (`geocity/metro.js`), drawn from the city's own principles:
  - its supertall core by its bay, towers tapering to spires, twin towers bridged at height;
  - xiaoqu of thirty- to fifty-storey point towers in rows over a rim of shops;
  - the villages the city swallowed, kept as urban villages;
  - six-lane boulevards planted down their middles, its hills kept green.
- **The urban village** (`village`, a frame and outskirts segment, new; `geocity/village.js`):
  - six- to ten-storey houses built plot by plot, each a hand's reach from the next (the handshake buildings), a few
    old low ones among them;
  - lanes across them every few plots, shops at the foot of the houses on its edge;
  - a square at its middle and its ancestral hall on the square's north side.
  - A card's `village` sets its plot, gap, lanes and storeys.
- **The estate's rim** (`estate.rim`, opt-in): a strip of shops along the sides an estate fronts its arterials and
  collectors on, its rows set back behind it. An estate without one is laid as before.
- **Frontage** (`frontage`, opt-in): what a ring's blocks on an arterial are given to, by weights, in place of the
  frame's perimeter midrise and the outskirts' edge and main street.
- **Supertalls** (`supertall`, opt-in): a tower past its storeys tapers in tiers and wears a spire as massing, and
  stands as the setback shape with its spire near.
- **Skybridges** (`skybridge`, opt-in): a share of the two-tower blocks stand their towers side by side, drawn together
  to their gap, and bridge them at a few heights.
- **A `shenzhen` city flavour** (`city/city-flavors.js`): blue-green and silver curtain walls over pale stone, towers
  stepping back as they rise; `Shenzhen` and `Guangzhou` now read as it.
- Every setting is opt-in, so the older cards' designs are unchanged.

### India: an Indian town, a Mumbai metro, the nagara temple and the Gateway of India

- **`region: 'india'`** (geotown/machi), a developing Indian town:
  - its old street havelis (`haveli`, new) over a sandstone otla nothing stands on: plastered fronts between trim bands,
    a shop recess or a carved arched door, a chhajja over each storey, a jharokha between arched grilled windows,
    merlons, a chhatri or a black tank on the roof; its rows cut by gullies (`roji`);
  - its new streets dukaans (`dukaan`, new): rolling shutters up or down, signboards and tarpaulins, chhajjas, air
    conditioners, balconies, rebar on the unfinished share;
  - its house lanes kothis (`kothi`, new): a porch on columns behind a boundary wall with piers and an iron gate;
  - autos in green and yellow (the registry's tuk-tuk), scooters, and cows standing in its lanes (`beasts: { key: 'ox' }`,
    the historic miniatures' ox);
  - its sacred piece a mandir (`mandir`, new): a torana, a stepped kund on its plaza, a pillared mandapa, the sanctum's
    curving shikhara with smaller towers round it, the amalaka, a gold kalasha and a saffron flag.
- **`metro: 'india'`** (geocity/metro.js), a Mumbai: towers at the end of its peninsula between the sea and its harbour,
  chawls and main streets in its frame, the informal settlement (the `village` segment set smallest) among them and
  across its outskirts, Indian machi neighbourhoods; nagara temples, Persian mosques, basilicas; the Gateway of India.
- **A `mumbai` city flavour** (city/city-flavors.js): glass towers over buff Art Deco and Gothic stone, monsoon-stained
  plaster on the chawls. It drives on the left. `Mumbai`, `Bombay`, `India`, `Delhi`, `Kolkata`, `Chennai` and
  `Bengaluru` now read as it.
- **The library's `nagara` temple** (city/plan/landmarks.js `SACRED.temple`, landmarks/refacade-shrines.js): the Hindu
  temple of the north on its jagati, built only where a card or a site names it. A temple site that names no variant
  keeps the one it had (`SACRED.temple.hashed`).
- **The Gateway of India** (landmark `gateway-of-india`, landmarks/gateway-of-india.js): its yellow-basalt arch through
  its depth under a jali band and crenellations, four turrets under little domes, its lower wings with their arches, the
  low central dome; 26 m at its real size.
- **The machi's scooters are the registry's** (geotown/cars.js `carModel(card, { coarse })`): the cycle shelf's scooter
  in every region in place of the hand-built box one, drawn coarse (fewer sides and stations, a car's faces) since a
  town parks hundreds.
- The older regions, cards, landmarks and temple sites are unchanged.

### Indonesia: a Javanese town, a Jakarta metro and the angkot

- **`region: 'indonesia'`** (geotown/machi), a Javanese town:
  - its old street kampung houses (`kampung`, new): painted plaster, a teras under a lean-to of genteng, a low wall of
    potted plants along the gang, grilled windows, a terracotta roof with its ridge along the lane or its gable to it;
  - its rows cut by narrow gangs: a lot type's `roji` keeps them in its rows, as the townhouse's do;
  - its new streets ruko (`ruko`, new) behind their parking aprons: folding steel gates, a signboard across the first
    storey, grilled windows, plastic water tanks on flat roofs, a gable of genteng on some;
  - its house lanes walled houses (`rumah`, new) behind a steel fence and sliding gate, a teras, a hip roof of genteng;
  - motorbikes on every apron, warung carts, angkot parked along its lanes on the left (`angkots`);
  - its sacred piece a Javanese mosque (`tajug`, new): a square hall under three pyramidal tiers, each tier's
    clerestory rising out of the one below, a mustaka at the crown, a serambi of timber columns with its bedug, a
    brick tower, a pool on the forecourt.
- **`metro: 'indonesia'`** (geocity/metro.js), a Jakarta: towers along its golden triangle on flat ground by the Java Sea,
  kampung kota (the `village` segment set small: one- to three-storey houses, gangs a shoulder wide) between the towers
  and across the outskirts, Javanese machi neighbourhoods, nusantara mosques.
- **A `jakarta` city flavour** (city/city-flavors.js): glass and pale stone on the towers, painted plaster under
  terracotta on the kampung houses. It drives on the left. `Jakarta`, `Indonesia`, `Surabaya` and `Bandung` now read as it.
- **The angkot** (vehicle registry `angkot`; car-designer/road-city-truck.js, class `angkot`): a one-box microvan with a
  short flat face, its kerbside doorway open over a step, benches facing each other inside, a pale stripe down its
  sides, a route board over the screen. It is painted its route's colour.
- The older regions, cards and vehicles are unchanged. The jeepney's placement now shares a loop with the angkot and
  keeps its own dice.

### North Africa: a Moroccan medina and an Egyptian town, Casablanca and Cairo metros, the maghrebi and Mamluk mosques, the Hassan II Mosque and the Cairo Tower

- **`region: 'morocco'`** (geotown/machi), a Moroccan medina:
  - its old street riads (`riad`, new) built to the lane, blank but for a carved door in a horseshoe arch under a pent
    of green tile and a few small windows high behind iron, a roof terrace open over its court; its rows cut by derbs a
    shoulder wide (`roji`);
  - souk shops (`hanout`, new) at its street ends: cells on raised stone sills, shutters folded back on their goods or
    shut, reed shades on posts over the lane;
  - its new streets blocks of flats (`immeuble`, new) of four and five storeys: shops behind rolling shutters, painted
    shutters, balconies, satellite dishes, rebar on the unfinished share;
  - its house lanes walled houses (`dar`, new) behind a washed wall and an iron gate under green tile, bougainvillea
    over the wall;
  - donkeys standing in its lanes, scooters, and petit taxis (`taxis`, the registry's supermini in its town's livery)
    at the gutters of its streets, never in its lanes; date palms and dry fields round it;
  - its sacred piece a mosque of the Maghreb (`jamaa`, new): a walled sahn behind its arched gate, arcades down its
    sides and a fountain at its middle, the prayer hall's naves under parallel green-tiled ridges, the square minaret
    with its carved panels, merlons, lantern and three golden balls.
- **`region: 'egypt'`** (geotown/machi), the old city of a Cairo and the informal city round it:
  - its old street houses (`bayt`, new) built to the lane: a ground storey of ablaq (courses of pale and red stone), a
    door in a pointed arch, mashrabiyas of turned timber out over the lane, a wind catcher or a satellite dish on the roof;
  - blocks of the informal city (`imara`, new) of five to nine storeys on their aprons: a grey concrete frame with red
    brick laid bare between, small dark windows, balconies, shops behind shutters, satellite dishes and dovecotes on
    their roofs, half of them unfinished, their columns standing on past their roofs with their rebar;
  - souk shops at its street ends and walled houses at its house lanes' ends (Morocco's `hanout` and `dar`);
  - red tuk-tuks on its aprons, donkeys in its lanes, and microbuses (`microbuses`, the city trucks' angkot body in
    white) at its streets' gutters, never in its lanes;
  - its sacred piece a Mamluk mosque (`mamluk`, new): an ablaq front with its cresting, its tall portal under a pointed
    hood, its founder's tomb under a carved stone dome, its minaret of tiers with a balcony between each, a sabil.
- **A region's beasts** (`beasts: { key, share }`): India's cows (the historic miniatures' ox, formerly `cows`) and
  Morocco's and Egypt's donkeys are the same loop; a town's counts report `beasts`.
- **`metro: 'morocco'`** (geocity/metro.js), a Casablanca: its white centre and few towers on the Atlantic, mid-rise
  blocks and main streets in its frame, the old medina (the `village` segment), Moroccan machi neighbourhoods; maghrebi
  mosques, a few basilicas, no temples; the Hassan II Mosque.
- **A `casablanca` city flavour** (city/city-flavors.js, city/plan/grammar.js): white and cream stone with iron
  balconies, palms on its avenues. `Casablanca`, `Casa`, `Morocco`, `Rabat`, `Marrakech`, `Fes` and `Tangier` now read
  as it.
- **The library's `maghrebi` mosque** (city/plan/landmarks.js `SACRED.mosque`, landmarks/refacade-shrines.js): its
  court behind an arched gate, galleries and a fountain, its hall's green-tiled naves, its square minaret; built only
  where a card or a site names it. A mosque site that names no variant keeps the one it had (`SACRED.mosque.hashed`).
- **The Hassan II Mosque** (landmark `hassan-ii-mosque`, landmarks/hassan-ii-mosque.js): its long hall on its plinth
  behind two tiers of marble arches, green-tiled hips over its central raised roof, its square minaret at the corner
  with green zellij panels, a bronze band, its lantern, dome and golden balls; 210 m at its real size.
- **`metro: 'egypt'`** (geocity/metro.js), a Cairo: the Nile its west, towers along its corniche and the khedival
  downtown behind them, mid-rise blocks and main streets in its frame, the old city (the `village` segment) and Egyptian
  machi neighbourhoods across half its outskirts; Mamluk mosques with some Ottoman, a few basilicas, no temples; the
  Cairo Tower. The pyramids at Giza are off its edge, so it names none of them.
- **A `cairo` city flavour** (city/city-flavors.js, city/plan/grammar.js): buff and sand stone with balconies and
  shutters, the glass of its corniche towers, bare red brick. `Cairo`, `Egypt`, `Alexandria`, `Giza` and `Luxor` now
  read as it.
- **The library's `mamluk` mosque** (city/plan/landmarks.js `SACRED.mosque`, landmarks/refacade-shrines.js): its ablaq
  front, portal and paired pointed windows, its tomb's carved dome at a front corner, its minaret of tiers at the other;
  built only where a card or a site names it.
- **The Cairo Tower** (landmark `cairo-tower`, landmarks/cairo-tower.js): its shaft wrapped in its concrete lattice on
  its granite base and pavilion, the lotus crown turned out round its deck and restaurant, its mast; 187 m at its real
  size.
- The older regions, cards, landmarks and mosque sites are unchanged.

### Machi: contemporary East and South-East Asian towns for the geotown (Japan, Taiwan, Korea, China, Thailand, Vietnam, Malaysia, the Philippines), composed of connectable pieces

- A geotown that names `plan: 'machi'` is laid from Asian principles in place of the block patterns' North American plot
  (front yard, house, side yards, back yard; kerbs, verges and lawns). Without the key a geotown is as it was.
- **Composed of pieces.** A machi is built from a `layout` of pieces, a letter a cell, the way a geotown neighbourhood
  is built from its segments:
  - `T`: a post town's townhouses
  - `M`: a contemporary street
  - `H`: free-standing houses
  - `S`: a shrine
  - `R`: a road through the paddies
  - `F`: paddies

  The other settings are `cell` (64 to 160 m) and `region` (today `japan`).
- **Joins.** Every two neighbouring lane pieces join, and a piece's lane takes its joins' shape: a straight, a bend, a
  tee or a crossing. A shrine joins one neighbour.
  - Lanes are one width and centred in their cells, so they always meet at a shared edge.
  - Rows of lots line every lane side and turn corners cleanly. What they leave is terraced paddy.
- **Ports.** A lane that leaves the layout runs to the frame's edge as a port (`geotown.ports`), as a geotown's
  perimeter streets do.
- **Geocity.** A geocity lays a machi in a neighbourhood: `geotowns: { D3: { plan: 'machi', layout? } }`.
  - With no layout given, one is fitted to the neighbourhood.
  - Its lanes lie on the metro's streets' ground.
  - The metro's `geotowns` law reads it. A machi on a single block is refused.
- **Townhouses (machiya):**
  - built to a shared lane with no kerb or walk, only a stone gutter at each edge;
  - dark timber under grey tile, with lattice fronts and a pent roof between the storeys;
  - plaster only on a share of the upper fronts (the region's `plaster`), on the firewall wings and on the
    whitewashed storehouses;
  - some are shops with a noren and sign, and some hang lanterns;
  - behind each house: a pocket court, a back wing, a garden, sometimes a storehouse, then a back wall onto the paddies.
- **Contemporary.** `modern` (0 to 1, Japan's 0.25) rebuilds that share of a townhouse piece's lots, each by its own
  dice; `modern: 0` is a preserved district.
  - **Rebuilt lots:** shop buildings of two to four storeys (glazed shopfronts behind roller shutters, sign bands,
    blade signs, tiled storeys with aluminium windows, balconies and air conditioners), or coin car parks (stall lines,
    pay machine, `P` sign).
  - **The `M` street:** asphalt with white edge lines and concrete gutters, built of shop buildings, apartment blocks
    with open galleries and outside stairs, mansion blocks, coin car parks, and a convenience store with its car park
    where the street ends (its colours its own, no brand). Vending machines stand about.
  - **Elsewhere:** curve mirrors stand on contemporary junctions, and the house lanes are asphalt.
- **Regions.** A layout's letters are roles and the region is the vocabulary: `REGIONS[region].pieces` names what
  fills each piece, and `SACRED` holds its sacred places. Japan's output is unchanged by the move.
- **Taiwan** (`region: 'taiwan'`):
  - **Old street:** arcade shophouses (`qilou`) of red brick or washed stucco with ornamented parapets, the covered
    walk running under their fronts, the lane paved in brick.
  - **Rebuilt and modern lots:** narrow tiled houses (`toutiancuo`) of three to five storeys over their arcades, with
    iron grilles, signboards, rooftop sheet-metal rooms and water tanks.
  - **House lanes:** villas (`bieshu`) behind their gates.
  - **Street life:** scooters crowd the arcades.
  - **Sacred piece:** a folk temple on its plaza, its hall under a new curved roof builder (`curvedRoof`, swallowtails),
    with an incense burner, stone lions, red lanterns and banyans.
- **Korea** (`region: 'korea'`):
  - **Old alleys:** urban hanok round their courtyards, their wings the alley's wall, with curved roofs of dark tile and
    a timber gate.
  - **Rebuilt and new lots:** brick villa blocks over their open parking, with green-painted roofs and a red cross on a
    few, and shop buildings signed on every storey.
  - **House lanes:** walled brick houses.
  - **Sacred piece:** a Buddhist temple: one-pillar gate, stone pagoda, dancheong-painted hall.
  - **Land:** hillier by default.
- **China** (`region: 'china'`):
  - **Hutong lanes:** courtyard houses with blank grey-brick walls, red gates between stone drums, and the main hall on
    the court's north side.
  - **Rebuilt and new lots:** self-built houses of white tile and blue glass with e-bikes on their aprons.
  - **House lanes:** walled rural houses behind grand roofed gates.
  - **Sacred piece:** a temple with a red gate hall, an incense burner and a glazed hall with ridge beasts.
  - **Field edges:** poplar windbreaks.
- **Thailand and Vietnam** (`region: 'thailand'`, `'vietnam'`), developing towns:
  - **Streets:** patched asphalt and open drains, no painted lines, no curve mirrors, wires in tangled bundles.
  - **Aprons:** stalls with carts, parasols and plastic stools, and motorbikes on every one.
  - **Unfinished and vacant:** vacant lots gone to scrub, and a share of the concrete houses unfinished, with rebar out
    of their roofs.
  - **Thailand:** teak row shophouses, concrete shophouses behind folding steel gates and tarp awnings, tuk-tuks,
    houses on stilts, and a wat with tiered red and green roofs, gold finials and a golden chedi.
  - **Vietnam:** ochre old tube houses with silk lanterns, narrow tube houses of four to six storeys with balconies and
    blank side walls, garden houses, and a pagoda with its three-door gate and tiered tower.
- **Malaysia** (`region: 'malaysia'`): pastel Straits shophouses over their five-foot ways (louvred shutters, white
  pilasters, clay tile), concrete shoplots under great signboards, terrace link houses behind their car porches, deep
  monsoon drains, and a mosque with its portico of pointed arches, green dome and minaret.
- **The Philippines** (`region: 'philippines'`), a developing town: stone-and-timber houses with capiz windows
  overhanging the lane, bright hollow-block row houses (grilles, sari-sari stores, tarpaulins, corrugated roofs in red,
  green or blue), bungalows behind their gates, tricycles and jeepneys, and a Spanish-colonial church with its bell
  tower and monument on the town plaza.
- **Materials.** Dressed tiles are laid over each face's own paint: weathered board-formed concrete, weathered render,
  small square tiles, lap siding, corrugated sheet, concrete block, coursed stone, rubble retaining faces, boards on
  gates, gravel in gardens.
- **Light.**
  - **Painted render:** buildings cast sun shadows onto the lanes, the lots and each other, tested a corner at a time on
    ground laid in cells for them. Undersides (soffits, arcades, the shade under villas) keep less light, and floating
    boxes get their undersides.
  - **Form render:** the town bakes its own sun, shadows and glass, as the geotown does.
- **Rebuilt lots:** a lot wider than its rebuilt type's rail splits into as few of it as the rail holds. Japan's,
  Taiwan's and Korea's choices are unchanged.
- **Modern rows:** a remainder no lot can hold within its rail now goes to a type whose rail holds it.
- **Free-standing houses (ie):** a hip-and-gable roof, the garden to the south whichever way the lane runs, and a kei car
  inside the block wall's gate.
- **Around them:**
  - narrow roji back to the fields;
  - shrines with a torii, approach, lanterns, a copper-roofed hall and a grove;
  - bamboo groves;
  - concrete poles whose wires run on across the pieces.
- **Laws.** Its laws are its principles: `open-within`, `sun-side`, `lane-shared`, `no-lawn`, `built-up`, `clear`,
  `field-edge`, `joined` and `sacred-in-reach`, with `closes`, `frontage`, `grade` and `faces`. See `docs/machi.md`.
- **Geocity readout.** For a machi neighbourhood, the readout adds its plan, layout and port count, and the
  `geotowns` law names it. A neighbourhood laid by the geotown reads as before.

### Local vehicles of South-East Asia in the registry: the jeepney, the tricycle taxi, a redesigned tuk-tuk

- **Jeepney** (`jeepney`, a `transit` row): the Philippines' route jeep, a city truck kind on the hull kit
  (`road-city-truck.js`).
  - Its front is a long-nosed jeep's: a bonnet between flat-topped fenders, a chrome grille of upright slots, round lamps
    in chrome rings, a chrome bumper and its over-riders, the bonnet's ornament and the fenders' antennas.
  - Behind its split screen, a long body of facing benches. Open windows run down its sides between their pillars, with
    chrome mouldings and painted stripes along its belt and skirt.
  - Its roof runs the body's length, with its rails, its route board and its marker lamps. Its doorway is in its back,
    over a step between chrome grab rails.
  - It has its own physics class (`roads/vehicles.js`), facet traits and a class key.
- **Tricycle taxi** (`tricycle-taxi`, a `hire` row; the `tricycle` key stays the pedal cargo trike): a cycle shelf
  archetype (`tricycleTaxi`), an underbone motorcycle with a roofed sidecar cab on its right.
  - The cab is a new sidecar family (`cab`, row `sidecar-cab-tricycle`), a shell on its rails and struts:
    - its sides are closed to the belt with no door, the outer one arched over its wheel (a chrome lip on the arch);
    - the wheel stands beside the bench, level with the machine's rear axle, in a well under the bench;
    - its nose is a rounded shell falling to a chrome bumper and a pair of lamps;
    - its windscreen is raked between its pillars, with closed quarters and their windows behind;
    - its open back is the way in, over a step, past a grab rail;
    - its rounded roof, with a visor at the front, reaches across the machine over its rider and is braced to the
      machine's tail;
    - a route board sits under the roof's front.
  - It has a 14-inch sidecar wheel, a palette (`trikeRed`) and its own physics class (a `sidecar` layout). Every
    cycle law holds, its stability among them.
- **The tuk-tuk redesigned:**
  - Its cab card takes a tub: a floor pan over its frame, and sides closed to the passengers' elbows. The sides arch
    over each rear wheel, with a chrome lip and a well inside, and step down ahead of the bench to the driver's sill,
    with a chrome edge along their tops.
  - Its roof flares into a visor over the screen, with a yellow valance under its edge, chrome grab bars at the doorways
    and a rail along the bench's back.
  - `cabCanopy` reads each of these from an optional card key (`tub`, `valance`, `rails`). The cab's emission pin is
    re-pinned and the sidecar cab's added (`cycle-shelf.char.test.js`).
- **Their drivers fit.** The tricycle's roof is raised to clear its driver's head, and so is the tuk-tuk's (the shelf's
  realistic rider, astride on its own seat, grips and pegs; the e-bike's rider sits its saddle as before). A deep test
  holds a roofed machine's driver under its roof, one machine for each roof builder (a cab's canopy, a sidecar's cab),
  picked in code (`cycle-rider.deep.test.js`).
- **The machi towns park them.** Thailand's tuk-tuks, and the Philippines' tricycles and jeepneys, are now the
  registry's builds in place of hand-built box templates:
  - each is one model a town, tinted a vehicle, through geotown's `carModel` (`cycle:<archetype>`, new: the paint is
    the faces that change with the palette's paint);
  - a jeepney's collider takes its true length;
  - an apron's scooters part round a parked tuk-tuk or tricycle.
- `scripts/render-cycles.mjs` frames a machine on its longest reach (a cab's width or a roof's height), not only its
  length.

### The realistic bases: a man's and a woman's head pinned to the looks the operator chose

- A realistic man with no face of his own now wears the male base, the default head as the operator approved it on
  the field renders: jaw 110 mm across at the corners, the nose's base 37.6 mm, face height 118.7 mm, jaw index 80.2,
  nasal index 67. Before, he wore a tune solved before the even face, so the jaw came out 1.4 mm narrower and the
  nose's base 1.7 mm wider than his proportions name. Realistic laws 22.
- Rolled faces are still offsets over that base. Each face's fit is now solved over the relations the head is actually
  drawn with (the raised ear, the even face, the squint's squeeze and the eye fill laid on its own). A face minted under
  laws 22 meets its proportions, and a face without a fit of its own wears the base's tune.
- The base's calipers are pinned. A change to the head that moves them fails a test, and a deep sweep holds the base's
  tune to the solver.
- Heroes keep the laws they were stamped with, so every head minted before laws 22 is unchanged.
- The hero readout says which fit a face wears: its own, the base, or its pole's.
- A realistic woman gets a base of her own, from a reference the operator chose:
  - the mouth finer and in proportion to her face, with a thin upper lip over a fuller lower one;
  - the chin broader and softer;
  - the nose more prominent;
  - the cheeks beside the mouth flatter and the outer bump between the cheekbone and the jaw softer, while the cheek
    keeps its fullness.
  - the eyes set less deep: 3 mm further forward, with the dark pocket at each inner corner closed.
- A woman with no face wears this base. Her rolled faces are built over it, and every proportion of her starting face
  now carries through to them. Before, a proportion that no feature changed could fall back to her older starting
  face.
- A new optional proportion of the head flattens the mound beside the mouth's corner. Left out, it changes nothing.
- Every rolled face is now centred on its base, for men and women alike. The base is the average face, and each roll
  varies around it. Before, a woman's rolled cheeks came out fuller than her base's on average, and a man's lower cheek
  flatter. Each ethnicity still differs from the base in its own way.

### Artesia's demo runs on to the storm dragon

- **The ruins straight on to the storm reef.** The demo's Lagoona is the harbour village, the shore road, the drowned
  ruins and the storm reef (`ISLAND_DEMO`, `islandRegionLevel(R, { demo })`); the lagoon town and the reed flats stand on
  its horizon, and their people and errands wait with them (`islandFolk(folk, demo)`).
- **A lair reached down a cave run.** A zoned map's glyphs may say `lair: { run: { <foe>: n }, find? }`
  (`readLairRun`; refused off a zoned map). Its boss's lair is then the last of four chambers: a mouth she comes in at, a
  hall where the band stands, a niche off it holding the find, and the lair. The boss guards the lair (the mind's
  `guard` motive) and takes no move until she comes into its room. Its name and health go on the HUD only once she first
  comes into its room (`rule.boss.meet`). The chase faces the boss only while she stands in its room (the camera's
  `faceIn`, emitted only when asked). The page is won by the boss down, not the band. Ceres's storm reef has a run of
  three goblins and a healing draught (`ISLAND_LAIR`).
- **A cave's walls are felt.** The run's chambers and tunnels are walled with box colliders (`lairRunWalls`): a ring
  round each chamber, broken where its tunnels come in, and a wall down each side of each tunnel's lane. A cave's faces
  are only a skin the walker finds its floor on, so she used to climb a tunnel's curve and fall out of the world.
- **A dragon fight that can be lost.** The hero in a lair is hittable and the lair's game carries the field's
  fail-on-death. Each blow the boss lands counts as a hit (`counts`). Before this, a lair's hero could not be hurt.
- **A flat floor stays flat on the page.** The page's z-fight stagger (`decollideFaces`) reads overlap off bounding
  boxes, so a floor tiled in rings, or tiles turned at a slant, chained a step a tile. A lair's flat floor rose 3 m into a
  bowl no foot could climb into. A stack now climbs at most `STAGGER_MAX` steps: real stacks are a few deep, and only
  pages that had the runaway change.
- **A start screen before anything loads.** Ceres opens on "Press any key", then its title: Artesia posed large on the
  hero-pose card, the game's name set huge behind her, its tagline and its menu (Continue, New Game, Levels, Options,
  Credits). New Game plays the opening (`CERES_FRONT`, the light shell's `front`). The creator's own front wins.
- **An ending after the dragon.** Clearing the storm drake's lair plays Ceres's ending, two slides in the story's
  `ending` slot (`CERES_ENDING`): the drake climbing free into the storm, then the road on to the citadel and the end
  of the demo. Then the end card, "The storm drake is free" (`CERES_FRONT.end`), and the credits.
- **The dragon is felt.** A counting boss's blow takes twice a foe's touch (`bossBlowCost`, `bossBlow`), matched on the
  boss that dealt it. A boss met down a cave run says so on the bus the first time she comes in (`boss:met:<id>`, from
  `castFacts`), and its name is a banner then (`bossEntrance`). Bosses not met say nothing new.
- **Her hearts and her draught in the lair.** The lair now carries her inventory and her HUD as the field's levels do
  (inventory.js, hud-grammar.js): her hearts, the quick item on its key and the bag. The draught in the niche can be
  drunk mid-fight. Before this, the lair drew a plain health bar and had no quick key.
- **The boss's bar on the hearts HUD.** The action-adventure's HUD (hud-grammar.js) takes `boss: true`: the level's
  boss, its name and its health with a mark between its phases, across the foot once it is on the field's HUD. Clear of
  the compass and the objective at the top, where the old HUD's boss bar overlapped them on a narrow window. The lair
  asks for it; no other level's page changes.
- **A hearts-HUD level fills its window.** A World page sized its frame to its studio size (1120 × 780, narrowed to the
  window's width) unless it was a mission or a mech frame, so in a short window, the game shell's iframe included, the
  foot of the page was cut off: the bottom of the view, the minimap, the boss's bar. A level whose HUD is the grammar
  lays it over the window as a mission does, and now fills the window as a mission does.
- **One journey, complete only at its end.** The action-adventure's hero row says its levels are one journey
  (`journey`): no level shows its own "level complete" card (`complete: false`, as a mission's). A level left by its way
  on goes straight to the next as it loads, and the game says it is complete only on its end card, after its last level
  and its ending. Ceres plays from the coast road to the storm drake with no card between.

### Artesia v2: a castle on its mountain, a painted opening, a denser slice

- A new painted landmark, the `citadel`: a castle on a mountain, drawn in two-point perspective as the desert
  stronghold is (its own station, `CITADEL_STATION`).
  - **The mountain** is a ridged height: a cliff crown under the walls, spurs and gullies down its slopes, grass in
    its hollows and woods at its foot.
  - **The castle** on its summit has an eight-sided curtain wall with merlons, a gatehouse toward the eye, a keep with
    four turrets, and a great tower whose spire is the highest thing on the card.
  - **The tower tops** vary, dealt by the seed: cone, dome, onion, a battlemented parapet, or a square shaft under a
    pyramid. The gate's pair are battlemented.
  - It carries its own mountain (`LANDMARK_FOOTED`), so a horizon stands it at its zone's full height, and it rises
    the highest of the landmarks (`FAR_RISE.citadel`).
  - Additive: no existing landmark's paint or key changes.
- **A story slide's picture painted from words.** A slide may say `plate` beside `say`
  (`matte-paint/story-plate.js`), and the picture is composed as a matte painter composes one:
  - the background from the studio's painters: the sky at an `hour` (day, dawn, dusk, night, storm) with its sun or
    moon, the weather's clouds, `ranks` of mountains with snow on the back rank, the `sea`, a `far` thing (a citadel,
    a keep…), a `wood`, the near `ground` and a `road`;
  - over it, silhouettes rimmed by the light: a `figure` (an exile, a guard, a wizard, a prince), `dragons` wheeling
    round the summit, a `crystal` prison with the prince inside, and a `glow` at the summit.
  - The recipe keeps the words. `export_game` paints each plate into `assets/story/` (1280×720) and points the shell's
    slide at it (reported as `story_plates`); the studio's `/game` page loads each from a new `/story` route that
    paints it on request.
  - A slide with its own `art` keeps it, and a game with no plate is unchanged.
- **The Fable of Artesia's opening is no longer blank.** Its six slides are painted, the citadel in every one:
  - the kingdom by day under its dragons;
  - Artesia at her post at dusk;
  - Olric's storm with the Amber burning at the spire;
  - the prince in his crystal at night;
  - the exile on the road away;
  - her return to the shore at dawn.
- **A slide's people are the game's own, drawn as the game draws them.** A plate's figure may name a character of the
  game (`who`: the hero or a cast member; `wear`: one of the hero's wardrobe skins; `view`: how it stands), and the
  crystal may name who is shut in it.
  - The game settles each name to the sketch the run makes of that character (`castPlates` in `game/flow-plates.js`).
  - When the plate is painted, the character is cut out of its own figure as the start screen cuts its subjects out
    (`subjectCutOut`, shared from `game/front-plates.js`; `matte-paint/story-plate-cast.js`). It is laid where the
    silhouette stood, lit a little by the hour, rimmed on its sun side, with a shadow at its feet. In the crystal it
    is seen through the glass.
  - An anime hero stays anime on the slides: the Fable's opening shows Artesia at her post in her guard's red, Olric
    in the storm, Casval inside the crystal, and Artesia in the exile's cloak walking away at dusk and home on the
    shore at dawn.
  - Where a character cannot be cut out (it is not made yet, or there is no browser), its silhouette stands and the
    export says why (`story_plates.says`).
  - A plate that names no one reads and paints as it did. The start screen's cut-outs and their cache are unchanged.
- **A slide's people stand in a stage built in 3D.** A plate may name a `stage`, a domain of the storybook cube
  (`matte-paint/story-cube.js`, a small geocube in the plates' look: a meadow and its worn way, a sand shore, the
  castle's great hall and its dungeon). The stage is shot with the character in it, at its idle (`matte-paint/story-stage.js`).
  - The camera is solved from the plate's words: the horizon on the plate's horizon, the feet where the figure stands,
    the figure's height its `size`.
  - Outside, the character stands where the ground between it and the camera is evenest, so the grass does not hide
    its legs; on the road it stands on the way itself. Only the near ground and the character are kept (matted over
    black and white, the character masked by a shot of it alone): the painted sky, mountains, far citadel and wood stay
    the plate's, and the stage is lit by the hour.
  - Inside, the room is the whole picture. A stage may carry its own colours over the cube's and be laid darker than
    the hour: the dungeon is cold dark stone.
  - The Fable's opening: Artesia at her post in the meadow, Olric in the castle's great hall, Casval's crystal in the
    castle dungeon, Artesia on the road toward the citadel at dusk and on the shore at dawn.
  - Where the stage cannot be built (no browser), the plate falls back to the cut-out on painted ground and says so.
    A plate that names no stage paints as it did.
- **Ceres is an island, with the citadel at its centre** (`ceresIsland` in `gameworld/artesia.js`, now the fable
  rail's world). Its megaworld is a mandala rather than a chain:
  - the coast road is the outer ring and Lagoona the shore beyond it;
  - Athlan, Letzo and Khabar are the ring of lands round the middle;
  - the Imperial City is its one-zone core, painted as the `citadel` on its mountain.
  - The citadel is painted finer than the other landmarks (`BACKDROP_RANKS` `landmark.citadel`) and rises 160 m, the
    island's highest ground (`megaworld.far`), so it stands at its true bearing on the coast road's and Lagoona's sky.
    From Athlan and Khabar, Letzo's hills hide it.
  - The bible's Regions tab draws a mandala as it draws a chain.
- **A denser world map** (`worldMapLevel`'s `dense`, its words `DENSE` in `gameworld/world-map.js`): every block
  holds more to do than its walk.
  - **The beats:** an ambush where the way comes in, a secret off the way (an item), the town's folk to meet and its
    inn to rest at, a word in the opening block, and a last fire below the climb.
    - A block that opens on a gate's fight has its ambush before that fight, so the pace keeps a breath after every
      peak.
  - **The play layer:** cover round every fight, the ways littered with things to go round or over, a banner at each
    vista, a cairn at the climb, and fire round the climax. Every piece is laid by the map's own dice.
  - Ceres's regions are dense, four blocks to a zone with no plains between, so a block is a place with things in
    it rather than a stretch of road.
  - Its folk follow the town's new letter (`islandFolk`).
  - Off by default: a map not asked to be dense is unchanged.
- **Gates.**
  - **Machine:**
    - An absent plate adds zero bytes.
    - Flow validation accepts and refuses a plate.
    - The island composes and its megaworld laws pass. Its horizon laws advise: Lagoona's sky carries reciprocity,
      depth and overlap notes, as it did before the slice.
    - The slice builds only its zones, its pages' horizons equal the whole island's, the citadel is on each, the
      storm shard drops in the lair where the game ends, and a slice that is not joined, misses where the world sets
      out or keys a gate from outside itself is refused.
    - A dense map's sketch laws (pace, dead air, interest) pass and it is deterministic.
    - A plate's cut-out is laid deterministically, and every name in the Fable's opening settles to a figure the run
      makes.
    - The stage's camera puts the feet and head on the rows asked; the storybook cube reads; a stage is laid
      deterministically, and inside it no sky shows.
    - `test:changed` passes.
  - **Eyes:** the person looks at the citadel, the six slides with their cast on their stages, the citadel on
    Lagoona's skyline and the slice exported and played.
    None of that is claimed here.
- **A megaworld can be built as a slice** (`megaworld.slice` in `gameworld/megaworld.js`): the zones it names are
  built and played, and the rest stay in the rings only for the world's layout and its horizons.
  - A zone left out is never built: no pages, no foes of its own, no way on a page to it. Its far look is read from
    its level's words, so every built page's horizon is the same as the whole world's.
  - The key a way off the slice opens is still found where it lies: a dragon's shard is still its reward.
  - The game ends at the slice's deepest zone, on its goal's page: a boss's lair, or a zoned map's page holding its
    route's end. A whole world's end now lands on that page too, where it landed on the zone's first page.
  - A skin whose unlock is a key that lies only in zones left out is not made and not on the wardrobe menu
    (`wardrobeOf` in `gameworld/hero-wardrobe.js`).
  - The readout's megaworld laws name what is built and what stands on the horizon only.
  - A slice must hold where the world sets out, be joined through its own zones, and find inside it the keys its
    gates need; the world says so when it does not.
- **The Fable is built as its slice** (`CERES_SLICE`): the coast road and Lagoona, played to the Storm Drake's lair.
  Athlan, Letzo, Khabar and the citadel stand on their horizons. The game makes only the slice's pages, and of the
  hero's skins only those the slice can unlock (the parade, the tidewalker the storm shard opens, and the exile's
  cloak). Lagoona's sidequests are placed; the other regions' wait with their regions. `ceresIsland(world, { slice: null })` builds the whole
  island.

### Artesia v3: see it, go to it, deal with it, get something

The Fable of Artesia's first turn of its core loop, on the coast road: a point of interest seen from a height, gone to,
dealt with, and a reward that shows the next. The combat stays as the practice room plays it, save the spin.

- **The spin attack is the sword held and let go**, as the action-adventure has it, no longer back + heavy.
  - **An arsenal's `charge`** (`gameworld/combos.js`): `{ at, show?, move? }`, seconds held to be ready, seconds
    before it shows, and the walk's share while it is held. It needs a combo on the beat `L+` (the light held and let
    go), and it is lowered onto each weapon whose combos have one (`moveset.charge`).
  - **The held charge's runtime** (`worlds/controllable/held-charge.js`) reads the hold the moveset does not. The press
    is the first cut as ever. Held past `show`, the hero is lit (`e.heldCharge`) and steps at the charge's share of the
    walk. Let go past `at`, it hands the moveset `L+`. Let go early, nothing more. A blow taken, a roll or a fall drops
    the hold.
  - It is emitted only into a page whose hero's moveset carries a charge (`heldCharge`, `EMISSION_OPT_IN`), so every
    other page keeps its bytes. The body's glow while charging is drawn only on those pages.
  - **Artesia's kit** (`ARTESIA_ARSENAL`): the spin on `L+`, its charge 0.75 s to be ready (the feel card's 45
    frames), lit from 0.5 s, stepped at 0.35 of the walk. Back + heavy is now the heavy's own (the thrust).
- **Her shield is a magic shield, the ward**, so no shield is strapped to her arm and animated with it.
  - **A weapon's `guard: 'ward'`** (`gameworld/combos.js` `GUARDS`): the shield's pose, lowered with the prop `ward` in
    place of the shield's wood.
  - **The page draws it** (`scene/channels/controllable`): a disc of translucent lavender light held before her chest,
    square to where she faces. It has a rim and a slow six-sided ring turning in it. It opens over a tenth of a second
    as the guard comes up, breathes while held, and flares while a blow is blocked on it. It is drawn only on a page
    whose hero's weapon has a ward (`wardOn`), so every other page keeps its bytes.
  - **Artesia's sword guards with it** (`ARTESIA_ARSENAL`). The guard's timing is the feel card's as before.
- **Her roll is a dive and a tuck, slower and further.**
  - **The dive roll** (`polygonizer/hero-jump.js` `diveRoll`): she gathers, launches laid out with her arms reaching
    ahead, meets the floor with her hands, tucks, rolls over and rises. A roll clip may lift the hips off the floor's
    solve with its own `rise` channel, which is read only by a clip that writes it.
  - **A feel card's `dodge.clip`** (`gameworld/feel/lower.js`) is lowered as `rule.rollClip`. `rollingHero` and
    `rollingLevel` (`gameworld/levels.js`) play it through the roll in place of the page's whole-body tumble, on the
    practice room's hero and a level's pilot, and only where the hero was minted with the clip. The runner mints it
    with the hero (`runner.js`).
  - **The page** blends into that roll over 0.05 s in place of the gait's 0.18 s, so the dive is not lost in the blend.
    Only pages whose hero rolls through its clip emit this (`rollClipOn`).
  - **Artesia's card**: the roll over 44 frames where it took 22, at 4.93 m/s, reaching about 2.3 m where it reached
    1.5. Its invincible frames stay the same share of it.
- **Her run, and a sprint over it on her stamina.** The held run (`run: 'held'`, `gameworld/hero-rows.js`) is the
  library's sprint clip at the card's run, 5.5 m/s every way, in a fight and out of one (no guard walk). It no longer
  runs at the sprint with nothing held (`runSprint` is gone from it). F held sprints at 7.5 m/s on her stamina, and
  F F rolls on it.
  - **Artesia's stamina** (the card's `stamina`): five seconds of sprint, a roll a quarter of it (four from full, none
    while winded), a breath of 0.6 s after a spend before it refills over three seconds; run dry, she is winded until
    it is back to 0.3. The legend says "F sprint (stamina)" again, in a level and in the practice room.
  - **The stamina bar** (`scene/channels/hud-grammar.js`): a thin bar under the hearts while the pool is spent, gone
    once it is full, in place of the ring by her shoulder. A HUD with no stamina draws none.
  - Her running jump carries what `feel/reach.js` measured for it, at her run's speed.
- **The coast road is a cove she comes ashore in.**
  - **An approach's `layout`** (`gameworld/world-map.js` `approachLevel`): its block written, `{ rows, height, crest?,
    say?, ledge? }`. The ways and water are a glyph a tile, the heights a digit a tile (cliffs where no way crosses). The
    crest is a vista beat that the arrival sets out facing. The ledge is a low rock across the way, the jump's lesson.
    `teach` names the arrival's lessons. Absent, the road straight across as before, its bytes unchanged.
  - **Artesia's cove** (`artesia.js` `COAST_COVE`): a beach in a bay, closed by cliffs, a cut up its north side a step
    a tile to the crest 9 m over the beach, down to the road and the ambush, then the way on east.
  - **The fight is walked into.** The ambush is up the road out of sight of the beach.
- **Ceres's levels fight as the practice room does.** A Fable of Artesia game was laid with no `arsenal`, so its
  levels fought with the body's one blow while the room played the feel's kit. `ceresWorld` now writes
  `arsenal: 'auto'` where the creator wrote none. Every level plays the room's kit: the cuts and their strings, the held
  spin, the thrust, the specials, the ward as her guard and the bow. Its goblins' health is the kit's: one minion's
  string, times the genre's share for harder foes (12, where the room's lone foe stands at 8). The band's 50 stands
  only where the creator writes no arsenal.
- **A band: a level's foes fight as one** (`gameworld/foes.js` `readBand`, `levels.<id>.foes.band`: true or
  `{ attackers?, aware?, ring?, faces? }`). Each fight is a group on the runtime's own group mind
  (`worlds/controllable/group.js`):
  - Only `attackers` press in at a time. The rest ring her at `ring` metres, spaced apart, until one falls.
  - Each foe is aware of her all round within `aware` metres. What one sees, the whole fight sees.
  - `faces` turns the foes near a cast member the story stands among them to face it as the level starts
    (`bandFaces`).
  - Absent, every foe keeps its own mind and no bytes move.
- **Ceres's goblins are a band** on every level they stand on: two at a time, aware within 20 m, ringed at 6 m.
  Before, they faced the spawn with a 30 m cone, so she came over the crest unseen and they stood. Once seen, all of
  them swung at once.
- **Characters may keep their baked light on a seventh-generation land** (`characters.direction.light: 'baked' |
  'rig'`, `characters.js` `LIGHTS`). With `'baked'` each level carries `castLight: false` (`runner.js` `levelBaked`),
  and the form page lights none of its bodies with the cast rig (`world-scene.js`). They stand as the sixth generation
  draws them, their ink with them, on land in the form render. `'rig'` or absent: the cast rig, as before.
- **Ceres's look: its land in the seventh generation, its people anime as the sixth draws them** (`artesia.js`
  `CERES_ERA`). Its cube is on gen-7 unless the creator names an era. Its characters are baked, with no outline: the
  baked anime bodies, unlined on the form's land, read as one soft pastel look. A creator's `outline: true` inks them.
- **A fire a level designer places** (`level/play-layer.js`): a play marker `of: 'campfire'` or `'brazier'` is a real
  fire on a glyph map's page, its flames, light and stones in the gold pillar's place, settled on the land. The page
  lights it with no `fire` on the manifest (`fireLit`).
- **A fire's smoke may stand as a column** (`fire.sources[].plume`: 4 to 40 m, `fire/fire.js` `FIRE_PLUME`). Slow puffs
  rise from the flame, widening and leaning downwind, and thin out near the top. Absent, the page carries none of it. A
  fire marker's smoke is a dark plume (18 m for a campfire), seen over the trees.
- **The goblins' camp at the coast road's ambush** (`approachLevel` layout `camp: true`, on in `COAST_COVE`): a
  campfire off the way, and crates and a log spilled round it for cover. Its smoke is what the crest shows below.
- A glyph map takes a geocube scene's stage words, so its trees can be realistic. The words a scene hands its stage are
  one shared list, `crowns` and `wet` among them. A map level, or a gameworld's glyph level, now names `crowns` and the
  map's trees grow full instead of the airy "young" crown. A new map is drawn in gen-7, as a new scene is: a map
  sketch's cube, and a new glyph level in a world a geocube paints (its `glyphs.era`, written by design_game), where
  none is named. A map already made keeps its render, and `era: 'gen-6'` asks for the painted one.
- The coast road's trees are the realistic crown: fewer and fuller, so the smoke stands clear from the crest.
- **The opening, simplified to its lessons.** The story's one beat: Artesia returns from exile, and her first order of
  business is to free Ramba. The opening is two slides (the shore at dawn, the road home) where it was the premise in
  six. The merchant Rhayu is parked: in no cast, with no moment, the coast road's band facing no one. She starts in her own
  outfit, as she plays: no cloak worn home and cast off (`robe-off` is gone, and the opening's slides show her in it,
  her silhouette where she cannot be cut out the guard's, a swordswoman in a short cape, never the hooded cloak;
  the exile's outfit is one she earns). The quest "Free Ramba" is on from the start, done on `freed-ramba`.
- **The ward waits for Ramba.** A world's loadout can hold gear back on a story flag (`loadout.held: { guard: <flag> }`):
  until the flag is set or carried in, the guard does not go up, so neither its pose nor its prop shows. Ceres holds
  Artesia's ward on `freed-ramba`: the old soldier gives back her guard when she frees him. Ramba joins on that flag,
  no longer on reaching the harbour village. Whoever joins on the held guard's flag gives it: the ward's light takes
  that light's colour, so Artesia's ward is Ramba's blue where it was lavender. Amara, freed later in Letzo's ice, brings
  back her magic. The practice room keeps the ward to try, lavender as before.
- **Ramba freed where the drowned ruins' captain falls.** When the captain of Lagoona's ruins is beaten, a short scene
  plays: Ramba, waiting at the captain's spot, knows his commander ("They told me you were dead"), says she has her
  guard back, and joins as her light. It sets `freed-ramba`, which ends the quest and lets her raise the ward. A story
  moment that names a place and no stage now binds to the first page of its level that holds the place, so a moment
  at a fight on a zoned map's later page (the shore road and the ruins share one) needs no stage id.
- **The drowned ruins written.** A world map's block can be written as the coast road's cove was
  (`worldMapLevel({ written: { <block>: { rows, height, top?, say? } } })`): its ways, and its heights over the terrace
  the walk gave it, with its gates on that terrace so the blocks beside it meet them. Each way climbs a step a tile at
  most, and `top` is a vista at its high place, after its fight. Lagoona's ruins are written so: the way in from the shore
  road to the old temple floor at the block's heart, where the captain stands with two of his band (`captain`), then a
  stair of ways up to the top, 9 m over the floor, and the way on south.
- **The captain's fight as written, and Ramba in his lantern.**
  - **A fight as written** (`level/map-sketch.js` a beat's `own: true`, on a beat with foes): its foes are the ones it
    names. A routed family's own foes (`foe-casting.js` extras) and Ceres's two more goblins (`ceresBand`) pass it by.
  - **A captain on a map** (`world-map.js` `captain`, the foe kind `captain`): where a world map names the first zone's
    captain's band, the gate fight is `{ captain: 1, ...band }`, as written. The casting call stands the captain as the
    elite's body at a mini-boss's rank, so his health and poise are a mini-boss's. A map with no `captain` is as it was.
  - **A lantern hung behind a shoulder** (a foe entry's `lantern: '#rrggbb'`; its figure's `lantern`,
    `scene/channels/controllable/lantern.js`): a small iron lantern on a short chain from a hook behind the shoulder
    away from its weapon hand, so its swings never meet it, swinging as the body moves, a light of that colour burning
    in it with a soft glow. When its bearer falls it breaks, and its light goes up out of it in motes. A page whose
    figures carry none carries none of its script.
  - **Lagoona's drowned ruins**: the captain, Ceres's orc with the spiked staff at a mini-boss's health (72 where an
    elite has 42 on the built page), with his two goblins and nothing more; the lantern behind his shoulder burns Ramba's blue,
    and breaks as he falls, as Ramba is freed.
- **Seen, pinned, gone to: a place within a block spotted from afar.**
  - **A beat's `spot`** (`level/map-sketch.js`): the name its place is seen by, a few words (at most 40 letters) on a
    beat with a tile, never a secret's. A planned map lays each one where its tile stands (`city-map.js` `planMap`,
    its `spots`, in the world's metres); a map whose beats name none is as it was.
  - **Spotting takes them** (`scene/channels/map-channel.js`): a spot under the reticle is named with its distance from
    15 m off, in the block she stands in too (a block's name still waits for 40 m and another block), and P pins it.
  - **Ceres's spots** (`artesia.js` `CERES_SPOTS`): the goblins' camp below the coast road's crest, the captain of the
    drowned ruins, and the ruins' top. The single-block coast road had nothing to spot before; now its camp is named
    from the crest.
  - **The harbour village tells of it**: a villager says the ruins' captain carries a lantern that burns blue, and once
    Ramba is freed, that the blue light has gone out of the ruins.
- In progress: the heart pieces. Found 12-05: a gen-7 page ships the painted map it hides (about a
  quarter of the coast road's page), and draws it until its own land is up. No glider: the hero has none today (her page lowers no glide), and no way
  in the world needs one.
- **Gates.**
  - **Machine:**
    - Held past its charge and let go, the spin sweeps ahead, behind and beside. Let go early, only the cut. Back +
      heavy no longer spins. Held, the hero steps at under half the walk.
    - Artesia's sword lowers its guard as the ward (the shield's pose, the prop `ward`); a plain blade keeps the shield.
    - The coast road is the cove as written: from the beach the one way up is the cut, every way reached, the crest 9 m
      over the beach, the ambush beyond it on the road.
    - Artesia's roll takes twice its first cut's time, reaches about 2.3 m and names `diveRoll`. The dive roll is laid out with
      both hands ahead and the hips lifted before the knees tuck to the head. It holds the floor and the speed laws on
      every rig.
    - A Ceres world takes the feel's kit (`from: 'feel'`, the ward its sword's guard, the spin in its moves) unless the
      creator writes an arsenal; the coast road's goblins stand at the kit's minion health.
    - A band reads and refuses its words, and turns its foes to the one it holds. Ceres's coast road goblins are two
      groups (the ambush and the second wave), two attackers each, aware within 20 m. On the
      runtime headless: from 25 m behind them nothing; from 19 m the fight turns on her, two press in and the third holds
      the ring at about 6.5 m.
    - Ceres's cube and every region's is on gen-7 (a creator's era wins), its direction `light: 'baked'` and unlined; a
      baked world's level carries `castLight: false`; a direction's `light` refuses what is not 'baked' or 'rig'. The
      coast road's page built so draws no figure under the cast rig and no ink. Shot by the hover bot (not the person's
      eyes): the hero's dark silhouette edge is gone and she sits softer on the land.
    - A fire marker builds no pillar and hands the page one fire source on the land, with its plume; a map with none
      hands none. A plume is refused past 4 to 40 m, and a page with none carries none of its script. Run, the column's
      puffs reach the plume's height over the flame and no higher. The coast road's camp is one campfire and its crates,
      all in the ambush's tile, all read by the play layer; an approach without `camp` lays none.
    - Each tile of a map is handed the map's `crowns` and `wet`, a region's over the level's, and the map's plants carry
      the reading. A new map sketch's cube, and a new glyph level's, is stamped gen-7, and its page reads gen-7. A kit's
      map, a cube that names its era, and a level the stored world already holds are left as they are. An era on a map
      no cube paints is refused.
    - Ceres's cast has no Rhayu. Its story binds Ramba's rescue on Lagoona's shore road and ruins page (`B+C`), on the captain's fight won, setting `freed-ramba`; the quest to free Ramba is
      on from the start and nothing it waits on is left unset. The coast road's hero holds the guard on `flag-freed-ramba`,
      and Ramba's light waits on the same flag.
    - A loadout reads and refuses `held`, and one that only holds gear back carries every weapon as before. A held guard
      puts the flag's var on the pilot and in the play, carried in. The guard's giver (the cast member who joins on its
      flag, with a glow) tints the ward; a page with no giver draws it lavender, its bytes unchanged. The page hears the guard's press only once the var
      is set, and a page with no held guard carries none of it. The coast road's built order holds the guard on
      `flag-freed-ramba`.
    - `test:changed` passes: 215 files, 19 byte pins among them, so no other page's bytes moved. With the smoke: 178
      files, 18 byte pins, all passing.
  - **Eyes:** the person holds the sword in the practice room and lets go, and raises the ward, and rolls. Not claimed here.
    The coast road's page, shot by the hover bot (not the person's eyes): the dark column stands between the trees from
    the crest, and plainly from the road down to the camp. Each smoke puff showed a faint square edge on the gen-7 page: the creases and occlusion prepass took any
    translucent mesh with vertex alpha for water and drew its quad (`scene/channels/creases.js`). It now takes only a
    painted sheet on the plain material, never a particle's shader, so the smoke and the embers stand as they are drawn.

### The CLI keeps up with MCP: images, host, links and a faster start

`mojulo call` already ran every tool through the same dispatch as MCP; four things were lost on the way to a shell.

- **Images arrive as files.** A result's images (the UI board a world's play gate asks the operator to approve, an art
  board, a character's views) were dropped, so the agent was told to show an image it never got. The CLI now writes
  each one under `<outcomes>/cli/` (named by its content) and names the file after the result's text, to be read.
- **The CLI knows its host.** `MOJULO_HOST` now sets the session's host the way `initialize` does over MCP, so model
  tiers, a requirement's job agents and structured results follow it. The agent declares it, as before; a host's own
  environment markers are not read.
- **Dashboard links get a way in.** A result that names dashboard paths (`/outcomes/…`, `/api/sketches/…`,
  `/sketches/…`) adds a note on stderr: the file on disk for an outcome, `mojulo script view` for a game or level (its
  `--out` in a box). The result's own text is unchanged.
- **A faster start, for the CLI and the stdio server.** Node's compile cache keeps compiled modules where Node keeps
  them (`node-compile-cache` in the OS temp directory; `NODE_DISABLE_COMPILE_CACHE=1` turns it off), and the `@/` loader
  runs on the main thread where Node has `module.registerHooks` (22.15 and later). A light call went from about 2.3 s to
  about 1.25 s.

### A struck foe shows the blow

- **A foe a blow lands on flashes, recoils and reels on the hit**, where its game's feel says so (`hit.struck` on the
  feel card, read in the new `gameworld/struck.js`; the Fable of Artesia's card says it). A goblin struck before this
  showed a faint olive tint and played its broken-guard stagger, whose first move lifts its arm and club overhead: it
  read as a goblin raising its arm, not one being hit.
  - **The flash reads in the tint's own colour** (the body's `hitWash`, beside its `hitTint`). A toon figure is drawn
    unlit, its colour a multiplier on its corners, so the plain flash brightened green toward olive. The wash multiplies
    by the tint cubed and brightened, which keeps the tint's channel and starves the others: green skin and dark leather
    alike turn red. It holds whole for the first two frames, and the starved channels come back last, so the fade runs
    through a darker red. A lit body is dimmed by the wash and given the tint back as light.
  - **The whole figure is jolted away from the blow** (the body's `jolt`, `__rigJolt` on the page): tilted back about
    its feet and set back along the line from its striker, snapped in over the first frames and eased home over three
    tenths of a second.
  - **It reels on the hit** (`struckMoves`): its stagger state plays its own `hitHigh`, the head and trunk snapped back
    and the arms thrown down and behind, held, then given back over the stun. A member's moves always carry `hitHigh`;
    a library's stand-in is as it was.
  - A game whose feel does not say it is unchanged, and a page whose bodies do not ask carries none of it.

### A gen-7 page ships one map, not two

- **Found.** A gen-7 page (the form render) shipped the painted gen-6 map it draws over: its ground, sand, rocks,
  cliffs, trees and bushes, and its far ring, a quarter of the coast road's page, hidden at run time once the form's own
  land and plants were up. Until then the painted trees showed, and switched out as the page finished loading.
- **Fixed for every form page.** What a massif's page already did (its land "lean") is now every form land's: the painted
  groups the form draws in its place, its far ring and the stamped plants among the repeats are not sent at all, dropped
  after the bake so what stays is lit as it was; the payload keeps them for what reads faces on the server (the engine
  handoff, the seabed, measures). The world waits for the form land, the page's only ground, as a massif's did. The coast
  road's page: 37.9 MB to 28.4 MB (packed, 22.4 to 20.4), and no flash of the painted trees.
- **The ground found as before.** The walker stood on the hidden painted ground; it now stands on the form land, which is
  the same surface (within 5 mm at a hundred points over the coast road). The free walk joins the form land's meshes once
  they are up (it cast at the painted ones only, so on a massif's page it fell through), and the hover bot's ground
  finds the form land (`form:land`): on a gen-7 map it had found holes everywhere.
- The `lean` word on a form land is gone: nothing reads it.
- **Gates.**
  - **Machine:** a form page sends none of its hidden groups, its far ring or its stamped plants, and the rest as it
    was; a paint page sends every group; the free walk casts at the form land on a form page only; the gen-7 glyph map's
    page in the e2e tier sends none of its hides while its payload keeps them. Every byte pin holds (no pinned fixture
    has a form land). Measured on the coast road in headless Chrome: no errors, the land up 2 s sooner, the hero where it
    stood.
  - **Eyes:** not yet: load the coast road and see no painted trees before the form's.

### The held run: one run, in a fight and out of one

- **A hero row may run its hero on the held run** (`run: 'held'`, `gameworld/hero-rows.js` `rowRun`). The library's
  sprint is the run, forward and aside, at the card's sprint speed with nothing held. There is no second run to switch
  to, and no guard walk in a fight: moving in combat and out of it is one movement.
  - `playerStates` plays the library's sprint for the run and the strafe; the rule takes `runSprint`
    (`playscape/player.js`), and a sprint on the run's own clip strides as the run does (`heroGaitFit`).
  - `combatWays(G).run` is true for a held-run hero, so a level's and the practice room's combat run at the same pace.
  - The keys' legend drops "F sprint" for it (`feelKeys`, the practice room's `controls`); the dodge stays on F F.
- **Artesia runs the held run.** Her row moves from `run: 'sprint'` to `run: 'held'`: 7.5 m/s in every direction, in
  a fight and out of one.
- A row that says no `run`, or `run: 'sprint'`, is unchanged.

### The hero's gait fitted to its body

- **A game's hero runs, walks and sprints at strides measured on its own body.** Until now a hero on the animation
  library played its run as if each cycle covered 3.3 m and its walk 2 m, whatever its legs. On a heroine the library's
  jog covers nearly 5 m a cycle and its walk a little over 1, so her planted foot slid back under the run by nearly half
  her speed and skated forward on the walk.
  - The stride is now read off the clip on the hero's rig (`clipTravel`, as foes have been fitted), after the figure is
    built: `playerWorld({ fit: true })` asks for it as `rule.gaitFit`, and a gameworld's levels ask it of every hero.
  - A hero's `reach` (its long stride) still widens the run and the sprint.
  - A world that does not ask is unchanged.
- **A fitted hero's feet stand on the ground under them** (`body.plant`, which `fit` asks for; the view only,
  `scene/channels/controllable/foot-plant.js`). The rule stands the body on the ground under its middle, so on a slope
  one foot used to hang in the air and the other sink into the hill.
  - Each foot is lifted or lowered to the ground under it, and the hips let down as far as the lower foot needs.
  - Each leg bends to reach: its thigh and shin keep their lengths, and its knee stays where the clip bent it.
  - Ground more than a third of the hips' height away is a ledge or a hole, and the feet are held at that limit.
  - In the air, or in a tumble, the legs ease back to the clip's own.
  - Nothing reaches the rule or the recipe, and a page whose bodies do not ask carries none of it.
- **Artesia runs on the hero door's sprint.** Her genre row says `run: 'sprint'` (`rowRun` in
  `gameworld/hero-rows.js`): the run plays the door's own sprint gait on her, upright and leaning in, the arms pumping,
  with a long flight. By its own clock it is near her card's run, so it plays at nearly its own tempo.
  - The library's jog crouched and lunged, with its hips rising and falling a quarter of their height, and holding its
    bounce down did not change that read. Her own jog is too short a stride for a run's speed.
  - Her stamina's sprint stays the library's sprint, which carries itself near the sprint's speed.
  - The runner adds the sprint to her motion wherever she is minted (each armed state and skin), and
    `playerWorld({ run: 'sprint' })` plays it as the run and the strafe. A row that does not ask is unchanged.
- **A lair and a building play the hero under the world's feel, as the field does** (`heroFeel` in
  `gameworld/levels.js`). Before, both played the hero on the platform rule's defaults: in the Fable's dragon lair
  Artesia ran at 3.6 m/s with no sprint, where everywhere else she runs at 5.5 with her stamina's sprint at 7.5.
  - They now take the card's rule, its own jumps and the keys it adds to the legend.
  - A world with no feel is unchanged.
- **Gates.**
  - **Machine:**
    - A fitted heroine's run, walk and sprint strides match what the clips cover on her legs to within a hundredth.
      Before, the run's planted foot slid back by more than a third of her pace.
    - Every page of the Fable's levels asks for the fit, runs her at her feel's speeds (the lair's too) and plays her
      run on the door's sprint; every mint of her carries the sprint.
    - Her run's stride is the door sprint's travel on her rig, and by its own clock it carries her at a run's pace.
    - The leg reach keeps the thigh and shin lengths and puts the ankle on its target.
    - In Chrome, the heroine standing on a 20° ramp, across it and up it, keeps her ankles within a centimetre and a
      half of their height on level ground and her toes on the ground. Unplanted, one foot was more than five
      centimetres off its ground.
    - `test:changed` passes.
  - **Eyes:** the person plays her run, walk and sprint, side on and on a slope. Not claimed here.

### A hero drawn as one skin, its ink with it

- **The hero laws 24 draw a hero on the World page as one skin** (`polygonizer/hero-form.js`, read in
  `worlds/world-scene.js` as `skinParts`; the realistic form has had it since its physique laws 17). Until now a
  layered hero was drawn as rigid parts, one bone a part. Where a corner is weighed across two bones, the parts stepped
  past each other at the joint:
  - a cape opened into a sawtooth at the shoulders whenever the arms left the run (an attack, the idle);
  - the panel over the seat broke open at the hip, and the legs showed through it.
  - Each part is now a skinned mesh on the one skeleton, every corner carried by the bones it is weighed to.
  - A hero stamped before laws 24 is drawn as it was. No record, plan or recipe moves but the stamp.
- **The toon ink rides the one skin** (`__inkRigPart`, `scene/channels/controllable/index.js`). One skin was kept off
  wherever the page inked its figures, since the ink's inverted hull was built rigid on each part.
  - Each skinned part's hull is now a skinned mesh too: every corner of the shell takes its source corner's bones and
    weights, the hull is bound to the same skeleton, and a degenerate shell triangle is collapsed.
  - The held blade's split shell is skinned the same way.
  - A rigid figure is inked as it was.
- **A corner's four skin weights are bytes that sum to 255** (`weights255`, in `pagePart` and `pageFullPart`). Rounded
  one by one, a corner's weights could sum a few short. Short weights drew it toward the skeleton's origin, up to about
  5 mm, which let a lining fleck through the cloth over it. The rounding's remainder now goes to the largest weight.
- **The practice room is inked as the game's levels are** (`practiceRoomHtml`, `levelInked` from the gameworld's
  `characters.direction.outline`): the hero is practised as she is played.

### Imports helper: models made elsewhere stand in a greybox

- A `greybox` level takes a `figures` map, so a model brought in from a file (`mint_solid({ kind: 'model' })`: a Poly
  Haven prop, a Khronos sample) stands in the blockout as scenery by `{ meshRef, transform: { pos, rotZ?, scale? } }`.
  It was refused before ("'figures' is not a setting of the greybox kind"), though the map is read where every world
  reads it. The blockout's own faces do not move; a greybox without the map renders as it did.
- An object imported with neither `units` nor `height` is held to a prop's size, its largest side between a hand's
  2 cm and a house's 20 m. Outside it, the import's `warnings` says so and names the units that bring it in (Khronos'
  Lantern, written 25.7 m tall, reads 0.26 m as cm). It advises and never rescales: a tower or a ring may be meant.
- `height` stands an imported object that tall (its file's numbers scaled to it, recorded as `sizedTo`). It was read
  for a character only, and an object given one kept its file's size without a word.
- A greybox can be piloted: `entities`, `camera` and `pilot` (the controllable world's words) put a hero in the
  blockout, an imported character among them (`figures: { hero: { modelRef } }`). Piloted, its blocks stand as box
  colliders the hero is stopped by and stands on (a turned block by its bounds), and they stay its blockout, never read
  as a shooter's cover. An unpiloted greybox renders as it did.
- A model placed by `meshRef` can be stood `solid: true`: one box collider, its placed bounds (turned and scaled), that a
  piloted hero is stopped by and stands on, in any world with a hero. Coarse on purpose (a table blocks whole). Without
  the word a placed model is scenery walked through, as before.

### The Claude plugin in a second shape: skills that run mojulo from the shell

The Claude plugin directory takes no local code from an organization it has not verified: no MCP server it starts, no
package or lockfile, no hooks. Its listing is the earlier 3.0, which predates that rule and cannot be updated there.

- **`scripts/plugin-cli.mjs`** writes the plugin's CLI shape from the same sources as the MCP shape: plugin.json without
  its server, the start skills from the routing cards, the main skill's description. Its skills have Claude run
  `npx -y mojulo@<version> call …` with `MOJULO_HOST=claude-code`, each command shown to the person, and call
  mojulo's MCP tools instead when the session has them. It holds Markdown, JSON and a PNG icon only, and passes
  `claude plugin validate --strict --profile directory`. It refuses a version before 3.3.0, whose CLI the skills
  describe. The tree is published on its own branch (`claude-marketplace`), never kept beside the MCP shape.
- **The README** says the Claude app's plugin directory lists 3.0 and that this version comes from this repository's
  marketplace (`/plugin marketplace add zombico/mojulo`); with both installed, the marketplace's copy wins.

### The README opens on mojulo in a nutshell

- **A new banner** (`docs/images/nutshell.png`) replaces the New York aerial at the top of the README and the npm page:
  the wordmark as the brand's white dot relief over a world mojulo made (a harbour island's city at dusk, seen
  from the sea, so the white has the dark under it), and under it one frame in three steps, your idea, one studio
  (design, heroes, worlds, music, film) and a game to play. It reads at the width npm shows it.
- **The README opens on the banner** (it carries the wordmark, so the page's own title goes), then a new opening: a
  game made with your agent from the idea to a first level you play, the studio behind it (its design, heroes, worlds,
  music and cutscenes), the handoff to a team's engine, and the smaller things the same studio makes. The npm page
  opens the same way.
- **It is remade from its runner** (`docs/images/src/nutshell/run.mjs`): the landscape's recipe is kept whole
  (`landscape.json`), minted, shot from one camera, and the banner snapped over it in the mojulo-ai site's look.
- The README media runners' `captureWorld` takes `frames` (the same camera drawn that many times, so a city's buildings
  are on the page) and hides the World page's orbit hint when it is written across several spans.
- **The README is laid out as worlds, characters, then gameplay.** The 3D objects section is set aside, and homes, rooms and exhibits move to a short "More than games" after the export.
  - Worlds opens the page and is told as procedural generation in layers, each reading the one before: the look from a sentence, the hour's light, the ground read from the land, what grows on it, towns on it, zones seen on each other's skylines.
  - Characters shows a grid of generated heads (`docs/images/character-heads.jpg`: seven anime heads from their archetype words (one with spiked hair), each in an outfit for the part, drawn cel-shaded with an ink outline; six realistic faces rolled from a seed, a people and an age, each in an outfit of its own). It says how faces are generated and shows a male and a female body, then the same pair recast as saikyo, front on at their heights and unlabelled (`docs/images/body-types.jpg`, from the body-study panels). Outfits and moves become one smaller row; weapons, gear and vehicles are no longer shown there.
  - A new "How characters move" follows Characters: `docs/images/stick-rig.jpg` (five panels: the stick, each joint's range, a pose from words, the skin bound to its bones with a joint's ring shared, one pose on an adult, a brute and a chibi), drawn from `figure-vajra.js`, `figure-posing.js` and `figure-cast.js` by `docs/images/src/stick-rig/run.mjs`. The npm page gets the same section in three bullets. It says poses and moves are directed in conversation, and that templates are saved tunings (`gameworld/feel/cards.js`) a game sets its own numbers over or blends between, open to change.
  - Gameplay says how a feel's numbers make the game (a platformer's, a soulslike's) and how each level is sized from the hero's measured jumps. "Made with mojulo" becomes "Start with these templates": each game is a template a new game starts from, keeping its structure and feel while its name, hero, world and story are the person's.
  - The templates are a grid of three across with smaller pictures, so more fit. Each card says the kind of game, the games it is after (Armored Core; Mega Man X and Metroid; Devil May Cry and Bayonetta; A Link to the Past; Metal Gear Solid; Dark Souls) and what its tuning carries, not the game's story; each is called a demo, a first level. Steel Serpents is just "Steel Serpents", Hidden Jericho dropped here and on the npm page.
  - The export section opens on the game bible and on targeted changes: only what a change touches is remade and comes back for review, hand edits are left alone, and a re-handoff replaces only mojulo's own folder.
  - "More than games" opens on homes and rooms, then a new "Useful things": `docs/images/everyday-objects.jpg` (a wall hook, a phone stand, a lidded box, a Raspberry Pi case, a storage bin, a bolt with its nut and washer, meshing gears, a motor and its pulley), each an OpenSCAD solid from the recipe book or a few lines over the mechanical library, remade by `docs/images/src/everyday-objects/run.mjs`. Exhibits follow.
  - Get started no longer suggests a plywood chest of drawers or a sword and shield; it suggests a case for a Raspberry Pi.
  - The body-types paragraph, here and on the npm page, no longer names heroic or chibi.
  - Contributing is one line pointing at CONTRIBUTING.md; the recipe-book pitch and the maintainer's stance live there.
  - The Steel Serpents alt text calls Coral "him", as his recipe does.
  - The npm page follows the same order, in words.

### The foes hold while a scene plays

- **A level's scene holds the foes as well as the player** (`scene/channels/scene-channel.js`). A scene already took the
  player's input while it played, but the foes' minds went on.
  - In the Fable's coast road, Artesia was walked into the goblins' ambush and held there for Rhayu's cry for help, and
    the goblins cut at her while she could not answer.
  - Now the world's AI switch (`aiEnabled`, the practice room's "AI attack" switch) is off from a scene's first frame to
    its last. No mind seeks, swings or fires while it is off.
  - The scene's own walks, blows and beams are the cast's, and play on.
  - When the scene ends the switch is given back as the scene found it: a player who had turned the foes off keeps them
    off.
  - Only a page with scenes carries it.
- **Gates.**
  - **Machine:**
    - In Chrome, a hunter six metres from the heroine stands where it stood while a scene's line waits for a press, and
      closes on her once the scene is skipped. Without the hold it came on through the scene.
    - `test:changed` passes.
  - **Eyes:** the person plays the coast road's opening. Not claimed here.

### Work carries to the next session: recipes as files, and the database restored by a command

A box (Claude Code on the web, a ChatGPT Work box, any sandbox) forgets its data when the session ends. Two ways now
carry it, both on the CLI as `npx mojulo script …`:

- **`recipes --out <dir>`** writes each sketch as `<dir>/<ref>.json` (its title, the version that minted it, its
  recipe); `--ref <ref>` takes one sketch and every ref it made, so a game is its world, its levels and the game.
  **`recipes --in <dir>`** mints them under their own refs on the next machine: one already there with the same recipe
  is unchanged, one with another recipe is reported and left unless `--replace`. A designed game with five levels is
  seven files and 76 KB, and its export from the restored recipes matches the original byte for byte. Folders, uploads,
  bound meshes and the other tables are not carried (pack-data carries them).
- **`unpack-data <file>`** is pack-data's reverse: it checks the file (gzip, SQLite's integrity check, a sketches
  table), moves the database it replaces aside with its log, and puts the packed one in place. A database with a log
  in use refuses (a server may have it open) unless `--force`. pack-data's `--out` is now read from where the command
  was typed, not from the package's folder, and its result names unpack-data.

### Solid bodies: the hero never walks through a foe

- **Where a game's feel says `ground.solid`, the hero and its foes are solid to each other** (`gameworld/struck.js`
  `solidOf`; the Fable of Artesia's card says it).
  - Each foe stood by `standFoe` carries a collision egg off its own collision words (`foeCollide`).
  - The hero carries a person's egg wherever a foe stands solid (`solidHero`, `gameworld/levels.js`; the practice
    room's too, with `solidFoe` for its stand-in bestiary).
  - A hero that runs into a foe stops at their two widths. A foe that walks into the hero shoves it.
- **Bodies that stand meet as upright columns** (`body.collide.ground`, `groundContact` in
  `worlds/controllable/core.js`). While their heights overlap they are pushed apart on the ground plane only. An egg
  centred higher than another's used to push the taller body up over the shorter one at a run.
- **A felled body no longer stands in the way** (`stepBodyCollisions` skips a `downed` body): a foe that falls is
  stepped over.
- A game whose feel does not say it is unchanged, and an egg without `ground` collides as it did.

### A game started in play opens on its title when it has a front

- **A world that starts in play and names its own `front` opens on its title screen** (`game/flow.js` `startInPlay`,
  `{ title: true }`).
  - A world laid from a sentence starts in play: its opening cutscene, then straight into the first level, with the
    title only where quitting goes back to.
  - A front is the creator asking for a title screen, and the front move already promised that the exported game
    "opens on it". It did not: the opening still came first, and the title was seen only on the way out.
  - Now such a world starts at its title, or at its attract ("press start") when it has one.
  - Its Start (New Game once there is a save) plays the opening cutscene, then the first level, and a name is asked
    after it where the game asks one.
  - Its Continue goes on to the save's level without the cutscene.
  - Nothing idles back to the opening.
  - A world with no front of its own starts in play as before.
- **The Fable of Artesia's slice is given its front**: the hero-pose start screen with Artesia on it, her game's name
  and its menu. Its Start plays the story's slides, then the coast road.
- **Gates.**
  - **Machine:**
    - The flow starts at the title. Start plays the opening, then the first level; Continue goes to the saved level;
      the flow reads clean.
    - A world with no front still starts at its opening.
    - `test:changed` passes.
  - **Eyes:** the person opens the game on its title and starts it. Not claimed here.

### The realistic face's forehead, brow and ears by word

- `face.forehead` (−1 … 1) brings the realistic face's forehead forward over the brow (+) or slopes it back (−),
  up to ~9 mm over the rolled face, so it lines up with the brow in three-quarter view.
- `face.brow` (−1 … 1) softens and flattens the brow ridge (−) or strengthens it (+): its peak's projection (~1.4 mm
  at the ends) and its radius.
- `face.ears` (−1 … 1) scales the ear about its own middle (× 0.7 … 1.3), its width with its height; the hair's line
  over the ear and an earring follow it.
- All three are applied before the face's fit is read, so a face given any is fitted for the shape it wears. Absent, a
  face builds as it did: the head's `earSize` is opt-in and not among the default relations.

### Galaxy Boy: the character select halved, the mode in a popup, an opening stage over a city by night, and its foes made bots

The run and gun's character select (Galaxy Boy and Astro Girl) read as a form: two small faces in a box, a detail panel
beside them, then a second screen with two words for the power.

- **The screen is halved between the heroes.** A pick of two options that each have a picture, one to take, now lays
  them side by side, each half its picture whole with its name and words; left and right choose, the side in focus lit
  and glowing, the other dimmed (mana-ui's grid `variant: 'halves'`; the pick screen's `halves`, set by the play shell).
- **The power is asked in a popup.** A turn's pick may say `as: 'popup'`: it is asked in a modal over the pick before
  it, that pick drawn behind still with its choice marked, and back closes it onto the hero picked. The run and gun's
  power pick is one, said in as few words as it can: **Select Mode**, **Regular** (as the hero starts, powers earned)
  or **Fully Powered** (every ability unlocked). A window's new `popup` variant draws it.
- **The galaxy look is techier and fades.** The `galaxy` theme card: plates cut at the corners and lined in cyan, a fine
  grid in them and tech crests on their rims, the focus bracketed and glowing, a starfield behind the menus, the title
  tracking in, and screens that fade one into the next where they shuttered.
- **Regular Galaxy Boy has no air dash.** Where the game stands his full power form, the Regular hero goes in without
  Galaxy Gear (`galaxyGearRule(rule, [])`): the ground dash and the dash jump are his, the boots' air dash is Fully
  Powered's alone.

**The run and gun's opening stage: over a city by night, its ground in layers, a painted skyline behind.**

- **A new first level, the opening stage** (`side-map/opening.js`, the run and gun's level 0 now): Galaxy Boy lands on
  a city's rooftops and goes through it to the tower at its heart, its boss on the tower's crown. Each zone asks one
  thing of the moves a Regular hero has, never the air dash: the run and the jump over the gaps between roofs, the
  buster against its first three kinds of foe, a cascade down the fire stairs, the dash's gaps in a neon market, the
  wall kick up a lift shaft under a rising frame, a landing where the tower is revealed, the gauntlet across the sky
  bridges, the tower's face climbed storey by storey, and a tight one-way drop into the boss's room. Its foes are named
  spawner by spawner (`OPENING_FOES`), the heavies apart and the bunker last. In this game a climb is narrow (a chimney
  kicked up) or wide (a tower's storeys crossed and back), never between, and a chute is tight. Every law holds, and
  the bot plays it to its end on the Regular hero's reach.
- **A zone may stand outdoors** (`open: true`): no back wall, the cube's sky behind it, whatever its place.
- **The ground in layers** (a side map's `ground: 'layered'`): each top a hero stands on is built as the foreground's
  layers. The path is the walking surface, out to the fascia's nose. The segment it stands for is a fascia proud of the
  face, its nose lit, its joints on the cap's module, a shadow line under it and its ends wrapping the corners. The rest
  of the platform is the face below, recessed and falling into shade. Each wall a hero kicks off carries a post in the
  fascia's matter down its edge. Unsaid, a top is one face, as it was.
- **A painted skyline** (a side map's `backdrop: 'skyline'`, `matte-paint/skyline.js`): a city by night painted in
  code to a PNG its key alone describes. Three rows of towers, the near darkest; setbacks, spires, masts with their red
  lamps, water tanks and signs; windows lit in the city's lights, whole floors together. It hangs far behind every open
  zone on cards cut out at the sky, as many as the zone's width asks, each its own painting. Where it hangs, an indoor
  zone is backed across its whole frame and an open zone below its roofs, so the far city never shows through.
  Unsaid, no card, texture or cutout is added.
- **The backdrop stands apart from the play, lit by its distance** (the side map's law `backdrop-apart`,
  `matte-paint/skyline.js` APART). Each row of the painted skyline stands a step of value off the lane it is seen
  behind, so the far city never reads as one with what the hero stands on. It is duller than the lit play, since
  distance takes its colour, and the farther a row, the nearer the cube's own horizon colour. It is never lit by the
  lamps and the key that light the play, only by its windows and the city's glow. The skyline's tone is solved to hold
  this, darker and duller step by step from the place's own, and the law advises where it still does not hold. The
  painting's air is the cube's horizon itself, so its distance agrees with the sky behind it.

**The run and gun's foes are bots: one visual language, lit as the hero is.**

- **The bestiary is bots and drones** (`gameworld/bots.js`, `bot-spec.js`; the side scroller's `SIDE_MAP_FOES`, in
  place of the animals made robots). A HUMANOID BOT stands on the hero's own body and proportions. Its toy suit is
  simplified to the barrel, the balls, the forearms and the boots. Its head is the hero's helm SHUT, no face of a
  person's: a dark faceplate with one big lens (MONO, a sentry's: it watches and aims) or two (DUO, a worker's: it
  goes), lit in the signal, which flares as it winds up. Every bot wears one livery: a warm role colour on its plates
  (never the heroes' blue), a pale steel chest, a gunmetal suit and a pale trim, so it stands off the night. Its
  GIMMICK shows what it does. The patrol bot (a walker) has a beacon fin lit along its crown. The gunner (a turret)
  has a fixed arm cannon with its bore lit. The rammer (a charger) has horns swept forward off a heavy brow. The
  spring bot (a hopper) has springing antennae, lit. The heavies (the bulldozer and the bunker) are the rammer and the
  gunner at the elite rank, in a brute's build, plated in pale steel over a chest of their colour.
- **The rail shooter's drones join them** (Warlords of Mars' wasp and gnat, `groundforce/`), brought down to a side
  map's size: a swooper is a drone. A ground unit may now be drawn in the side map's CEL (`unitFigure(kind, { cel,
  span, palette })`: its lit and shaded bakes, its sensor eye the signal), at the span asked, in the bots' livery. A
  figure's `unit` words carry it (`cel`, `span`, `palette`). Unsaid, a unit is drawn as it was.
- **New skins on the foe shelf** (`foes/bot.js`): `skin: { bot }` stands a bot on two legs at the hero's height, made
  through the hero door as a dressed grunt is. `skin: { drone }` flies on wings at its span, its card drawn on the
  page with nothing minted. Each is checked against its class as any body is (a drone does not charge along a floor).
- **A helm may have one eye** (the helm's `visor: 'mono'`: one lens, bigger, centred, on an optional dark `track`). A
  **toy suit may wear a fixed gun** (`language.gun`: the arm cannon as the suit's own piece, which no buster swap puts
  away, a foe's; `cannon` stays the hero's buster). Unsaid, neither adds a byte.
- **Each bot is told apart by its shape, not its colour alone.** Its suit's pieces, its bulk (the suit's `mass`), its
  helm's shape and its hips (the brief, or a flared skirt) are its own. The patrol bot is the plain one: the brief and a
  round helm. The gunner is top-heavy, with big shoulders over a skirt like a gun's platform and a boxy, flat-topped
  helm. The rammer is swollen all over, with knee caps, a neck guard and a low, wide helm. The spring bot is slight and
  bare-armed, with knee caps for springs and a small domed helm.
- **Each fights in a pattern of its own** (a bot's or a drone's `pattern`: its class's move tuned and its gun; the stand
  step's `machinePattern`). The patrol bot fires a slow round ahead of it as it walks. The gunner fires bursts of
  three. The rammer braces long, then charges. The spring bot bounds high and slow. The bulldozer braces shorter and
  charges faster and further. The bunker lobs mortar rounds in pairs that burst where they land. The wasp weaves high
  and dives from far, and the gnat dives often, short and quick. The bot still plays the opening stage through them to
  the boss.
- Everything a foe does is dodgeable (side-map principle 39). A foe's gun can now wind up (`windup` in
  `worlds/controllable/combat-ranged.js`): each shot waits that long, and the foe's tell (a bot's lit eyes, `tell.js`)
  rises while it waits. A volley winds up once, then fires at its rate. On the side map every foe gun winds up
  (`FOE_WIND` in `side-map/cast.js`, unless the gun names its own), on top of its rounds already travelling slower
  than the hero runs. `dodgeFaults` measures the law against its `DODGE` numbers: rounds must travel (no hitscan),
  be slow enough, be wound up, and leave a gap between a volley's rounds. The opening stage's foes pass it.
- Astro Girl's cuts in the air no longer stall her. A new platform-rule word, `airCarry`
  (`worlds/controllable/rules-platform.js`), lets a swing in the air keep the drift she jumped or fell with, her air
  steering and any dash she is in; on the ground a cut still plants her feet. The saber's rule carries it
  (`feel/saber.js`), so her Fully Powered double jump (Crescent Cutter's spinning cut) carries her pace through the
  spin instead of resetting it.
- The opening stage now ends on a real boss. Bulwark becomes a mini boss: a room's new `mini` word
  (`side-map/zones.js`) holds one before the end. Its room shuts behind the hero, and its far doorway is a gate that
  stays a wall until the mini boss falls (a camera zone's `gate`, `side-map/play.js`; `worlds/controllable/sidemap.js`;
  drawn by `shutter-view.js`). The HUD's boss bar is the mini boss's while the hero is near it (`side-map/hud.js`,
  `mana-hud.js`). Past it, a terrace, a climb up a mast and a sky dock lead to the summit and the Drake, a robot
  dragon: a new worker-bot card (`workbots/` `drake`), crimson, built vertical-heavy with its weight in its feet,
  thighs and pelvis. It paces its half of the room and breathes fire in volleys of three aimed rounds with a gap
  between each (the rock throw's new `fire`, `count`, `gap`, `from` and `color` words, `worlds/controllable/foe.js`).
  The tell rises as it lifts its head (`tell.js`), so the breath obeys principle 39. A boss with `roll.fire: false`
  carries no gun.
- A side map's `start` is what its intro card says. The opening stage says "Mission Start" instead of its boss's name.
- The run and gun's level music is a new club mood, `heroic`: lo-fi techno with drive's build and drop. Its bass is
  held, root and fifth, and lighter, the kick is softer, and the melodic voices are worn by tape
  (`beats/club-score.js`, its `low` and `tape` words). It replaces the acid techno of `drive` on the opening stage.
- The book's foe pages no longer crash on a bot or drone foe (`gameworld/foe-cast.js`).
- The Drake is a longer fight: its health rises from 420 to 750, near twice Bulwark's (`gameworld/bosses.js`).
- Astro Girl's double jump (Crescent Cutter) is one an airtime. A wall she catches after it no longer gives it back;
  only the ground does. A platform rule's new word `airJumpsGround` keeps a wall's cling from refilling the air jumps
  (`worlds/controllable/rules-platform.js`); absent, a cling refills them as before.
- With the double jump, her Moonsault (the backflip jump after an air dash) is that one jump instead: it comes only
  before the double jump and spends it, so neither follows the other in one airtime (`worlds/controllable/saber-arts.js`).
  A Moonsault without the double jump plays as before.

### Hijack City: a bigger city of its kinds of place

- **`round`, a geocity word: a wider city played.** A neighbourhood evocation plays the eight neighbourhoods round its
  own, or with `round: 2` the twenty-four. Walk-ins its own neighbourhood cannot host stand on the played blocks nearest
  it.
- **Hijack City is played wide, not all downtown.** Downtown is evoked at the core's inland neighbourhood with `round:
  2`. It now spans the core's towers and square, the frame's slabs, the outskirts' houses and schools, the industrial
  edge with its works and the cemetery, down to the docks: 1080 × 780 m, where it was 701 × 325 m. Every walk-in asked
  for now stands, the aquarium and the zoo included, which a single neighbourhood had no room for. The inner city and
  the suburbs take `round: 2` too.
- **`junctions: 'road'`, a geocity word: the road wins at a crossing.** An east-west arterial's walks, median,
  streetcar row and bike lane were laid straight across every north-south carriageway, a raised strip up to 16 m wide
  that traffic bumped over. With the word, they are cut at the crossing street's kerbs, the box is paved, the corners
  stay walk and the traffic runs level. Hijack City takes it.
- **`ramps: 'diamond'`, a geocity word: highway ramps that land on a road.** A dock's ramps landed on the sidewalk,
  3–6 m from the road. All of them were exits, and some overlapped each other, ran through another deck or sat low over
  a side street. With the word, each land highway's crossing is an interchange: an off ramp before it and an on ramp
  after it on each side, the way the traffic runs. Each foot lands on a slip road paved to the crossing street. A ramp
  that would be too long, cross another street or deck below clearance, overlap another, or sit low over a side street
  is left out, and a new `ramps` law says how many were laid and why the rest were not. The shore highway keeps the
  port's ramp. Hijack City takes it.
- **`suburbs: 'geotown'`, a geocity word: suburbs in their town's words.** A played outskirts block's houses were all
  one plain gabled pair. With the word, each is one of the outskirts pattern's house types, built as a geotown builds
  it, with its own language, colour, storeys, porch and bay, and never its neighbour's type. Each type at each width and
  facing is built once and placed as a repeat, so the houses of a played city share a few dozen designs, and every
  house keeps its collider. The scene is lighter for it: Hijack's downtown goes from 57k to 50k faces, the inner city
  from 177k to 141k, and the suburbs from 98k to 78k. Hijack City takes it in all three districts.
- **A city played wide is walked all over.** Its crowd walked the evoked neighbourhood's own blocks alone, stacked on
  the few nearest its middle, so a city played two rings wide was empty past them. Played with `round: 2`, every played
  block whose sidewalk runs all round it is walked, its sixes spread over the city (the nearest its middle first, then
  each the farthest from those before), and it holds twice its crowd's most from the same rolled people. Hijack's
  downtown walks 96 people on 16 blocks from the parks to the towers, where it walked 48 on six.
- **A city played wide sends its jobs all over it.** A job's stops were drawn from the district's walked-in shops, and
  played with `round: 2` those stand along three of its streets. The bin round laid 6 of its 8 piles, and the bus
  route, the ambulance and fire calls, the courier run and the mail round laid none. Played wide, its shopfronts are its
  places as well, so every Jobsified job is laid again, its stops across the city, and the ambulance and fire calls
  with them (the wide city has their station). The errand proof holds each stop for its job's own hold (a fire's 3 s),
  where it held every one for 2 s.

### Hijack City: the open world disclosed as it is earned, a hero who moves like a person, the cube's own sky and fog

- **`unlocks`, a gameworld word: the open world disclosed as it is earned.** Each beat names the errand that opens it
  and what it opens: a phone app, a job, a shop or a faction (`unlocks: [{ after: 'pickup', open: ['jobsified',
  'respray'], from: 'Vince', says: '…' }]`). As that errand pays, its contact calls with the words, and what it opens
  appears. A gated app is off the phone, a gated job is off its app and cannot be taken, and a gated shop is off the
  map. Anything no beat names is open from the start; a world without `unlocks` plays as it did.
- **The map follows the play where a level has unlocks.** A job's stops are marked while it is taken, and where it is
  taken while it is open and untaken. A faction's contact and its turf are marked once the contact opens (it was marked
  from the first frame, though it could not be joined). The shops show once they are opened.
- **Hijack City opens in beats.** It starts with Vince and TaskFu's fares. After the pick-up comes Jobsified's plain
  rounds, the respray and the gun shop; after hot goods, the forger, the licensed jobs and the emergency calls; after
  the rush, the staffing app, CityLine 311 and the movers. Its map no longer marks every walk-in shop.
- **`foot`, a gameworld word: how the hero goes on foot.** `foot: 'person'` (or its numbers one by one) gives the hero a
  jog on the key, a sprint with Shift on the sprint's own clip, and a walk with Z. It takes a few steps to reach its
  pace and a few to stop, and its turn builds instead of snapping and widens as it speeds up. The platform rule gains
  the opt-in `turnRun`, `turnAccel` and `sprintClip`; a rule without them moves as it did.
- **Hijack City's hero moves like a person.** It jogs at 3.8 m/s where it used to run at 5.5 from the first frame, and
  sprints at 6.5 with Shift. The police catch a jogging hero, and a sprinting one gets away. `hijackCityWorld({ foot:
  false })` is the arcade run.
- **Both arms swing when a person runs.** A piloted hero's jog and sprint used to carry the right arm low at its side, as
  a fighter carries a sheathed blade, with only the left arm swinging. A hero on `foot` now runs on its gait as minted,
  both arms swinging with the stride. The word is the figure's `arms: 'swing'`, which `foot` sets on the hero it pilots.
  A figure without it, and a hero with a blade in hand, run as they did.
- **Hijack City's district takes its cube's own air and sky.** Where no locale, hill city or night names an air, it no
  longer lays a thin haze of its own over the cube's fog. Seen from over the district, that haze had washed the bay into
  a wall of sky: the frame law read 85 % of a vista as sky, against 31 % under the cube's fog. At street level the two
  read alike. A locale's air (Los Angeles's smog, Miami's sea haze, San Francisco's mist) and the night's are kept.
- **`crowd: 'none'`, a district's crowd word: its pavements empty.** No person is rolled and none walks, its cast
  alone on its pavements. Hijack City walks its city's own crowd (busy in the core and the frame, quiet in the
  outskirts); `hijackCityWorld({ crowd: 'none' })` keeps its pavements to its cast.
- **On `foot`, the cast moves as the hero does.** Its people (the dockers, the police, a taken car's drivers) walk under
  their walk's pace and jog over it, each gait on its own measured stride, where they played the library's walk at
  every pace and slid at a chase's speed. Its contacts are drawn whole at the play grade, not sampled to a crowd's.
- **Every web export's title warms its first level.** While the title is up, the play shell fetches the first level's
  page and the files it loads into the browser's cache, so Start plays from the cache instead of beginning a download.
  It was only a staged title's (`front.stage`), so Hijack City downloaded its whole level after Start. The cap
  (`WARM_MAX`, 30 MB) now counts the files as they cross the wire, compressed, where it counted them raw and refused a
  level of 15 MB compressed as 60. A browser that asks to save data warms nothing.
- **An exported game's title opens its first level ahead.** `export_game` asks its shell for `preload`: the first level
  is opened behind the title, hidden, and held there (the shell's `game-hold`, `level-contract.js` `MSG_HOLD`) so it
  downloads and builds its world while the title is up, a tag in the title's corner reading `loading the game · N%`,
  then `ready`. The title's music waits for the level to be shown, so it no longer plays through a long load, and Start
  reveals the level already built and hands it the run's settings, where it began the download after Start. A browser
  that asks to save data, and a staged title (`front.stage`), open nothing ahead; a level that has not shown in 90 s is
  given up and the title plays on.
- **A level no longer holds the page while it opens.** A land's grass, its drifts and its weeds were placed over the
  whole map in one task, about 50 s of it on Hijack City's map in a test browser, so the browser offered to close the
  page ("page unresponsive"), behind the title once it opened the level ahead. The field (`form-grass.js`) now passes
  the grid's cells with no cover near them before casting their dice, the same plants (a paved city has few), and is
  placed in slices of about 40 ms, the page given back between them by a message, which a hidden tab does not slow.
  A level is not called shown (`warmWatch`) while its land is still placing it (`__formReady`, now false until the land
  has drawn), up to a minute (`GAME_WARM.landMost`), so the title's music waits for the grass too. A stage's grass drawn
  as the form render's (`stage-grass.js`) places its field the same way. And where the browser compiles shaders in
  parallel, a game's are built before its first frame, where the first frame built every one at once (`scene-three.js`
  `__mojLoop`): the world steps from the start and only its drawing waits, up to 20 s, and the level is not called
  shown until a frame is drawn. Without parallel compile (a software GL's), the loop starts as it did.
- **Hijack City grows no grass field.** Its parks, medians and lawns are the land's material alone (`hijackCityWorld({
  grass })`, false by default; `true` grows it), read as a city's new word, `grass: false` (`geocity/metro.js`, read by
  `worlds/world-scene.js`, which asks the land read for none). The groundskeeping job's long grass is its own
  (`job-stops.js`) and stays, mown as before.
- **Vince is met across the district.** The hero starts at one end of the district's widest stretch between two shops,
  and Vince stands at the shop farthest from it: about 900 m away, a kilometre's drive, where he stood a short drive
  from the evoked corner. A geocity's `start: 'far'` and an errand's `meet: 'far'` place them; `hijackCityWorld({ vince:
  'near' })` keeps the old layout.
- **The radar and the map find the way.** A played city's map draws the route to where the guide points, along its
  streets (a mana-ui map's new `route` shape kind), on the radar and on the map opened with M. The goal says how far it
  is: on a pill on the radar's bezel and after its name on the map. Past the radar's edge it is held on the rim, pointing
  the way it lies, with north marked on the rim too. You are a larger arrow with a ring pinging out from it. Only the six
  cars nearest you are marked, where every parked car in the city buried the map. The radar is larger and sits clear of
  the health strip, and a zoomed map stops at the city's edge. Markers on any map were measured by the map's own box,
  so on the radar they shrank to specks; they now take the screen's size.
- **The hero's run covers ground.** On foot the hero jogs at 4.8 m/s and sprints at 7.5, from 3.8 and 6.5
  (`HIJACK_FOOT`). Its run and sprint step by the distance their clips actually travel (a platform rule's `gaitFit:
  'run'`, measured off the packed clips by `gaitFit`'s new `sprints` option), so the feet no longer slide ahead of the
  ground. Its arms swing short: a new `arms` motion axis (tight to loose) and the `compact` vibe word on it take an
  athletic jog's arm swing from about 61° to 42°, and its sprint's from 70° to 48°.
- **The hero's trousers are tapered.** It wears streetwear with the card's wide trousers cut tapered and eased
  (`language: { bottom: … }` over the style card); the streetwear card itself is unchanged.

### A humanoid export carries its maker's terms, not mojulo's

- **The avatar's terms are open.** A humanoid GLB export writes VRM's licence block (`VRMC_vrm.meta`,
  `scene-gltf.js` `VRM_META`). Before, it named `mojulo` as the author and wrote the format's strictest terms: personal
  non-profit use, no redistribution, no modification, credit required. That contradicted TERMS.md §5 and §6a, under
  which what a person makes is theirs and mojulo claims nothing in it. Now:
  - The author is "its creator", and anyone may use, change and pass on the file, commercially too, with no credit asked.
  - Violent use is allowed. The uses only a maker can grant (excessively sexual, political or religious, antisocial or
    hateful) are left for them to grant.
- **Import reads the old stamp as the maker's own.** `inspect.js` reads a file mojulo stamped with its old terms as its
  maker's own work (`licence.own`) and warns of nothing. A model made in mojulo, exported and brought back as a
  fighter's body, no longer reads "for its maker, not for sharing". Someone else's file with those terms still warns.
- **A stated licence replaces the file's.** An import's stated `licence` now replaces the licence the file carries;
  before, it merged with it, so the file's "no redistribution" outlived a stated one. The warnings are the stated
  licence's own.

### Warrior's Road II: the fighting rail themed, its arenas real places, its select in the round

- **A house game for the fighting rail.** `design_game({ quick: { goal: 'fight', house: 'warriors-road' } })` makes
  Warrior's Road II: the fight's own words (its roster, arenas, rounds) with the house's laid under them. The house
  brings its name, its look and its words, its two arenas in real places, the bodies of any fighter it rolls, and one
  light in every arena. It is the fighting rail's variant (`rails.js`, `mojulo-fighter` → `warriors-road`), so a pitch
  that asks for it, or for a realistic fighting game in real places, is laid on it. Its register is western
  (realistic faces, every body lit); naming another register is refused, with the reason.
- **Its fighters' bodies.** A fighter the house rolls from a sheet takes the realistic body with the jacked physique
  for a man, and the Saikyo body's female (every muscle drawn) under the realistic head for a woman. A fighter the
  person brings (one made with create_character) is drawn as they made it.
  - The woman's head is tuned down (0.91) and her neck carried thick into the traps (1.3), so she stands about 7.3
    heads tall as the men do (she stood 6.66, a big head on a thin neck over a heroic shoulder).
- **Two arenas in real places, a new kind of fight level.** `{ kind: 'place', place: 'casablanca' | 'rome' }`
  (`versus/versus-places.js`, a place a row) lays the fight on the geocube's side strip. The place's stage, built in
  3D, fills most of the picture: a set behind the lane and its paving under the fight. Behind it the place's backdrop
  is painted in layers for depth and texture, seen through the set's openings and over its top.
  - Casablanca: a whitewashed medina wall in bays of horseshoe arches over a dado of zellige, with stepped merlons and
    a tall gate under a frame of tile, on a marble esplanade. Through the arches: the Atlantic at noon, the beach and
    palms, and the great mosque's prayer hall and square minaret on the sea.
  - Rome: a travertine arcade of round arches, with pilasters, an entablature and a balustrade, over dark cobbles.
    Through it: the campagna in dry gold, umbrella pines and the Colosseum's broken oval.
  - Every face is painted under the place's cube, and the page adds no light.
- **Each place lit as a dark level is lit, and advanced light when asked.** Ebon Spirits' levels are lit by a mood's
  grade, the form render's finish (the tone curve and the bloom), the air with its motes, live fires and occlusion. A
  place now carries the same, as its `look` (`versus-places.js`), each part in words the World page already reads:
  - Casablanca: a warm frame, a little rich, its whitewash and sun blooming, salt hanging over the esplanade, and a
    torch on a bracket each side of the gate.
  - Rome: a film's frame warmed, its corners dark, the travertine glowing, dust hanging over the cobbles, and a brazier
    on its legs each side of the middle.
  - The fires flicker, throw embers and smoke, and light the wall they stand by. They light the painted set alone,
    never a fighter, so the fight stays fair.
  - A place level's `light` says how much: absent, the place's look at the page's tier (by the screen it is made for);
    `'advanced'`, all of it at the full tier (the maps, the occlusion and the bloom's whole chain at their size);
    `'plain'`, the painted strip alone with no live light; or `{ tier?, grade?, finish?, air?, fire?, occlusion? }`,
    each part the place's own unless said, `false` for none. Anything else is refused by name: a sun, a light of its
    own, a fire placed by hand.
  - A set may stand its own fires (`SIDE_SETS` `fires`), handed to the page as the strip's fire sources. A set
    without fires, and every strip without a set, is drawn byte for byte as before.
- **Each place's walls weathered as a stage's are.** A set's faces were one colour each; a set may now say its
  `weather` (`SIDE_SETS`), the three things that make the geocube's stage and town walls read real:
  - Cells: its upright walls cut into cells near the lane, so a wall's foot and its head are different corners (and
    the page's occlusion and contrast find them).
  - Grime by its causes, corner by corner (as the dungeon's walls, `era/dirt.js`): the damp rising at its foot, the
    rain's streaks hanging from its merlons or its cornice, the soot over its torches and braziers, and each bay's own
    lime or stone.
  - Its walls dressed with relief, as a town's are (`era/town-dress.js`): Casablanca's whitewash a lime render fallen
    away here and there to the ochre earth under it; Rome's travertine ashlar in courses over a rusticated base.
  - Its floor too (`weather.floor`): the paving's ground cut into cells on the slabs' own grid near the lane, the lane
    walked pale where the fighters stand, dust and damp gathered along the wall's foot, broad stains, ash round the
    braziers and under the torches. Casablanca's esplanade is marble slabs, each its own; Rome's floor is basalt setts
    in courses (the city's sampietrini) with sand in their joints, between its bands of travertine.
  - A set without weather, and every strip without a set, is drawn byte for byte as before. The training ground (a
    greybox) is untouched.
- **A fighter brought in from a file fights in its own body.** A body imported with `create_character({ from })` (a
  `model` row with its rigged .glb bound) is now a fighter, where the fight refused it before (`versus-character.js`).
  - It is measured off its own bones, as a made character is. It is drawn as it was made: its own normals, lit by the
    fight's one key like every body; its own image (its cut-outs kept, so lashes and hair cards stay cards); and its
    corners shared as an index, so a detailed body carries about a third of the bytes.
  - Its limbs are posed from the segment each hangs from (`versus-figure.js` `figureSegments(…, { swing: true })`). A
    rest that is not the fight's own (arms down at the sides) therefore never turns a forearm half round as it comes up
    to guard. A fighter made by mojulo is posed as before.
  - It fights with a tradition's moves, as any body that is not a hero does. Its hands stay open, since a file's
    fingers ride their hand.
  - The model reader (`scene/rig-import.js`) takes two new options. `indexed` shares corners. `maps` keeps the file's
    one image, with each corner's place on it.
  - Fix to the reader: a joint hung under no humanoid joint (a flat skeleton, which is how mojulo's own GLB export
    hangs its fingers and its folds) rides its own hand, if it is a finger, or else its nearest humanoid joint. It used
    to ride the hips, which tore a model's hands and elbows as soon as it moved.
- **A fighter's moves stand on its feet.** A key's hip drive used to slide both feet across the floor with the hips, lift a
  foot a few centimetres off it, or put the weight well outside the feet. Every grounded frame of a move is now stood
  where its rest stands (`versus-balance.js` `plantPose`, applied in `versus-compile.js`).
  - A foot down stays down: its leg is solved to reach it, the knee forward. A drive onto planted feet is a lunge.
  - The weight is kept over the feet. A kick's trunk leans against the kick first, then the hips go over the standing
    foot.
  - A long strike steps into its blow rather than lose its reach (`stepOf`): a two-footed lunge lifts its front foot and
    sets it down ahead; a kick slides its standing foot up under the drive. Every normal's reach is within about 1% of
    what it was, except rear-leg roundhouses, which gain 6 to 21% because their hips now really come over the front foot.
  - A move that travels (a slide, a rush) and an air move are drawn as before.
  - A knee keyed bent backwards is read bent forward as far, its foot where the key put it (`versus-rig.js` `limitPose`,
    `RIG_LIMITS.knee` from 0 where it allowed −10). The guard's rear knee is bent a little where it was locked back.
  - `poseBalance` / `moveBalance` read a pose's centre of mass, its base, its margin and its bends. A law test and a sweep of
    every family hold the library to them: no foot slides but a kick's slide-up, no knee bends back, and the weight
    never leaves the feet.
- **A fighter in 3D bends as its stick figure bends.** The round body used to put each hand and foot exactly on the
  stick's, but its shoulders and hips are not where the stick's are (the chest and hips turn, a hip joint sits below
  the pelvis, a model's limbs are its own length). So its limbs folded to reach: a jab's elbow stayed bent about 80°
  where the stick's was straight, a kick's knee about 50°. Now each limb bends as the stick's limb bends and points the
  same way from its own root (`versus-figure.js` `figurePose`).
  - A jab straightens and a kick extends, whatever the turn; the fist or the foot lands off the sim's by its root's
    offset (the hitboxes are the sim's, as they were).
  - A foot on the floor stands where the sim stands it, carried by its hip's offset at the stance's turn, so it never
    slides as the hips turn over it. A foot off the floor is laid by its leg's bend; a foot between, as high as it is.
  - A standing leg bends as the stick's through a kick or a straight too. As the hips turn over a planted foot, the
    foot turns on its ball as a fighter's does, the toe where it stood: a leg the turn leaves too long rises onto the
    ball, its heel up; one it leaves too short pivots, its heel swung out. The body rises or sinks only by what the foot
    cannot reach (a low sweep with its hips turned square sinks some 4 cm onto its leg).
  - A body whose legs are not the stick's length rises or sinks until its standing legs bend as the stick's do, and a
    foot its own length is turned until its toe is as high as the sim's (a model's long foot no longer goes through
    the floor in a crouch).
  - Every elbow and knee is within 4 degrees of the stick's on every frame of every family (a law test and the
    traditions sweep hold it), short of locking by a few degrees as the stick allows.
- **A kick on one leg stands as a fighter stands on one leg.**
  - A kick's trunk leans only away from its leg. A rear-leg round kick stands on the front foot, so the weight has to
    come forward: the hips now carry it there while the trunk leans back (20 to 30 degrees at contact, where the
    balance used to pitch it upright, `versus-balance.js` `plantPose`).
  - A thrust kick says `line` (the side kick, the chassé): its trunk leans away from the leg until the head, the hips
    and the heel stand within 20 degrees of one straight line (`versus-compile.js` `KICK_LINE`), where they stood at
    143 and 151 degrees. The head is kept toward the target.
  - A turning back kick joins the library (`back-kick`; taekwondo may swap it in). The back is turned, the trunk pitched
    over the standing leg, the heel driven out behind in a line at the foe. The hips come over the lead foot and past it
    as the body turns, so the foot it turns on stays within a few centimetres of where it stood.
  - A standing rear-leg kick is thrown as a switch kick (`versus-compile.js` `switchKick`), so the leg that kicks is
    the far one and the camera sees the front of the body behind it (the hips and the chest turn toward it). From
    either side of the screen the kicking leg is the far one and the standing leg the near one.
    - The keys are mirrored, front for rear.
    - Over the first frames of the startup, the hips settle over the front foot and the rear foot steps up behind it.
      It steps only as far as keeps the hips where they stood, so the front leg's kick lands where the rear leg's did,
      with the same reach and the same near edge.
    - The step costs no frames: the kick keeps its frame data. Frames are added only when a kick is too short to hold
      the step.
    - Coming home, the kicking foot comes down in front, the rear foot steps back over three frames added to the
      recovery, and the hips settle between the feet.
    - A foot is down on every frame.
    - A spinning kick, which turns its back, is thrown as before; a family may say `switch: false`.
  - Taekwondo's side kick drives the hips over the standing foot at contact (`hip`), so the heel lands past the cut
    kick's toe: 1189 mm where it reached 1029, the style's longest kick short of a spin, at 8 frames where it was 7 (the
    reach tax's frame). It hits with the heel, a foot's length behind where a toe kick lands, and stood short of the cut
    kick it should outreach.
  - The sim's boxes see a turned body as the side sees it (`versus-rig.js` `seenJoints`): a spin shortens a joint's
    reach before or behind the hips by the turn's cosine, so the back kick's heel lands in front. A spinning move's
    boxes are narrower mid-turn than they were; at contact (360 degrees) they are as before.
- **One light for every fighter, in every arena.** A house game is `fair`: no arena carries a sun of its own (the
  greybox training ground included), so its bodies are lit by the fight's one key the same way in Casablanca, in Rome
  and in training. A game without a house lights its bodies as it did.
- **The side strip's new words** (`era/geocube-side.js`; a strip that names none is drawn byte for byte as before):
  - Two sceneries: `corniche` (the open ocean with no islands, a beach, palms) and `campagna` (a re-key: the hills in
    dry gold, umbrella pines).
  - Two groves to draw them: a palm and an umbrella pine.
  - A set, `side.set: 'medina' | 'piazza'` (`SIDE_SETS`, a set a row): the place's stage in 3D at its true size,
    between the lane and the land, with its floor's paving.
  - A far landmark, `side.landmark: { kind: 'minaret' | 'amphitheatre', at? }` (`SIDE_LANDMARKS`, a landmark a row),
    drawn flat in the strip's shapes at a far row's depth and in its air.
  - `side.fore: false`, which lays no foreground, for a camera that stands nearer the lane than the side camera.
- **A fight with arenas now shows its fighters at character select.**
  - The two picks stand in an arena in 3D, under the fight's own light. Each stands at the middle of its half and is
    taller than half the screen, as a fighting game's select shows them.
  - Each has a name plate under its feet. The roster is a row of tiles along the foot, and the bodies change as the
    cursor moves.
  - Stage select shows each arena the same way, with the picks standing in it.
  - A face-off (the two names, with VS between them) holds for a moment, then the fight starts in the same arena with
    no second load.
  - A game with no arenas keeps its flat select.
- **A fight game's skin, words and roll.**
  - A fight game may carry its own skin and words: its sides' colours, its accent, and what its screens say. A house
    game carries its house's; the title shows its tagline under the name.
  - Its credits (the world's derived roll, and its fighters starring) are on the game row as `front.credits`. The
    title shows them a line at a time along the foot, and `export_game` writes them beside the page as
    `credits.json`.
- **An exported fight plays on its own.** `export_game` used to write a fight with arenas as one `game.html` whose arenas
  were the dashboard's pages, so the folder sat at its title with no arena behind it. Each arena is now baked beside the
  game under `levels/` (its fighters' bodies carried in it) and the fight frames it there, so the folder plays from
  file:// with no server. An arena the store has lost is left out and named in the answer's `skipped`.
  - A frame the browser refuses the gamepad (an arena opened from file://) plays on the keys; the refusal used to stop
    the fight at GET READY.
- **A place's floor has no court lines.** The esplanade and the cobbles used to rule a band of tile or travertine every
  few slabs both ways, so a line ran along the lane under the fighters and others crossed the fight toward the camera,
  as a court's markings do (a centre line is the training room's alone). A floor now draws one border along its wall's
  foot (`SIDE_SETS` `border`: Casablanca's zellige, Rome's travertine gutter) and nothing across the fight
  (`era/geocube-side.js` `paving`), and Casablanca's marble is laid by its dress in a running bond, each slab its own
  tone, where it was a ruled grid of squares.
- **The house's own fighter: June Lee.** The rail brings a fighter of its own (`warriors-road.js` `fighters`), first in a
  game whose person names no roster, the genre's seats rolled after her; a roster the person names is theirs whole.
  - June Lee is taekwondo at the genre's middle, where a fast, light kicker would be quick and fragile: the
    all-rounder's 1000 health and walk, every normal's damage the genre's (30, 60, 90).
  - Her lights are slower than a boxer's jab and reach further (the cut kick, 6 frames, 1131 mm on her). Her side kick
    is her best button, the longest mid poke, and it shoves on block (`push` 260) to set her back at her range. The axe
    kick is her overhead.
  - Her low poke is short, her weakness up close. Her answer to a jump is the all-rounder's rising special.
  - She is rolled from a sheet into a character in the house's female body, as any woman the house rolls.
- **The house woman's legs are a fighter's.** Her calves come to the man's share of her height, 28% round where they
  stood at 22%, and her thighs a little fuller (`tune` `thigh` 1.12, `calf` 1.3). A thigh past that balloons into a
  barrel ending over the knee (the body-study sheet at 1.45).
- **Arms clear a bust.** Each fighter's chest is measured off its own body at rest: how far the trunk stands before the
  pelvis → neck line in the chest's band (`versus-character.js` `chestFront`, carried on the body as `chest`). Where
  the chest stands deeper than the round figure's trunk, the trunk's front grows to it from under the bust up
  (`versus-figure.js` `FIG_CHEST`). A forearm crossing it is carried out across the plane, or the chest turned, until
  its line stands a forearm's half-depth before the chest.
  - June Lee's chest stands 195 mm before her spine (11.6% of her height), where Ray's and Kenneth's stand 173 mm
    (9.4%). Her guard's rear forearm lay in her bust, and is carried 105 mm further forward.
  - The men's forearms ride 38 mm further forward too: their line had lain at their chest's surface.
  - A body with no measure, or one whose chest the trunk already keeps, is posed as before, to the bit.
- **Portraits on character select.** Each roster tile shows the fighter's head in place of its initials, on the tile's
  own colour.
  - The select's arena draws each portrait once, one fighter at a time (`versus-arena.client.js` `PORTRAIT`): the
    fighter stands in its guard, its head seen from a front three-quarter under the select's light, alone (the arena
    put out of sight, no sky, no fog). It is drawn into a target of its own, once the fighter's skin has loaded (a map not yet loaded draws nothing where its
    cut-outs are kept). Its arms are let down for the picture, so a guard held up at the face (a peekaboo) leaves the
    face clear.
  - The arena sends each portrait back to the game page as a picture (`VERSUS_PORTRAIT`). The game keeps it for its
    life and darkens the tile's foot under the name.
  - A fighter with no body of its own, or one not yet drawn, keeps its initials.
- **Open seats on the select.** A versus game's `slots` says how many fighters its select keeps a tile for: its
  roster's, then an open seat for each fighter still to come. An open seat is a dashed tile with a question mark and
  SOON under it, drawn and never picked; the cursor walks the roster alone. With no `slots`, or a count the roster
  already fills, the page is as before. Warrior's Road II keeps five: June Lee, Ray, Kenneth, Kylie and Mayor.
- **Kylie, a drill sergeant: the charge archetype and military combatives.** The fourth fighter is an imported model
  played by two new words:
  - The `charge` archetype (`versus-solver.js`): a charged shot (`boom`, back held, then forward) and a charged flip kick
    (`flash`, down held, then up). She sits back holding down-back and answers every jump.
    - The anti-air law now reads a special's own `rps`, not its id. A charged reversal answers jumps as a dragon punch
      does, so her stand.H stays her own kick.
  - The `combatives` tradition (`versus-traditions.js`): the peekaboo guard, both fists at the cheekbones and the chin tucked, standing square.
    - Its moves are straight punches thrown from the guard: the peek jab (fast, +1 on block) and the cross.
    - The push kick (a teep that drives the foe back), the leg kick, the sweep, and an elbow and a flying knee in the air.
    - The rear fist stays at the head through her punches.
- **The fight camera comes in close.** The fighters' feet now sit near the foot of the picture, with little floor
  between the lens and the lane (`versus-arena.client.js` `FIGHT_FRAME`):
  - The camera comes in to 4.6 m, from 5.8 m.
  - It aims so the lane's floor sits 86% of the way down the picture.
  - It lifts after a jump, so a body high in the air stays in the picture.
- **Mayor, a Mexican-style boxer: the rushdown archetype and `mexican-boxing`.** The fifth fighter is an imported model:
  - The `mexican-boxing` tradition (`versus-traditions.js`): a high, tight guard walked forward, leaning in and squarer than the out-boxer's, with the head rolling under (the rhythm's rock over its bounce). Its normals:
    - Standing: the jab, the liver hook (a dip to the lead side, then the lead hand hooked into the body) and an uppercut to the chin (the knees drive it up; it stops at the eyes).
    - Crouching: the crouch jab, the shovel hook and the crouch uppercut. In the air: the overhand and the superman punch.
  - With rushdown he walks forward at 60 and takes the rising uppercut reversal, a punch rush, the leaping overhead and the flurry super.
  - **His footwork.** Both knees are soft and the rear heel is up on the ball of the foot. The weight goes from one foot onto the other; it is never only the hips sliding.
    - The jab is a step-in: the lead foot slides forward as the hand lands, 5 frames.
    - The liver hook dips onto the lead knee as the lead heel turns out.
    - The uppercut sits on the rear knee, then drives up off the rear toes onto the lead leg.
  - A family that says `glide` slides its step along the floor instead of lifting the foot (`versus-compile.js`), so
    the weight is never left on one foot while the other moves.
- **A tradition that throws no kicks throws no kicking special** (`versus-solver.js`). A kicking special is swapped for
  one with the same rock-paper-scissors role and motion thrown with the hands, and the notes say so: rushdown's
  spinning kick becomes the rush for a boxer. With no such special, the kick is kept and said.
- **The brawl's default street has margin** (`quick.js` `BRAWL_STREET`). The brawl's fighters run on the versus moves,
  and the default street was won by one basic player with 2 of 3 falls: turning the guard's rear shin by 10° alone lost
  it. Its boss now stands at 800 of a fighter's 1000, so the street is won with falls to spare, with the old guard
  stance or the new one. The hard street (a full-strength boss) is still lost by one player and won by two.

### Her brow's corner into her forehead (realistic laws 23)

- From 3/4 a realistic woman's far edge read as an L: the tissue beside her eye and her brow's outer end stood ~10 mm
  proud of her forehead's side, which turned back within 2 cm above them. Measured on several faces, every ancestry had it.
- Realistic laws 23 lays a temple fill on her (head-relational.js `temple`): a soft mass from just above the brow's outer
  end, up and in to the forehead's side, so the far edge climbs from the eye to the forehead in one slope. Her profile is
  unchanged; his head is unchanged (his forehead already holds out over his brow).
- A hero minted before keeps the laws it was stamped with; a hero moved to 23 (`physique.laws`, or `headLaws` on the
  lofted body) wears the fill, and its face's fit is solved again for it.

### A kart race's chase camera stands behind the kart, not in the driver's helmet

A quick race of `racers` was followed from behind at 5.2 m, but every follow camera is drawn 3 m nearer its look point
unless it says otherwise, so the racer's eye stood a couple of metres off the look point, and the driver's helmet filled
the screen. The racer's chase now stands where its numbers put it (`standOff: 0`, as a runner's course camera does): the
kart sits low in the frame with the road ahead.

- **A driven pilot scraping a barrier keeps its chase.** A car's chase looks ahead of the machine, so one run up
  against a barrier has its look point past it, and the wall pull-in met the barrier on the line back and threw the eye
  forward. On a page whose pilot drives, what stands between the look point and the body no longer pulls the eye in, as
  it already did not for an aimed shot. A page on foot is as it was.

### Lipstick, and a bare shoulder under the muscle shirt

- A skin's `lipstick` (dermal-map.js): a hex, or `{ colour, amount, gloss }`, painted over the lips' own colour and
  glossed as it says. Absent, the lips are as the skin makes them.
- The muscle shirt closes the shoulder's top in a dome (musculature/passes.js `densify`). The dome's own bands had no
  paint, so they fell back to the part's group, and a tank's bare shoulder came out capped in the top's cloth. Each dome
  band now wears its end band's paint. An unpainted part is unchanged.

### The pixel lens: a game in the pixel look a pixel-art player would call right

A gameworld's `style.pixel` drew the World page at a fraction of its size and blew it up unsmoothed: blocky, but with
every colour the renderer made, no outline, and a pixel size that followed the window. Its object form,
`style.pixel: { lines?, colors?, palette?, outline?, snap? }` (`{}` takes every default), is a lens over the same game,
which plays as before.

- **320×180, every pixel the same size.** The frame is drawn at about `lines` tall (180 by default) and scaled up by a
  whole number, so each drawn pixel is the same block of screen pixels at any window size.
- **One fixed palette, 32 colours by default.** The lens reads what the level draws once it has drawn something, again
  a moment later, and then holds it. The set and the characters are read apart, as the old consoles kept background
  and sprite palettes: the set draws in its own colours, a character in its own and the set's, so a hero keeps its
  colours and the set never takes them. `palette: 'world'` draws in the world's `style.palette` instead (the color
  theorist's ramps, written into the recipe), and a list of colours is used as given. Colours are matched by eye
  (OKLab), with no dithering.
- **Fine textures read as their colour.** The scene is drawn at twice the lens's size and each drawn pixel is the mean
  of its four, so grass, gravel and asphalt no longer break into a speckle of every texel they alias to.
- **Characters outlined, the set not.** A one-pixel outline in the palette's darkest colour runs round every body, so
  the hero and the foes read on busy ground.
- **The camera moves in whole pixels**, so the level does not shimmer as it scrolls.
- `true` and `2` to `8` keep their old meaning and their bytes. Side-map and metroidvania levels now carry the world's
  `style.pixel` (either form), as every other level did; they had dropped it.
- `pick_palette` answers a `32bit` pixel palette (61 colours) beside `8bit` and `16bit`, and the colour key has a
  32-colour pick of its own.

### The pixelizer paints at 32bit: 61 colors per raster

The `32bit` register (61 colors plus transparent per sprite or tile) was already a budget in the cutscene resolver, the
sprite-sheet baker and quantizer; the pixel-map core itself knew only `8bit` (3) and `16bit` (15), so a 32bit sheet
could be baked but not placed in a tile map, a game skin or a screen.

- **One register table and one cell alphabet.** `pixelizer.js` now carries the same table as `cutscene.js` and reads
  cell chars through the alphabet the quantizer writes: `1`-`9`, `a`-`z`, `A`-`Z` name palette entries 1 to 61. Sprites
  and tile banks share the budget, and validation names `8bit/16bit/32bit`.
- **Nothing already drawn moves.** The alphabet's first 15 chars are the hex digits the lower tiers always read, so
  every 8bit and 16bit screen paints the same bytes, and a 16bit screen relabelled 32bit paints the same bytes too.
  An uppercase `A`-`F` in a lower tier, which hex read as 10-15, now names 36-41 and is refused as over budget, as the
  cutscene resolver already did; nothing shipped used it.

### Steel Serpents' spotter: a fast reaction in bullet time when a guard sees you up close

- **The reflex** (`worlds/controllable/alarm.js` `rule.alarm.reflex: { near?: 6, hold?: 3 }`): a guard that glimpses the
  intruder within `near` metres while the garrison is calm raises nothing yet. The world clock's `spotted` moment fires
  (world-clock.js: the world near still, the camera and the player's hands on real time) and the player has `hold` real
  seconds to put that guard down: a dart, a takedown, the fists. Down in time, nothing is raised and the clock eases back
  (`alarm:reflex-cut`); the seconds out, the guard saw the intruder plainly: THREAT DETECTED and its call begun at once.
  The window is timed on the clock's own real seconds. The bus hears `alarm:reflex` as it opens. Absent, an alarm is as
  it was.
- **A stealth level's reflex** (`levels.<id>.infiltration.alarm.reflex: true | { near?, hold? }`): its guards carry it,
  and the level lays the reflex's moment on its world clock beside the game's own (`infiltration-level.js` `REFLEX_MOMENT`:
  0.15 of real speed for the window, cold and drained, the edges closing in, the channels split) and the alarm's sting on
  its sound sheet as the window opens. Not a preset a game names in its own `tempo`: only the alarm fires it.
- **Shown** (`alarm-view.js`): SPOTTED in a cold white at the top, its bar draining over the window, the seconds left to
  put him down, a pale edge, and a mark over the guard who saw you.
- **Steel Serpents**: every chapter with guards turns the reflex on.
- A geocube level carries the world clock (`tempo` among the geocube kind's keys): a stealth level laid on a site, the
  cliff yard's, slows for its reflex as a building's does.

### 1129-rc becomes the 3.3.0 release candidate

- **The next release is 3.3.0, not a patch:** the work since 3.2.0 adds games, words and stored rows that render
  differently. The plugin's CLI shape is first released with it (`plugin-cli.mjs` `MIN_VERSION` 3.3.0, was 3.2.1),
  and the README's demos say they were made with 3.3.0.
- **A 3.3.0 release summary is drafted** (`changelog/release-3.3.0.draft.md`, read by no tool and not shipped), with
  the release-day checklist: the detailed log to move to a new `CHANGELOG-3.3.md`, the version pins, the plugin
  agents' release lists (`NEW_SINCE_RELEASE` names `pixelizer_asset_painter`, the one tool new since 3.2.0; the
  others are empty), the plugin lock after `npm publish`, the plugin's CLI shape
  on `claude-marketplace`, and the published install to measure, which 3.2.0 never was.
- **Checked on 1129-rc as it stands:** the published manifests agree on 3.2.0 (`check-plugin-version --since
  v3.2.0`), the plugin's generated agents and skills are current (`plugin-agents --check`), and the cold-install gate
  passes on the branch (`npm run smoke:tarball`, machine gate only: core and dashboard tarballs 22 MB each, 69 MB and
  83 MB unpacked, 335 MB of node_modules).

### Fallen Angel's rail: a two-level game, a gothic town at night and then the cathedral

- **The stylish rail's starter is a two-level game.** A Fallen Angel pitch laid with no level now lays level 1, a gothic
  old town at night walked down its main street into its square, and level 2, the cathedral, entered by the church door
  on the square (`links: [{ from: 'town', to: 'cathedral', kind: 'gate' }]`, `start: 'town'`). A pitch whose words name
  another building plan (the citadel, the catacombs, a tower…) gets the town first, then that plan.
- **Level 1 is a full action level fought down the town.** Its cast: a ravager in a duel at the street's head; a
  melee in the market street, in three waves (zombies, then fiends among them, then a hulk with fiends); and the
  warden on the square, a boss behind fiends and archers. It plays as a wave gauntlet whose arenas wake in walk
  order, and the church door at the walk's end is the gate to the cathedral. Its infernal kin are beasts of the pit,
  not people: the fiend a hellhound (a wolf grown dire and burning, horned), the hulk a hell-boar (horned, plated, a
  spined tail), the warden a winged bull of the pit, crowned, that breathes fire; one brood, its ornaments in flame.
- **`gothic-town`, a geotown pattern and an arch style.** A northern gothic old town: timbered and stone town houses
  built to the walk under steep slate, in soot, ochre and oxblood, lanterns on cast-iron posts, setts from wall to
  wall. Its market street is about 19 m wall to wall, wide enough for a melee, and its square has no fountain, so a boss
  has the middle; lanterns of its own stand round the square and at the church door. It is tight, as a European old town
  is. Its blocks are shallow and its houses deep, so each back is a paved court a few metres deep behind stone walls,
  with no lawn, tree or shed (a pattern's new `courts`). It has no cars (`carless`), and no hydrants, bins, bike rings,
  post boxes or street-name signs (`furniture.modern: false`), only its lanterns. Its neighbourhood `street-and-square` lines the main street with
  shops on both sides and runs it into the church square (`geotown/pattern.js`, `era/arch-style.js`).
- **A geotown walked down its main street (`route: 'main'`) is one path.** The walk follows the first main street into
  the square and ends at the church door (`geotown/route.js`); a gameworld's geotown level that names it exits there.
  The walk is shut in, so the level is the path and nothing beside it. A barricade of carts, crates and barrels stands
  behind the start, past the square and across every street that opens off the walk, and a railing on a stone kerb runs
  round the square except where it opens to the street. Each one is a collider (`mainClosures`). A town not walked so
  draws none.
- **Fights on a town level (`goal.tasks` with `at: head | street | square`).** A geotown level that walks its main street
  lays its fights at the street's head, along the street and on the square (the square's place takes the street before it,
  wall to wall). Each place is sealed off the street like a
  room's doors, and each fight is held to the same laws as a building's (`gameworld/town-places.js`).
- **A town read in gen-7 at night is baked under the moon and its lamps.** Before, the form render's buildings were baked
  only by day, and a night town fell back to its paint. Now each street light (a lantern's glass, or a lamp's head)
  bakes a warm pool into the walls and the setts, by a room lamp's falloff, its shadow tested against the buildings.
  The moon lights the rest of the paint, read as its albedo, and the lamps' glass glows. A square's setts are laid in
  3 m cells at night so its pools show. The page lights the relief
  near the eye from the nearest lamps (`form/sun-light.js` `lamps` and `albedo`, `geotown/scene.js` `NIGHT_LAMP`).
  Day towns, and towns not read in gen-7, are byte for byte as they were.
- **The stylish rail's Halo Meter fills faster and lasts longer.** The meter a Fallen Angel pitch lays
  (`styleMeter: 'auto'`) now holds four stocks, takes 10 for a blow landed and 14 for a hit taken, and drains 0.3 stocks
  a second while transformed (`STYLISH_HALO`, `gameworld/style-meter.js`). The hero transforms after about 30 blows,
  where it took 50, and stays transformed 10 s on three stocks and about 13 s on a full gauge, where it was 7.5 s. A world
  that writes its own meter keeps the runtime's defaults under its own numbers.
- **A run pitched into the charge (`pitch`, a motion axis; the vibe word `driven`).** A hero's motion takes a new axis,
  from upright to driven: how far the trunk leans into the run. At 1 an energetic jog's 14° doubles to 28° and the
  sprint's 22° becomes 26°; the walk is its own (`gameworld/hero-vibe.js`). Lucien's run in Fallen Angel's first build
  leaned about 28° (its clip measured off that build's page), where a vibe could give at most 14°: his motion now reads
  `driven` (the worked example, `docs/examples/fallen-angel`). A hero that does not say it is as it was.
- **Fallen Angel moves at nine tenths.** The feel card's ground is walk 1.98, run 6.3 and sprint 8.55 m/s, where it was
  2.2, 7 and 9.5 (`gameworld/feel/cards.js`); the strings, the jump and the air are unchanged.
- **Fallen Angel's camera indoors is its camera outdoors.** A card's view can say `tall: false`: its orbit chase is never
  lifted by a building's tall room (`gameworld/levels.js`, as a shoulder card's already was not), so the cathedral's
  nave is played from the town's distance and height, not stood back 1.55× and 2.6 m higher. Fallen Angel's says it;
  every other card's chase is as it was.

### The pixelizer asset painter: pixel assets painted cell by cell, worn by pixelizer games

Sprites, tiles and their animation frames, painted cell by cell by the person in the dashboard or by the agent in
words, and placed into the tiles a pixelizer game wears. No renders are involved, so this is the frame path an agent
can take on its own: keyframe animation and sprite sheets paint through an image worker, and a baked sheet now comes
here to be repaired. [docs/pixelizer-asset-painter.md](../docs/pixelizer-asset-painter.md).

- **A pixel asset is its own recipe** (`kind: 'pixelizer-asset'`, `pixelizer/asset-painter.js`): one register, one
  size (to 64×64), one palette shared by every frame, named frames of cells, and clips that play them. The cells are
  paint-by-numbers rows (`.` empty, `1` the first colour, through the register's budget), so the same asset reads the
  same to a person and an agent. Paint ops (set, fill, line, rect, rows, mirror, shift, swap, palette, frames, clips)
  are pure: the same asset and ops give the same cells and the same SVG bytes. It is an illustration; its face is its
  sprite sheet, and `/api/sketches/<ref>/svg?loupe=<frame>` draws one frame as the paint-by-numbers loupe (big cells,
  each with its number, the grid and the legend).
- **Clips are the pixelizer's own animation**: a clip resolves to a pixel-map whose one placement steps its sprite
  track, so it plays as a game plays it.
- **Pixelizer games wear art in slots** (`pixelizer/game-art.js`): a slot is one tile of the game's skin (brickster's
  blocks, wall and ghost; the match-3's gems, lines, Athanors and the Stone), fixed in size, coloured within the game's
  register. A game's `art` is laid over its tile bank in the served shell and the export; a game without art emits
  exactly the bytes it did.
- **Animated tiles**: a clip placed in a slot plays in the game. The slot carries its frames and fps, and only then
  does the shell add a clock that steps the tile and redraws what wears it (brickster's canvas, the match-3's cells);
  still art adds no clock.
- **`pixelizer_asset_painter`**, a new listed tool in the game pack: create (blank, from rows, from a game's tile,
  from a baked sprite sheet, a copy), paint (ops), read (the rows with rulers and the URLs that draw them), slots (a
  game's tiles) and place (a frame or a clip into a slot, copied with where it came from; `clear` gives the tile
  back; `sync: true` re-copies a repainted asset into every slot it was placed in). Every
  paint and place keeps the overwritten recipe as a revision. A routing card (`pixel-asset-painter`), a GAME row in the
  routing index, and the pixel-art and keyframe-animation cards point the no-worker path here. The Claude plugin's
  subagents leave it out until the release that raises the plugin's version (`NEW_SINCE_RELEASE` in
  `scripts/plugin-agents.mjs`, emptied at that release): the released server they call does not list it yet. The tools/list payload
  pin and the studio orientation ceiling grow for it.
- **The painter in the dashboard** (`/pixelizer-asset-painter`): a zoomed box where every cell is a thing to click,
  numbers on the cells, number keys for colours, pencil, eraser, fill and pick, flips and nudges, undo, frames with an
  onion skin and playback, text mode for the rows (to hand to an agent or take from one), Place a frame or a clip
  into a game's tile, Sync to games, and the sheet as an exact-pixel PNG with its layout JSON
  (`/api/sketches/<ref>/png`, `?layout=1`). The home's Media mode has a Pixels door, and the UI map names the page. It opens from a pixel asset's or a pixelizer game's sketch page. It is the one dashboard page beside settings
  and the pose lab that writes, named in the view-only test's exemptions; it writes through the same handler as the
  tool.

### Philosopher's Stone HD: a high-fidelity match-3 rail

The Philosopher's Stone match-3 is lifted from its pixel page onto a World page: the same reducer is the referee, and
each reagent is a faceted mineral under the live crystal shader, on a lit slab. It has a rail of its own among the game
types, at a pixel size (the cabinet and its saga) and a quick size (the board in full light). Light past white, juice, the
laboratory room and the saga's map on the World page are still to come; entries land here as they are built.

- **Four minerals join the crystal library** (`polygonizer/crystal-optics.js`): citrine (quartz, iron-yellow), emerald
  and aquamarine (beryl, the new hexagonal `6/mmm` point group in `rock-minerals.js`), and cinnabar (trigonal, index
  near 3). Each has its own dispersion, its absorption bands for o and e, and its natural habit (beryl's six-sided
  prism, cinnabar's rhomb).
- **Match-3 sets** (`match3/sets.js`): `alchemy` (the default; the old game's six reagents read as minerals) and
  `jeweller`, or a set written out stone by stone (`{ gem, cut?, pose?, glow? }`). Each reagent keeps its own habit
  under `cut: 'natural'`, so shape alone tells the stones apart.
- **The board on a World page** (`match3/match3-stage.js`, `match3.client.js`, the `match3` scene channel). A stage
  manifest carries `match3: { mode, level?, saga?, reach?, seed?, set, kit }`.
  - Modes: a saga level (its goal in its moves, up to three stars), the timed trial to a level, or free play.
  - Each stone kind is one instanced mesh under the crystal patch, which is now shared (`cryPatchSource` in
    `scene/channels/crystal.js`; the crystal channel's bytes are unchanged).
  - Beats are drawn as the core plays them: a swap, its pops, the falls and a reshuffle. Line and area specials glow
    and carry their marks.
  - Played by tap and drag, the arrows, Space and Enter, under a score, moves and stars HUD.
  - Hosted in the play shell like any arena: ready, init, and an outcome envelope that names the contract version.
  - A stone rests at its own turn and turns only while it moves (a quarter turn a swap, a little a cell it falls); the
    camera and the pick hold still, so a board at rest draws the same frame after frame.
  - The beats keep the pixel cabinet's tuning (`pixelizer/philosophers-stone-shell.js`): a 200 ms swap slide and a beat
    after it, a 300 ms pop, and every fall in the same 380 ms on its curve, landing with a little bounce. The board's
    clock is the page's frame clock read in milliseconds, a frame's step held to a tenth of a second, so a beat and
    the trial's fire run in real seconds at any frame rate (pinned by a live test that stamps each frame a sixtieth
    of a second). Only a stone that moves is animated: a swapped one turns about its c axis (a half turn) and tumbles
    across its path, upright again as it lands; a falling one drops square and, once down, rocks on its seat, each rock
    smaller, and settles. The rest of the board holds still.
  - `menu: true` (standalone): a title menu of the three modes, the saga, free play and the Alchemist's Trial as the
    pixel cabinet plays it (against the clock until the fire goes out; the fire burns as a gauge under the goal and, as
    the cabinet's clock does, is unlit until the player's first touch and held while a chain plays; its flame burns in the
    cabinet's three stages, hale above half, waning to a quarter, dying below it). Each run a move dissolves
    feeds the fire, a second for the first and more down a chain, never past the level's cap (a rule the cabinet does
    not have: there only crossing the target relights it). A menu button and Esc return to it. The board's
    data carries every reagent's stone, so a saga level of six reagents after one of five (and free play) draws them all.
  - The stones are lit as in a jeweller's light box: the crystal patch takes an optional `up` that turns its studio's
    softbox (`cryPatchSource({ up })`, absent not a byte), and the board faces it behind and above the slab, so a stone
    seen face on looks through itself into the light. Citrine and sapphire carry a little glow in both sets.
  - Standalone, it plays the pixel cabinet's own sound (the theme and the foley, the beats kernel inlined), begun on the
    first press; a sound button and M mute it. Hosted, the shell owns the sound.
- **A quick goal, `match3`** (`design_game({ quick: { goal: 'match3', mode?, level?, saga?, reach?, set?, kit? } })`): one
  level, the slab as a stage, played in the shell. Its card is `gameworld-quick-match3`. A saga's level is the saga
  map's own, so it matches the pixel cabinet's.
- **The Philosopher's Stone rail** (`gameworld/rails.js`) takes the match-3 genre, the `match3` quick goal and the two
  pixel games (`philosophers-stone`, `stone-saga`) from the Puzzle rail, which keeps the boulders and the falling blocks.
  A `match3-board` routing card and a routing fixture row send a lit 3D match-3 ask to the quick goal; `arcade-board`
  and the match-3 hand-off now name it too.
- **The same stones on every CPU.** A crystal's cut, its colour and a stone's pose take their sines, cosines, arctangents
  and exponentials from `util/dmath.js` (`polygonizer/crystal-optics.js`, `match3/match3-stage.js`), where V8's Math
  rounds otherwise on arm64: the board's bytes on macOS are Linux's. On x64 dmath is V8's Math bit for bit, so no pin
  moved.

### Steel Serpents' opening: the game starts on the boat in the dock, briefed in a cinematic

- Hidden Jericho no longer opens with the supply boat at sea, a chapter of walking with nothing to meet. The game starts
  in the hangar dock, on the boat already tied up in the sea pen, and its opening is the mission's briefing: a cinematic
  of the ship in the covered pen and the guards on the head quay, then Chandler and Coral going over the mission (test
  the base's security, non-lethal, the keycard from the package and Krait's orders for the three research terminals,
  the cliff stair to reach unseen). The radio call that said the same after it is gone, and the chapter's lessons begin
  on its first task.
- The game is called Steel Serpents (its title cards, its shell and its credits; its id, which seeds its levels and its
  score, is kept).
- The briefing is short, a radio call as the arrival's cinematic ends (the game held, the two on the line: Coral in,
  Chandler's word, through unseen and nobody hurt), and the rest is said as it is played:
  the hangar dock's radio lines over the play, never holding it (the stair, how a guard sees, the crouch, the dart and
  the takedown, the reflex, the alarm's turns), and the keycard's orders from Krait at the card reader.
- The score: subtle and military, with little bass. A light cast (viola under it, clarinet and soft horn leading,
  violin pads; no contrabass, harp or celesta), the stealth chapters and the menu on the dark, drumless `tension`, the
  walker bay on a minor march with an orchestral snare.
- A ship's rails are never climbed nor gone over: a collider may say `climb: false` (the world keeps it, core.js), and
  the free run never carries a body over it nor up it (free-run.js); a ship's deck rails and its gangway's are marked so.
- A gangway's foot is kept clear: a built stage's dressing leaves out what stands where a moored ship's gangway comes down
  onto the quay (infiltration-level.js `LANDING`), and the supply ship's brow is forward of its sea boat and davit, the
  deck inboard of it open. The hangar dock's deck drops the old boat chapter's pipe run and crate line.
- A built stage lays no ambience bed (its night or weather is outside): the stealth chapters' crickets and owl are gone,
  the cliff yard keeps its rain.
- A score's `loudness` (the LUFS its render is normalized to; a cue's, or the music direction's for every cue): Steel
  Serpents' score at -25, 5 dB under the stock, its chapters and menu on the shocks and phrygian of `betrayal`.
- Steel Serpents' radio teaches the dart's aim: the right mouse held, then the click.
- The infiltration yard's fists stun 3 a point they hurt (`knockout: { melee: 3 }`): a jab alone staggers a guard, a
  whole one-two-hook knocks it out (at 30 a point, the default for a jab's 1, the yard's jab of 8 knocked out alone).
- A sleeper struck or darted again is not hurt (knockout.js): a body asleep is no more than asleep, beaten or not; a
  gun's round still kills it.
- A level played in its game's shell says its opening is gone once its chapter's card has faded (game-screens.js
  `__mojChapterCard`, game.js): its radio calls come, as they do played alone. In the shell the opening stayed `null`
  and every call waited on it, so Steel Serpents' briefing never came and its first task never ended.
- A line up or down through a floor is cut (core.js `landT`): a storey's, a deck's, a raised block's. A guard below
  no longer shoots through the floor at a body on it; stood at its edge, it is seen.
- A mind holds its fire while its gun is in or past the wall it stands at (mind.js): the line from its body to its
  muzzle is the shot's too.
- Steel Serpents' hangar dock loses the guard at the hallway's door.
- The calm clear line (a follow camera's `clear: 'rise'`): where a wall would pull the eye in, it only rises over the
  body, never swings beside it, eases onto a line at half the rate and takes another only when much clearer. The
  infiltration yard's camera is the calm one, so a body run along a wall is not swung round.
- Steel Serpents starts with Coral on the stern facing east, across the pen to the quay the gangway lands on, rather than at the deckhouse wall: facing south (the sea gate) put the camera in the deckhouse behind him and looked straight down.
- The follow camera comes in off a body that stands still (an entity whose rule is `static`: a moored ship, a parked
  car), as off a wall: it passed through every body, so a hero by a ship's deckhouse had the eye inside it.
- A building's hall shut off from the building (`ground.building.shut: true`, the program's `shut` on a use with an
  annex): no doorway from its corridor, its own ways out its only ones, so a level played in the hall never walks into
  the offices behind its wall. Absent, the plan is as it was.
- A moored ship's `gangway` takes a list of two, one over each side: each put over at its brow, the rail opened for each,
  the quay kept clear at each one's foot. One alone is laid as it was.
- Steel Serpents' hangar dock ends at its door: the pen walled off from the offices behind it, a gangway over each side
  of the ship so either quay is a way to the west wall's door, and the head quay no longer a stop on the way. The
  backup comes from the head quay; Chandler's lines point at the door on the west quay.
- Steel Serpents' cliff yard overcast rather than raining (its ground still wet): a try at the jitter seen there.
- A played geocube level with a trail no longer has the trail's stand-in walking it (local-meru/dummy.js), as a played
  town already had not. The dummy's `follow` moved the camera by the dummy's step every frame on top of the level's
  own camera, so whenever a frame ran long the view jumped for that frame and came back: the shake through the whole
  of Steel Serpents' cliff yard, in its scenes and in play. The hangar dock, with no trail, never had it.

### The mech campaign is Warlords of Mars

- The campaign on the Warlords of Mars rail is named **Warlords of Mars** alone: the game's title, its front, each
  chapter's card and the rail's row (`gameworld/rails.js`). The earlier title shared a word with a registered game.
- Its chapter cards carry no kicker over the title, only the title and the chapter.
- The campaign's files and names follow: `gameworld/warlords-campaign.js` (`warlordsCampaign`, `CAMPAIGN_LOOK`,
  `CAMPAIGN_FRONT`, `CAMPAIGN_LEVELS`) and `gameworld/warlords-portraits.js`. The old name is no longer among the
  rail's words.
- A game minted from the rail before this keeps the title it was minted with; a fresh mint takes the new one. An
  exported game's saves are kept under its title, so a re-exported build starts its players' saves afresh.
