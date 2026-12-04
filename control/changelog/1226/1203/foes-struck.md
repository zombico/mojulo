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
