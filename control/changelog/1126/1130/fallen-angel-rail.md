### Fallen Angel opens in a bar: its rail's starter is a campaign

- The Fallen Angel rail lays a campaign (`gameworld/fallen-angel.js` `fallenAngelCampaign`, called by `pitch-start.js`), as
  Warlords of Mars lays Terraformers: first the Devil's Neon, then the citadel, linked, the game started in the bar. The
  bar is a tavern on the city-night cube, its rooms on the everyday bay. Its opening is one story moment written as a
  screenplay. Lucien walks in and a patron turns to him at each step. He asks the bartender after a missing girl, Grace,
  and they trade a few lines. A big man gets in his face while another comes up behind, changes into a monster and is
  thrown into the front wall. The others change around him, and Lucien answers them. The brawl, the first fight, begins
  where they stand. The rail row's first level says so, and so does the stylish card. Blocked as it is written, the
  director has no notes on it: each line said to the one it faces, a conversation apart, the barkeep answering between
  Lucien's, and his three lines to the changed room split by the forms closing in.
- A fight a scene opens (`goal.tasks[].after: '<scene id>'`, `tasks.js`): the fight begins when that scene ends, not when
  the hero walks into its ring, and its first wave is woken where it stands, so foes a scene turned people into are not
  moved. The wave gauntlet's arena takes `enter: { on: '<bus event>' }` for it (`game/wave-gauntlet.js`).
- A building's places (`levels.js` `buildingSpots`) name the way-in room by its own name (a tavern's `taproom`). Each
  named room also offers its sides, as its front faces (`taproom-back`, `-front`, `-left`, `-right`, `SIDE_IN` off the
  wall), and a story moment stands the people it puts on one in a row along that wall, facing into the room
  (`story.js`). A bartender can stand behind the bar.
- A screenplay's cross up to another actor ("Hero crosses to Barkeep.") lowered to a page's beats
  (`playscape/ui/scene-script.js` `lowerScript`) stops a pair short of them, as the actor walks it. Before, it threw on
  any cross to a person instead of a place.
- Lucien kicks for real. `polygonizer/hero-kick.js` solves a front push kick out of the guard, beside the punch and boxing
  solvers: the weight onto the lead foot, the rear knee chambered to the waist, the sole driven out to an opponent's
  middle with the trunk leaning back, then pulled back and planted. It has machine checks: the sole's height against its
  aim and its reach, the knee's extension, the standing foot's slide, and the weight over the standing foot while the
  other is up. `kick` is a body strike a kit's move may play (`gameworld/combos.js` STRIKES), baked onto the hero like
  the punches (`worlds/world-kinds.js`). Fallen Angel's fist has a push kick on the modifier and the heavy, a massive
  knockback that knocks down what it lands on.
- A scene can make the hero play one of its kit's moves (`playscape/ui/cast.js` `strike: { who, move, at? }`): the
  weapon that holds the move is taken up, the body turns to `at` (a character or a place), and the move is pressed as its
  kit opens it (`worlds/controllable/staged.js`), so the moveset takes it as any press, with its own blow, hurt and
  knockback. It is an opt-in builder, emitted only into a page whose world stages a move: every other page keeps every
  byte. The pilot's alone, and a move a beat of the kit opens; any other is dropped and said. The bar's kick is the
  kit's push kick, played on the patron who comes up behind Lucien, in place of the staged hurt-and-glide.
- The mirror of a clip's keys (`polygonizer/hero-jump.js` `mirrored`) swaps a leg's `seat<S>`, which carries a hip past
  its cone; nothing mirrored one before.
- A fight teaches as it is fought (`gameworld/combat-lessons.js`, a level task's `teach: [...]`, `holding?`). Its lessons
  sit on the guide one at a time, each kept up until the hero does it (`scene/channels/guide.js`, strict), and the first
  waits for the fight under way, which its arena now says on the bus (`game/wave-gauntlet.js` an arena's `begun`). The
  keys are the input map's, and a special is named as the weapon in hand names it, following each `switch`. Fight
  lessons never give way to a foe close by, as a walk's do, and the guide reads them off the fighting hero: a press the
  moveset took and its beat, the string's count, a press in the air, the sidearm's rounds, a dodge, the weapon changed,
  the lock held. A guide without fight lessons is byte for byte as it was. A building level's page carries the guide
  (`levels.js`, `worlds/world-scene.js`), drawn on its mana HUD.
- A fight's lessons leave with it (`combat-lessons.js` `until`, `scene/channels/guide.js`): a lesson can name the bus
  condition it is let go on, and a fight's name its arena's `begun` at 2, which the arena now sets at its last wave's
  clear. A brawl won before its last lesson leaves nothing on the guide that could no longer be done; only the lessons
  done are said on the bus. A guide whose lessons name none is byte for byte as it was.
- The bar's brawl teaches the fists Lucien kicked with, the string, the heavy, the push kick, the switch to the sword,
  the launcher and an air string, with a third wave for room to learn in. The citadel's first fight teaches the
  pistols, the dodge and the lock on.
- The bar is built from its own materials: a new room kit, `dive-bar`, made for it.
  - **Materials** (`era/bar-tiles.js`, the `bar:` textures): dark oak floorboards, a raised-panel mahogany wainscot,
    oxblood plaster, old sooty brick, a pressed-tin ceiling, a polished walnut bar top, tufted oxblood leather, and a
    smoky back-bar mirror.
  - **The room** (`era/bar.js`): the wainscot under a chair rail, plaster above it with old brick on the back wall,
    and on a tall wall a picture rail under a darker frieze. A crown moulding, dark beams under the tin, the doorways
    cased in dark wood.
  - **The fittings** (`era/bar-dress.js`, `era/style/dive-bar.js`): the counter runs the back wall with a brass foot
    rail and a lane behind it. The back-bar stands round the doorway to the back, with shelves of bottles and the
    mirror. Each bottle is one of six kinds by its place (a tall whisky, a squat bourbon, a long-necked wine, a fat rum, a
    slim gin, a little liqueur), stood its own width apart, in dark glass lit by the room. Its tables keep clear of each doorway's way in,
    stepping along the room to the nearest clear place, so a walker coming through a side door never meets one. The neon devil hangs on the brick, an amber beer mug and a blue cocktail glass on the side walls. Stools
    line the counter. Leather booths take the front corners either side of the bar's own street door. Tables and
    chairs stand clear of the room's middle, framed pictures and mirrors hang between brass sconces, and pendants hang
    over the bar and the tables.
  - The room is lit by those lamps and signs alone, warm and low with the neon as its one hot colour. The counter,
    back-bar, booths and tables are solid.
  - The bar's level uses the kit, not the city-night cube, which had laid its own tiles and dropped any kit's
    fittings. Its taproom is a dive's, 13 × 10 m under a 4.2 m tin ceiling: a short bar, a handful of stools, one booth, two small tables, a jukebox and a dartboard. The brawl's laws ask a bigger, taller room for a melee and its launches, and say so as advice. Its light
    falls away toward the door (the style card's `fall`): each lamp dimmer the nearer the front wall it hangs, the bar and
    its neon at the back the brightest; the street door's pane is night glass. Its pendants
    light what they hang over (`pendant.pool`): hung just over the bar top, a table or the booth's table, tight and strong,
    each laying a pool on that surface; the shade dark enamel kept out of the bake, its mouth burning seen from under it.
    The bar top is laid in finer cells, so a pool has corners to land on.
  - Its people are lit by the bar, not shown in their paint's own light: a room kit can name its `shade` (`era/stage.js`,
    a stage's own over it), the share of the light a surface turned from every lamp keeps, and a room that names one
    lights its bodies by its lamps where they stand, with a rim and a shadow on the floor. The dive bar's is low, black
    between its lamps.
  - A room-lit body's floor-shadow copies go with their meshes (`scene/channels/controllable/index.js`): a copy whose
    source mesh has left the body (a part swapped, a cut to the close grade) is taken down, and each is seen only while
    its source is. Before, one left behind was drawn every frame for the rest of the level.
- The bar is drawn in the seventh generation's form render, as the citadel after it is: its surfaces material, lit by
  its own lamps and signs with each lamp's shadow, the neon and the jukebox burning past white, the people casting as
  they move. A room kit can name the era it is read in by default (`era/stage.js` a kit's `era`, `stageKitEraOf`, read
  by `worlds/world-scene.js` where no cube names one; a read's or an export's own era over it); the dive bar names the
  seventh generation. Every other kit names none and reads as it did.
- A building level's page carries the building's places (`gameworld/levels.js`): its rooms by name and their sides, the
  ones its story was bound on, so a scene that walks someone to the kitchen plays on the page. Before, the page had only
  its start and exit, and refused such a scene.
- A scene's shot indoors keeps its eye inside the room (`scene/channels/controllable/index.js` `shotWalls`, asked by
  `scene/scene-three.js` of a page whose world plays scenes and has walls): the line from what the shot frames back to
  its eye is tested against the world, past the furniture round the actors, and the eye drawn in short of the first wall,
  as a follow camera's is. Played in the bar, a wide on Lucien stood its camera outside the building, looking at its
  outer wall. Every page without scenes, or without walls, keeps every byte.
- Lucien is the rail's hero where the creator names none, as the Fallen Angel worked example made him
  (`fallen-angel.js` `LUCIEN`): a man on the realistic body, light-brown hair in a ponytail, a long pale coat open over
  dark clothes, leather pauldrons, cavalier boots and gloves, under a moon-and-iron direction with a feather motif, and
  a cocky swagger in his walk. His coat is cut without the example's epaulettes, stocking and storm flap: on an open
  coat over the pauldrons they tore its front into shards at the chest and the collar, plain in the bar's close shots.
  His face is evened: aimed at a heart's chin, sculpted cheeks, a fine nose, an oval outline and almond eyes, pushed far
  enough to read, his nose toward the short end of its axis, at twenty-seven; his skin clear (little mottle or flush, no
  sheen, no moles, shaved clean); his lashes a mid brown of his hair, where the hair's colour darkened left them near
  black, and his brows a dark brown of their own. His own relations fill the cheek's back over the jaw so it runs on
  from the cheek's front, bring the lips forward and a touch fuller, and narrow the nostrils.
- A realistic face can say its own relations (`mcp/tools/layered.js` `face.relations: { <relation>: offset }`,
  `FACE_RELATIONS` the ones a face says and each one's reach): an offset over the face's composed relation, before its
  fit is solved, for what the shape words and the character keep near the population's mean (the cheek's back, the
  lips' projection, the nostrils' width; the mouth's width is a share of the nostrils', so a face narrowing its
  nostrils says `mouthWidth` too). A face without it is as it was.
- A dressed realistic hero keeps its painted brows (`layered.js`): its recipe, rebuilt from its outfit's plan, carried
  the head's clipped hair back but not `faceHairPaint` (realistic laws 14), so a dressed hero's face wore no brows at
  all, neither painted nor carded. Every dressed realistic hero under laws 14 and later shows its brows again.
- The skin can give the brows their own colour (`epidermis/dermal-map.js` dermis `browColour`, painted by
  `dermal-texture.js`): a hair colour or a hex, the brows' strokes in it; absent, the hair's, as before. The bar's people wear a city bar's clothes (a shirt behind the bar, knits in front of
  it), not the setting's tunics.
- A game can have its people speak as subtitles (`ui.talk: 'line'`, read by `playscape/ui/interface-look.js`, carried
  to each level's play by `gameworld/levels.js`): the line alone over the picture, the speaker's name small above it,
  on a soft dark backdrop that fades at its edges, with no window, no face and no legend (mana-ui's new `talk-line`
  presenter, `lib/mana-ui/idioms-talk.js`, on its `scrim` region; `playscape/ui/talk-box.js` `talkSpec(look)`,
  `scene/channels/mana-hud.js`). The box stays the default, its spec as it was. Fallen Angel's people speak this way:
  the game is played up close, its scenes in the room.
- A story moment can name who speaks in it (`story.js` a moment's `names: { <who>: 'name' }`, over the cast's own): the
  hero's above all, whom the cast does not name. The bar's opening names Lucien, so his lines say so, not "Hero".
- A fight laid in a room smaller than its kind asks (`gameworld/tasks.js`): a wave its layout had no ground for comes in
  by the room's doorways, each foe just inside one and the next a step along the wall, instead of standing outside the
  walls. A fight in a room big enough is laid as it was.
- The Halo transformation's skin is a dark polished statue, not a flat dark grey (`controllable/index.js` `__haloMat`):
  darkened, with a pale rim where it turns from the eye and a gloss where it turns up to the ring's light, both added
  after the room's light, so the face reads by its edges and planes in a dim room. A head's painted hair is told from
  its skin by a closer match to the hair's colour, so lips near that colour stay skin.
- The Halo's wings are feathered as a raptor's (`__haloWing`, on `fauna/makers/wing.js` `featherWing`'s numbers): an arm
  of three bones rising from the shoulder blade, ten primaries fanned off the hand with the outer six slotted into a
  vulture's fingers, a long straight trailing edge of secondaries, tertials at the root, and greater and lesser coverts
  shingled over them. Each feather is a bowed vane with a raised shaft, one of three near-blacks by a seeded hash, the
  coverts tipped with a cold sheen, a pale rim at their edges, and a matte black underside. The ring's lamp now sits in
  the ring, lighting the head and shoulders from above rather than the wings from under.
- The Halo transformation throws back the foes near the hero as it begins (`style.js` halo `burst`, 2400 J by default,
  `reach` 3.5 m, falling off to nothing at its edge; 0 none). It goes through knock.js, which a page with a bursting halo
  now carries; a world without knockback only staggers them. On the page the wings spread with the burst, then after
  1.3 s fold at their joints (the humerus down, the forearm back up beside it, the hand down again, as fauna/wing.js
  folds a bird's) from a root pinned on the shoulder blade, hung down the back and off the coat like a statue's closed
  wings, their rim dimmed, so they keep out of the fighting camera's
  view. The ring and the wings are smaller.
- Transformed, the hero glides: jump held while falling holds the fall to the halo's `glide` (1.5 m/s, the platform rule's
  `glideFall`) from the first jump held, even for a hero whose own glide waits for its air jumps to be spent (its
  `glideSpent`, given back as the transformation ends). The hero is marked `haloGlide` while it glides. On the page the
  wings flap open with a hard downstroke for the big blows (a finisher, a launcher, a spin, an air slam: `mvRole` and the
  move's own words), held while the move plays and a breath after, and spread for a glide. Their 1.3 s open runs on the
  world's clock, and the light a feather takes is capped, so they stay black beside the ring's lamp.
- The Fallen Angel feel moves like a person, not a blur (`feel/cards.js` `fallen-angel`): walk 1.8, run 5.2, sprint
  7.5 m/s (from 2.2, 7 and 9.5); the Halo's ×1.2 makes the run 6.2. The snap stays in the accel and the turn.
- A hero that runs its fights with the blade out carries it low (`combat.carry: 'low'`, given to a stylish game's action
  hero by `levels.js`; the page's `__carryLayer`). Moving in combat with the weapon drawn, the weapon arm's pose on the
  torso is drawn (0.9 of the way) toward a held one built from the arm at rest: a soft elbow, the upper arm a little back
  and out, the wrist flexed so the point drops down and behind, clear of the legs. The legs, the trunk and the free arm
  keep the gait, so the arm rides the run's lean and twist instead of pumping the blade or flinging it back; a blow, a
  dodge or a stagger takes the arm. A page whose hero asks for no carry carries none of it.
- **No clash in a stylish game.** The stylish hero's blades never lock with a foe's (`rule.clash: false` on the hero,
  `levels.js` `heroCombat`): a swing that meets a foe's swing lands, offence the answer. Another game's hero clashes as
  it did.
- **The posed coat in a fight, without its sawtooth.** A posed coat's hinges are framed from the pelvis (the rig bone's
  `parent`, `body-relational-jacket.js` ventBack), so they turn with the hips and then swing to their set; framed by
  their line alone they kept their rest facing while the hips turned under them, and the skirt folded into shards between
  them and the coat above. And a library's clip played by a hero in one sets the hinges by its family as the hero's own
  clips do (`coat-poses.js` posedCoatPacked, `world-scene.js`): the retarget alone hung each side hinge on the thigh
  nearest it, so a jump tore the side panel away from its front and back. On Lucien, the coat's folded area over his
  clips falls from about 9.5% to 1.7%, and its stretched spikes from 7.6% to 1.3%.
- **The bar's foes are monsters on two legs.** The patrons' true forms are kin held below the door, nothing like the
  people they wore (`fallen-angel.js` BAR_FOES): the big man a crimson dragon-kin, the patron behind him a black
  insect-kin, the regulars black wolf-kin, each about a man's height (the big man a head over it), the bar being small.
  A people skin may now pin a lineage's humanity (`foes/people.js` `facets.humanity`, the egocube's own word over its
  band's roll): a kin asked below the door is always the beast on two legs, never a person with its ears.
- **No counter in a stylish game.** A stylish game's foes never stuff the hero's swing with a charge (the opportunist's
  `tackleGuard`, off in `foes.js` for a STYLISH feel): that counter's takedown swung the camera to a side view, which in
  a room as small as the bar sat inside its walls and blanked the screen for its four and a half seconds.
- **No target rim in a stylish game.** The foe the hero targets is no longer lit by a pulsing rim (`foes.js`
  targetRimOf: none for a STYLISH feel); the target is read off its health bar, and the foes are lit as the room lights
  them. Another game's target rim is as it was.
- **A fighter's run.** A new motion axis, `drive` (`hero-vibe.js`: upright ↔ driving, the run alone), leans a run into the
  ground ahead and sinks it on its knees; its words `driving` and `prowling`. Lucien runs `driving`: his jog's tilt 24°
  (from about 14), its knees 22° (from 12) and its trunk's lean 0.16 (from about 0.02). And a posed coat's back flies
  higher and further out behind a run (`COAT_POSE.families.run`: the back's lift 0.38 of the drop, its reach 1.4).
- **No skin through a second skin** (realistic laws 22). The body under a garment worn `fit: 'skin'` keeps that cloth's
  paint (`layered.js` SECOND_SKIN_UNDER), so where the body comes through the shell, a millimetre and a half off it, it
  shows the cloth: on Lucien the sternum's ridge stood up to 9 mm past his shirt and showed a tear of skin there. A
  paint entry naming its segment with the body's overlays (the torso with the pectorals) now stands on the segment where
  it was dropped. A hero minted under laws 21 or before is as it was.
- **The Halo takes the coat and darkens the whole figure.** Transformed, what the hero wears on its body (the shirt, the
  trousers, the boots, the gloves, the pieces on them) is the statue's dark rim-lit stone with its skin, and its coat
  dissolves as the halo comes and returns as it goes (`world-scene.js` HALO_MARKS: 3 worn, 4 the outer layer; the page's
  `__haloMat`). The marks are now packed each as its own byte, where every mark had packed as 255 and the hair was told
  from the skin by its colour alone.
- **A hit's flash never fills the frame.** A blow's white core (a melee contact's burst, a shot's impact) is held to a
  seventh of its distance from the camera (`__fxCap`, the controllable channel): a camera close on a blow saw a ball of
  white light wider than the frame, and the screen bloomed blank for its beat.
- **A one-skin figure drawn in one call a material.** The play grade's one draw (`merged-figure.js` `__oneDrawSkins`) now
  merges a realistic hero's skinned parts (drawn as one skin, `skinParts`) into one skinned mesh a material on the same
  skeleton and bind, a morphing part left its own; it merged rigid parts only, so a realistic figure stayed one draw a
  part. The Devil's Neon's page drew 1,730 meshes a frame; now about 145.
- **The effect rim made once.** A character's rim field (`effect-rim.js`) is made once as it comes, a skinned body's
  skinned on its own skeleton, a part hidden for the one draw never fielded, the bodies looked over every thirtieth frame;
  it had rebuilt every field's normals every frame (a body's every corner, the welds by string) and counted every body's
  nodes each frame, and a skinned body's field stood in its rest pose. On the Devil's Neon it took nearly three quarters
  of the page's script time: half a second of play in fifteen, and the page out of memory.
- **The opening held back, for now.** Fallen Angel's bar is the brawl from the first step (`fallen-angel.js` BAR_OPENING
  false): no patrons, no walk in; its foes stand where the fight lays them and the brawl begins as Lucien walks into it.
  `withBarOpening(world)` lays the opening back on a campaign. The bar's page falls from 66 MB to 20.
- **A foe's own hulking walk.** A people skin may name its own walk (`foes/people.js` `walk`, FOE_WALKS: `hulking`, the
  door's walk dials with the undead's among them: hunched and low on bent knees, slow and heavy, the trunk lurching over
  each bearing foot, the shoulders wrenched round, the head lolling, one heavy leg dragged), minted into it and played in
  place of the shared library's walk. The bar's monsters lumber on it.
- **The bar's furniture breaks.** Each of the dive bar's tables and each chair round it is a thing of its own
  (`era/bar-dress.js`: its faces by its id, an anchor of its class, `table` or `chair`, solid), so a game whose
  destruction takes `cover` breaks them one by one (`breakability.js`: `table` among the cover, two blows). A building
  level now carries its game's destruction degree (`levels.js` buildingLevelOrder), as an open level does; Fallen Angel
  asks for `cover`.
- **The bartender turns too, and the monsters are bare.** The brawl's first wave takes the bartender, a man until he is
  struck down, when he becomes a great bear-kin (`barkeep` → `butcher`, the bestiary's `becomes`). The wolf-kin are held
  below the clothed line with the rest (humanity 0.2, egocube/plan.js CLOTHED_H): every monster bare, none in a folk's
  shirt.
- **No running through.** In a stylish game the hero and its foes are solid to each other (`body.collide`, worlds/
  controllable/core.js stepBodyCollisions): the hero's volume its own radius and half its height, a foe's its hitbox's egg
  a little slimmer (`foes.js` solidOf), so the hero runs into a foe and stops, and a foe walking into him shoves him
  back. Any other game's bodies as they were (non-solid).
- **A level's own camera, and the bar seen from above.** A gameworld level may say its camera (`camera: { dist?, height?,
  lookH?, clear? }`, world.js LEVEL_CAMERA) over its page's follow camera (levels.js buildingLevelOrder); `clear` meets a
  wall behind the hero with the clearest line round it, rising over him or swinging aside, before pulling in. The Devil's
  Neon's camera stands 10 m back and 4.4 m up, looking down on the brawl, and its taproom's ceiling is 6.5 m, over any
  jump and glide the hero has, so he never leaves the building over its walls.
- **The bar on one fixed angle.** A level's camera may be `fixed: { at, focus, track? }` (world.js, levels.js): one
  station of the survival-horror camera (worlds/controllable/rules-basic.js `fixed`) in place of its follow camera. The
  Devil's Neon is seen from high over its street door, looking down the room to the bar, leaning a little toward Lucien;
  the chase, swung round him in a room that small, read as chaos. A hit's white core is held to a sixteenth of its
  distance from the camera, so the room's high camera sees a spark and no ball of light over the fighters.

- **Fallen Angel is scored and voiced.** The campaign carries a `sound` (the sound sheet: steps, the jump and landing,
  the dodge, each swing and strike, the foes' attacks, hurts and downs) and a `music` in the club's style: the Devil's
  Neon a shady night under the bar, its brawl's fight piece coming in with the tension (hits raise it) and settling back
  between waves. Its sounds are the realistic shelf's (layered voices, not mouth foley), mixed for a room (`interior`).
  The cue sheet now hears a level's task fights as fights (`goal.tasks[].fight`): a level that fights only through its
  tasks asks for its fight piece as one that fields foes does.
- **A hit's whole burst is held to the camera, not only its core.** The glow, the ring and the spark star around a blow,
  and the white flash a broken table throws, now take the same cap as the hit's core (a sixteenth of their distance
  from the camera): under the bar's high fixed camera they had stacked into balls of light and sprays of rays over the
  fighters. The emit pins move with it (the page's effect code).
- **The Devil's Neon back on its follow camera.** The one fixed angle played worse than it read (the fight watched from
  a corner rather than followed), so the bar is seen again from the pulled-back, raised follow camera that rises over or
  swings round a wall behind the hero. A level's `camera.fixed` stays, for a game whose rooms want one.
