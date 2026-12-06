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
