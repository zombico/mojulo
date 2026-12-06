### Artesia's demo runs on to the storm dragon

- **The ruins straight on to the storm reef.** The demo's Lagoona is the harbour village, the shore road, the drowned
  ruins and the storm reef (`ISLAND_DEMO`, `islandRegionLevel(R, { demo })`); the lagoon town and the reed flats stand on
  its horizon, and their people and errands wait with them (`islandFolk(folk, demo)`).
- **A lair reached down a cave run.** A zoned map's glyphs may say `lair: { run: { <foe>: n }, find? }`
  (`readLairRun`; refused off a zoned map). Its boss's lair is then the last of four chambers: a mouth she comes in at, a
  hall where the band stands, a niche off it holding the find, and the lair. The boss guards the lair (the mind's
  `guard` motive) and takes no move until she comes into its room. Its name and health go on the HUD only once she first
  comes into its room (`rule.boss.meet`). The chase faces the boss only while she stands in its room (the camera's
  `faceIn`, emitted only when asked). The page is won by the boss down, not the band. Ceres's storm reef has a run of
  three goblins and a healing draught (`ISLAND_LAIR`).
- **A cave's walls are felt.** The run's chambers and tunnels are walled with box colliders (`lairRunWalls`): a ring
  round each chamber, broken where its tunnels come in, and a wall down each side of each tunnel's lane. A cave's faces
  are only a skin the walker finds its floor on, so she used to climb a tunnel's curve and fall out of the world.
- **A dragon fight that can be lost.** The hero in a lair is hittable and the lair's game carries the field's
  fail-on-death. Each blow the boss lands counts as a hit (`counts`). Before this, a lair's hero could not be hurt.
- **A flat floor stays flat on the page.** The page's z-fight stagger (`decollideFaces`) reads overlap off bounding
  boxes, so a floor tiled in rings, or tiles turned at a slant, chained a step a tile. A lair's flat floor rose 3 m into a
  bowl no foot could climb into. A stack now climbs at most `STAGGER_MAX` steps: real stacks are a few deep, and only
  pages that had the runaway change.
- **A start screen before anything loads.** Ceres opens on "Press any key", then its title: Artesia posed large on the
  hero-pose card, the game's name set huge behind her, its tagline and its menu (Continue, New Game, Levels, Options,
  Credits). New Game plays the opening (`CERES_FRONT`, the light shell's `front`). The creator's own front wins.
- **An ending after the dragon.** Clearing the storm drake's lair plays Ceres's ending, two slides in the story's
  `ending` slot (`CERES_ENDING`): the drake climbing free into the storm, then the road on to the citadel and the end
  of the demo. Then the end card, "The storm drake is free" (`CERES_FRONT.end`), and the credits.
- **The dragon is felt.** A counting boss's blow takes twice a foe's touch (`bossBlowCost`, `bossBlow`), matched on the
  boss that dealt it. A boss met down a cave run says so on the bus the first time she comes in (`boss:met:<id>`, from
  `castFacts`), and its name is a banner then (`bossEntrance`). Bosses not met say nothing new.
- **Her hearts and her draught in the lair.** The lair now carries her inventory and her HUD as the field's levels do
  (inventory.js, hud-grammar.js): her hearts, the quick item on its key and the bag. The draught in the niche can be
  drunk mid-fight. Before this, the lair drew a plain health bar and had no quick key.
- **The boss's bar on the hearts HUD.** The action-adventure's HUD (hud-grammar.js) takes `boss: true`: the level's
  boss, its name and its health with a mark between its phases, across the foot once it is on the field's HUD. Clear of
  the compass and the objective at the top, where the old HUD's boss bar overlapped them on a narrow window. The lair
  asks for it; no other level's page changes.
- **A hearts-HUD level fills its window.** A World page sized its frame to its studio size (1120 × 780, narrowed to the
  window's width) unless it was a mission or a mech frame, so in a short window, the game shell's iframe included, the
  foot of the page was cut off: the bottom of the view, the minimap, the boss's bar. A level whose HUD is the grammar
  lays it over the window as a mission does, and now fills the window as a mission does.
- **One journey, complete only at its end.** The action-adventure's hero row says its levels are one journey
  (`journey`): no level shows its own "level complete" card (`complete: false`, as a mission's). A level left by its way
  on goes straight to the next as it loads, and the game says it is complete only on its end card, after its last level
  and its ending. Ceres plays from the coast road to the storm drake with no card between.
