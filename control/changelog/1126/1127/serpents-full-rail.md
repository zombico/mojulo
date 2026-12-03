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
