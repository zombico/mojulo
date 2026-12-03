### Galaxy Gear: Galaxy Boy's armor parts, dark with stars inside

- The look of Galaxy Boy's earned armor, the Galaxy material: a gear piece is drawn near-black with a field of stars
  inside it (in three depths, twinkling and slowly drifting, a faint violet nebula through it) and a light rim along its
  silhouette. The cel step still reads on it and a charging buster still lights it.
- The gear has its own design, not the suit's recoloured: where the suit is round toy volumes, the gear is heavier and
  angular. The boots flare to the ankle as boxy bells, taller up the shin under a thick rim, on longer deeper soles, a
  faceted fin swept back on each boot's outer side; the buster's cannon is fatter and boxier, a raised ring round it
  short of a wider muzzle, a vane along the forearm; the chest is a broader, boxier barrel under a heavier rim, faceted
  plates arched over both shoulders; the head's helm takes the Galaxy material whole (its shell, its ear domes, its
  gem's setting; its window's rims, its V and its gem as they were) under a CREST, a blade along its middle line from
  the brow over the crown, swept back, its top edge trimmed in the suit's light rim.
- The toy suit takes a `gear` word: a list of `boots`, `buster`, `chest`, each laying its own pieces in the Galaxy group
  (their trim kept). A part the gear marks is drawn as gear even where the light splits its bakes its own way. `herobotSpec(id, { gear })` wears them (`GALAXY_GEAR`: the suit's three and the `head`), the Galaxy colour in its
  palette only then. The hero robot's helm takes a `crest` (`h`, `w`, `from`, `to`, `peak`, `sweep`, `group`, `edge`). A hero without gear,
  and every page without it, is as it was.
- The stars are held in the view by default (a window onto space the piece moves over); the piece-anchored field (the
  stars riding on the armor) is one setting away while the look is chosen.
- The parts as play (`gameworld/galaxy-gear.js` `galaxyGearRule`): without the boots Galaxy Boy has no air dash and the
  boots give it back; the buster makes the tap a double shot (two rounds a press), hits harder at the second charge
  (80 for the card's 50) and adds a third, the GALAXY SHOT (held 2.5 s): a dark starfield orb in a violet halo, bigger
  and harder than the full charge, that PIERCES every foe in its line (a round's `pierce`: each body it meets struck
  once, the round flying on at its height till a wall or its life ends it); the chest halves the damage he takes (`rule.armor`, read where every blow's damage is counted, at a foe's
  touch and in a side map's energy) and carries Galaxy Crush; the head marks the ceiling break (its gate is still to
  come). XenoJager and Vampire Sonata, also on the Galaxy Boy feel, are unchanged: only a game that hands out the gear
  reads it.
- GALAXY CRUSH (`worlds/controllable/crush.js`, `crush-view.js`): the hits he takes fill it, eight to full, a block a hit
  in the side map's HUD beside his energy; full, B (L3 on a pad) sets it off. He floats where he stands, invincible,
  while a black hole opens behind him (a black horizon, a hot photon ring, a violet accretion disk swirling round it,
  the screen's stars spiralling in, the light round it drawn away); at its beat it bursts in a flash and a violet
  shockwave, a nuke striking every foe on the screen for 120, then falls in on itself and he drops back into play.
  The bus hears `crush:ready`, `crush:on`, `crush:burst` (what it struck) and `crush:off`. Only a page whose hero carries
  it emits any of it.
- In full gear (all four parts) Galaxy Boy is no longer green under it: his suit turns a plum violet in the gear's own
  key (`GALAXY_SUIT`: the armour the gear leaves a deep plum, the bodysuit a dusty lilac, the rims a pale lavender as
  the gear's light is), his red gem kept. A part short, his green.
