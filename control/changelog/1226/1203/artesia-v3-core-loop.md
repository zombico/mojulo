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
- In progress: the ward held back until the faerie gives it, the cove, the smoke, the fight walked into, the heart piece at the cart, the glider kept for later.
- **Gates.**
  - **Machine:**
    - Held past its charge and let go, the spin sweeps ahead, behind and beside. Let go early, only the cut. Back +
      heavy no longer spins. Held, the hero steps at under half the walk.
    - Artesia's sword lowers its guard as the ward (the shield's pose, the prop `ward`); a plain blade keeps the shield.
    - `test:changed` passes: 215 files, 19 byte pins among them, so no other page's bytes moved.
  - **Eyes:** the person holds the sword in the practice room and lets go, and raises the ward. Not claimed here.
