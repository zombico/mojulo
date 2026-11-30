### Fallen Angel opens in a bar: its rail's starter is a campaign

- The Fallen Angel rail lays a campaign (`gameworld/fallen-angel.js` `fallenAngelCampaign`, called by `pitch-start.js`), as
  Warlords of Mars lays Terraformers: first the Devil's Neon, then the citadel, linked, the game started in the bar. The
  bar is a tavern on the city-night cube, its rooms on the everyday bay. Its opening is one story moment written as a
  screenplay. Lucien walks in and a patron turns to him at each step. He asks the bartender after a missing girl, Grace,
  and they trade a few lines. A big man gets in his face while another comes up behind, changes into a monster and is
  thrown into the front wall. The others change around him, and Lucien answers them. The brawl, the first fight, begins
  where they stand. The rail row's first level says so, and so does the stylish card.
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
    mirror. The neon devil hangs on the brick, an amber beer mug and a blue cocktail glass on the side walls. Stools
    line the counter. Leather booths take the front corners either side of the bar's own street door. Tables and
    chairs stand clear of the room's middle, framed pictures and mirrors hang between brass sconces, and pendants hang
    over the bar and the tables.
  - The room is lit by those lamps and signs alone, warm and low with the neon as its one hot colour. The counter,
    back-bar, booths and tables are solid.
  - The bar's level uses the kit, not the city-night cube, which had laid its own tiles and dropped any kit's
    fittings. Its taproom is a dive's, 13 × 10 m under a 4.2 m tin ceiling: a short bar, a handful of stools, one booth, two small tables, a jukebox and a dartboard. The brawl's laws ask a bigger, taller room for a melee and its launches, and say so as advice.
- A fight laid in a room smaller than its kind asks (`gameworld/tasks.js`): a wave its layout had no ground for comes in
  by the room's doorways, each foe just inside one and the next a step along the wall, instead of standing outside the
  walls. A fight in a room big enough is laid as it was.
