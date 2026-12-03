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
  turns to be its own, [docs/praetor-arenas.md](../../../../docs/praetor-arenas.md).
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
