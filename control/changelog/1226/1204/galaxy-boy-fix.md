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
