# Praetor arenas: the formula

How a Praetor's duel room is designed (the Ebon Spirits rail: `gameworld/praetors.js`, `gameworld/ebon-levels.js`),
distilled from the first one built through to its look, the fallen keep's treasury where Svothrir is fought. The
principles are what every arena keeps; the dials are what makes each one its own. A new arena is the same formula with
every dial turned somewhere the others have not been.

The room is words, not geometry: each principle below names the recipe words that carry it (a room's `plot` in the
level's mood, `gameworld/action-first-level.js` LIGHT_MOODS; the level's cube in `ebon-levels.js`; the stage reads them
in `era/stage.js` and the crypt dressing in `era/crypt.js`).

## The principles (kept in every arena)

1. **The room is sized to the boss, then made bigger.** The duel needs ground to roll and circle on (the knight's roll
   is about three metres), and a Praetor stands well over the hero's height, so the room is a hall and not a chamber:
   the treasury is about 24 by 34 metres under a 14-metre vault. The boss reads large in the frame; the room reads
   larger round him. Words: the level's `rooms` (`{ <room>: { w, d, h } }`).

2. **One light owns the room.** A single cold key on the far wall from the way in (the treasury's great window:
   `plot.<room>.window`), kept restrained so it lays a pool and a backdrop and does not flood the hall. The warm light is
   fill only (a few torches, a low `fill`). Coming in, the boss stands between the player and the key: a silhouette
   first, a figure second. Every arena has one key and one fill, never an even light.

3. **The air shows the light.** A thin haze and dust (the mood's `air.atmosphere`) so the key light has a shaft through
   the air (`window` lays one) and depth reads in layers. Thin enough that the far wall is still there.

4. **The floor is designed, not tiled.** A border course round the room, a walk from the way in to the focus, a
   medallion at the fighting centre so the arena reads as a ring, a few ledger stones for story (`plot.<room>.floor`).
   The floor tells the player where the fight is before the fight starts.

5. **Rhythm, not repetition.** No wall runs one thing bay after bay. Its bays alternate (the treasury's banners and
   carved shields), each wall symmetric about its middle, an odd wall's middle bay its emblem (the sigil), the bay
   before the key light left bare (`plot.<room>.walls`). The same element never stands more than twice in a row.

6. **The walls have depth.** Relief proud of the wall so the key light rakes across it: piers at the bay lines, tall
   and short by turns out from each wall's middle, a capital and a ring on the tall ones (`walls.piers`). A flat wall
   under one light reads as a backdrop painting; a wall in relief reads as a room.

7. **Masonry at its real scale.** Fine, long courses with thin joints close to the stone's own tone (the keep's cube
   `surfaces.wall`). Big blocks with thick dark mortar read as a toy; the grain of the surface is what tells the eye how
   big the room is.

8. **One focus, on the axis, behind the boss.** A single set piece in the far third of the room on the walk line, set
   back from the way in, tall enough to answer the vault (the treasury's obelisk: `plot.<room>.focus`). It catches the
   key light at its top. The boss fights in front of it, so the shot down the walk line frames both.

9. **The Praetor's colours, used sparingly.** The house's colour in its cloth (Svothrir's violet) and its metal as a
   few small accents that catch light (gilt rings, shield rims, the pyramidion), never as a pattern repeated on every
   surface. Where an element repeats (a banner in many bays), it goes plain; the emblem is kept for the few places it
   counts.

10. **The fighters belong to the light.** The room's own lamps light the bodies and throw their shade, each storey's
    lamps lifted to it; a soft pool at the feet; no artefact under them. A body that does not sit in the room's light
    floats.

11. **The boss touches the room.** One effect where the boss's weapon meets the room's material (Svothrir's flail
    dragged on the stone, sparking: a figure's `drag`). It is the detail that makes the boss and the place one thing.

12. **Judged through the lens, by eye.** Every change is shot from the door (the first read), over the shoulder (the
    play read), low (the hero's read), straight at a wall and close on the masonry, and the duel in motion (the arena
    capture). The machine gate is that the words read and the tests hold; the eyes gate is the person's.

## The dials (turned for every new arena)

Keep the principles; turn each dial somewhere no arena has been. The treasury's settings are the first column.

| Dial | The treasury (Svothrir) | Other settings to reach for |
| --- | --- | --- | --- |
| The key light | a great window, cold, on the far wall | an oculus straight down on the ring; a fire pit at the centre (the key below); a breach in a wall, moonlit; a glowing rift behind the focus |
| The room's shape | a long vaulted hall | a round drum; a cross; tiers stepping down to a pit; a bridge or platform over a void; a long nave of arcades |
| The focus | an obelisk, gilt at its tip | a throne on a dais; a dead tree; a bell; a well; a statue of the Praetor; a sealed door |
| The wall's vocabulary | piers, banners and carved shields | an arcade with niches; buttresses hung with chains; ribs and bones; roots through the masonry; ice-filled bays |
| The material | dressed ashlar, fine joints | rubble; wet stone, green at its foot; frost-rimed stone; black basalt; carved wood |
| The colour pair and its metal | violet cloth, gold | bronze and green; white and silver; rust and black iron; blue and bone |
| The ring on the floor | a medallion of spokes | a compass rose; an iron grate over a drop; a shallow pool; a sunken circle |
| The air | ash and dust | frost and breath; spores; smoke from braziers; sea mist |
| The boss's touch | sparks from a dragged flail | frost cracking under a blade; water thrown up by a scythe; embers from a hammer's fall |

A new arena names a value for every dial before anything is built, checks that no other arena already holds that
combination, and then goes principle by principle: scale, key light, air, floor, wall rhythm, relief, masonry, focus,
colours, the bodies in the light, the boss's touch, the lens.

## The arenas built, and the settings they hold

Each new arena takes settings none of these holds.

| Dial | The treasury (Svothrir, the fallen keep) | The king's tomb (Caillus, the barrow) | The pit (Volgoth, the deep hall) | The lookout (Horthval, the watchtower) |
| --- | --- | --- | --- | --- |
| The key light | a great window, cold, on the far wall | an oculus in the vault, cold green, straight down on the ring | a ring of braziers on the first tier, warm, all round the fighters | the dusk, low and orange, through a breach in the far wall, its light laid long across the floor |
| The room's shape | a long hall, 24 by 34 metres, a 14-metre vault | a square hall, 24 metres a side, raised to 11 metres under the mound | round: a sand pit in a drum of tiers, in a hall 44 metres square and 16 high (its sand about 34 across, room for a charge) | the tower's top floor, 30 metres square under a 13-metre roof, room for his broad swing and the fronts his hammer rolls out |
| The focus | an obelisk, gilt at its tip | the barrow-king's throne, broad, banded in bronze, empty | the champion's gate across the sand, its portcullis raised | the tower's alarm bell, bronze, hung high in a frame of black iron before the breach |
| The wall's vocabulary | piers tall and short, banners and carved shields | piers tall and short over the burial niches | the tiers and a colonnade on the top one | piers standing well out, plain banners between them |
| The material | dressed ashlar, fine joints | wet rubble, green-grey, soft joints | the hold's dark stone, the sand pale | a weathered hill-stone laid as random ashlar, blocks large and small |
| The colour pair and its metal | violet cloth, gold | bronze on green stone | rust and black iron, a warm palette of its own | amber cloth, black iron, the bell's bronze |
| The ring on the floor | a medallion of sixteen spokes, a walk to the focus | a medallion of eight spokes under the oculus, ledgers round it | the sand: a kerb, raked rings, stains | a compass rose, its four winds long and the four between them short |
| The air | ash and dust | the barrow's cold mist | smoke and embers off the braziers | the dusk's haze, violet |
| The boss's touch | sparks from a dragged flail | grave dust kicked up by the greatsword's point, a burst where it is driven in | not yet | dust and embers thrown up where the warhammer's head is beaten down on the stone |

## What is built, and what is not yet

Built (recipe words): a room's size; a great window and its shaft, or a breach (`window.breach`), and what stands in its light casting live on the floor (`window.cast`); an oculus and its shaft; a fighting pit (its tiers, sand, braziers and passages) and its gate; the mood's air, fire and grade; a designed floor, its medallion a compass rose (`medallion.rose`), its tiles standing proud to catch the light (`floor.lift`); a
wall's banners, piers and rhythm; a room's focus (`tomb`, `open-tomb`, `altar`, `well`, `obelisk`, `throne`, `bell`); piers over a kit's own niches; a cube's own
surfaces; a figure's dragged weapon, or its weapon's head on the floor (dust, and embers where it says `spark`). Each dial's other settings above are directions, not words yet: a fire pit as the
key, the wall vocabularies past piers, banners and tiers, the floor rings past the medallion and the
boss touches past the dragged flail are each a new word on the shelf that owns it, built the first time an arena asks
for one.
