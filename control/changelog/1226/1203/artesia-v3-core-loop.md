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
- **Her run is three quarters of what it was.** The held run, her one run forward, is the card's sprint at 5.625 m/s
  in place of 7.5, near her run aside (5.5). Her running jump now carries what `feel/reach.js` measured for it, at
  her run's speed.
- **The coast road is a cove she comes ashore in.**
  - **An approach's `layout`** (`gameworld/world-map.js` `approachLevel`): its block written, `{ rows, height, crest?,
    say?, ledge? }`. The ways and water are a glyph a tile, the heights a digit a tile (cliffs where no way crosses). The
    crest is a vista beat that the arrival sets out facing. The ledge is a low rock across the way, the jump's lesson.
    `teach` names the arrival's lessons. Absent, the road straight across as before, its bytes unchanged.
  - **Artesia's cove** (`artesia.js` `COAST_COVE`): a beach in a bay, closed by cliffs, a cut up its north side a step
    a tile to the crest 9 m over the beach, down to the road and the ambush, then the way on east.
  - **The fight is walked into.** The ambush is up the road out of sight of the beach, and `robe-off` starts as she
    comes within 20 m of it, no longer at the level's start.
- **Ceres is drawn in the sixth generation, as far as it goes** (`artesia.js` `CERES_DAY`). The stylised day's words,
  each a gen-6 word (the `bright-meadow` cube is gen-6), are laid under the world's own cube: the stylised-day light,
  its light flat sky, the air past the play with its motes, colour turned in the shade, the sunlit cream glowing, the
  `wii` contrast and a high key, the near calmed, the chase and vista frames, the wind. Its palette, its land and its
  hours stay its own, and every key the creator wrote wins, each of the light's on its own. The cast is lit
  baked-plus-rim under a soft, wide rim in the sky's horizon (0.7, power 1.4), and Ceres's characters carry no ink line
  by default: the rim parts them from the land. A creator's `outline` still inks them.
- **The painted-air spike** (`scripts/spikes/painted-air/spike.mjs`) builds a stored game's first level a few ways
  and shoots them with the hover bot: the seventh generation's airy look and the sixth's (`six`, `six-day`,
  `six-live`, the last with the hour's shadow map and contact occlusion, the live light gen-6 opts into).
- In progress: the ward held back until the faerie gives it, the smoke, the heart piece at the cart, the glider kept for later.
- **Gates.**
  - **Machine:**
    - Held past its charge and let go, the spin sweeps ahead, behind and beside. Let go early, only the cut. Back +
      heavy no longer spins. Held, the hero steps at under half the walk.
    - Artesia's sword lowers its guard as the ward (the shield's pose, the prop `ward`); a plain blade keeps the shield.
    - The coast road is the cove as written: from the beach the one way up is the cut, every way reached, the crest 9 m
      over the beach, the ambush beyond it on the road. `robe-off` starts within 20 m of the ambush.
    - Artesia's roll takes twice its first cut's time, reaches about 2.3 m and names `diveRoll`. The dive roll is laid out with
      both hands ahead and the hips lifted before the knees tuck to the head. It holds the floor and the speed laws on
      every rig.
    - Ceres's cube reads on gen-6 with the stylised-day light, the `wii` contrast, calm and wind, its palette its own,
      the creator's light winning key by key; its characters are not inked unless the creator says so.
    - `test:changed` passes: 215 files, 19 byte pins among them, so no other page's bytes moved.
  - **Eyes:** the person holds the sword in the practice room and lets go, and raises the ward, and rolls. Not claimed here.
