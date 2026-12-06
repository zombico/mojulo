### Solid bodies: the hero never walks through a foe

- **Where a game's feel says `ground.solid`, the hero and its foes are solid to each other** (`gameworld/struck.js`
  `solidOf`; the Fable of Artesia's card says it).
  - Each foe stood by `standFoe` carries a collision egg off its own collision words (`foeCollide`).
  - The hero carries a person's egg wherever a foe stands solid (`solidHero`, `gameworld/levels.js`; the practice
    room's too, with `solidFoe` for its stand-in bestiary).
  - A hero that runs into a foe stops at their two widths. A foe that walks into the hero shoves it.
- **Bodies that stand meet as upright columns** (`body.collide.ground`, `groundContact` in
  `worlds/controllable/core.js`). While their heights overlap they are pushed apart on the ground plane only. An egg
  centred higher than another's used to push the taller body up over the shorter one at a run.
- **A felled body no longer stands in the way** (`stepBodyCollisions` skips a `downed` body): a foe that falls is
  stepped over.
- A game whose feel does not say it is unchanged, and an egg without `ground` collides as it did.
