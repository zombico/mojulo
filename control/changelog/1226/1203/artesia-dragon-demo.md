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
- **A title menu in title case.** The light shell's title menu draws its entries capitalized (Start, Levels, Options,
  Credits) by CSS alone; the entries' words, which the flow and its tests read, are unchanged.
