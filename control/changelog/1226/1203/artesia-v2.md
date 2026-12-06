### Artesia v2: a castle on its mountain, a painted opening, a denser slice

- A new painted landmark, the `citadel`: a castle on a mountain, drawn in two-point perspective as the desert
  stronghold is (its own station, `CITADEL_STATION`).
  - **The mountain** is a ridged height: a cliff crown under the walls, spurs and gullies down its slopes, grass in
    its hollows and woods at its foot.
  - **The castle** on its summit has an eight-sided curtain wall with merlons, a gatehouse toward the eye, a keep with
    four turrets, and a great tower whose spire is the highest thing on the card.
  - **The tower tops** vary, dealt by the seed: cone, dome, onion, a battlemented parapet, or a square shaft under a
    pyramid. The gate's pair are battlemented.
  - It carries its own mountain (`LANDMARK_FOOTED`), so a horizon stands it at its zone's full height, and it rises
    the highest of the landmarks (`FAR_RISE.citadel`).
  - Additive: no existing landmark's paint or key changes.
- **A story slide's picture painted from words.** A slide may say `plate` beside `say`
  (`matte-paint/story-plate.js`), and the picture is composed as a matte painter composes one:
  - the background from the studio's painters: the sky at an `hour` (day, dawn, dusk, night, storm) with its sun or
    moon, the weather's clouds, `ranks` of mountains with snow on the back rank, the `sea`, a `far` thing (a citadel,
    a keep…), a `wood`, the near `ground` and a `road`;
  - over it, silhouettes rimmed by the light: a `figure` (an exile, a guard, a wizard, a prince), `dragons` wheeling
    round the summit, a `crystal` prison with the prince inside, and a `glow` at the summit.
  - The recipe keeps the words. `export_game` paints each plate into `assets/story/` (1280×720) and points the shell's
    slide at it (reported as `story_plates`); the studio's `/game` page loads each from a new `/story` route that
    paints it on request.
  - A slide with its own `art` keeps it, and a game with no plate is unchanged.
- **The Fable of Artesia's opening is no longer blank.** Its six slides are painted, the citadel in every one:
  - the kingdom by day under its dragons;
  - Artesia at her post at dusk;
  - Olric's storm with the Amber burning at the spire;
  - the prince in his crystal at night;
  - the exile on the road away;
  - her return to the shore at dawn.
- **A slide's people are the game's own, drawn as the game draws them.** A plate's figure may name a character of the
  game (`who`: the hero or a cast member; `wear`: one of the hero's wardrobe skins; `view`: how it stands), and the
  crystal may name who is shut in it.
  - The game settles each name to the sketch the run makes of that character (`castPlates` in `game/flow-plates.js`).
  - When the plate is painted, the character is cut out of its own figure as the start screen cuts its subjects out
    (`subjectCutOut`, shared from `game/front-plates.js`; `matte-paint/story-plate-cast.js`). It is laid where the
    silhouette stood, lit a little by the hour, rimmed on its sun side, with a shadow at its feet. In the crystal it
    is seen through the glass.
  - An anime hero stays anime on the slides: the Fable's opening shows Artesia at her post in her guard's red, Olric
    in the storm, Casval inside the crystal, and Artesia in the exile's cloak walking away at dusk and home on the
    shore at dawn.
  - Where a character cannot be cut out (it is not made yet, or there is no browser), its silhouette stands and the
    export says why (`story_plates.says`).
  - A plate that names no one reads and paints as it did. The start screen's cut-outs and their cache are unchanged.
- **A slide's people stand in a stage built in 3D.** A plate may name a `stage`, a domain of the storybook cube
  (`matte-paint/story-cube.js`, a small geocube in the plates' look: a meadow and its worn way, a sand shore, the
  castle's great hall and its dungeon). The stage is shot with the character in it, at its idle (`matte-paint/story-stage.js`).
  - The camera is solved from the plate's words: the horizon on the plate's horizon, the feet where the figure stands,
    the figure's height its `size`.
  - Outside, the character stands where the ground between it and the camera is evenest, so the grass does not hide
    its legs; on the road it stands on the way itself. Only the near ground and the character are kept (matted over
    black and white, the character masked by a shot of it alone): the painted sky, mountains, far citadel and wood stay
    the plate's, and the stage is lit by the hour.
  - Inside, the room is the whole picture. A stage may carry its own colours over the cube's and be laid darker than
    the hour: the dungeon is cold dark stone.
  - The Fable's opening: Artesia at her post in the meadow, Olric in the castle's great hall, Casval's crystal in the
    castle dungeon, Artesia on the road toward the citadel at dusk and on the shore at dawn.
  - Where the stage cannot be built (no browser), the plate falls back to the cut-out on painted ground and says so.
    A plate that names no stage paints as it did.
- **Ceres is an island, with the citadel at its centre** (`ceresIsland` in `gameworld/artesia.js`, now the fable
  rail's world). Its megaworld is a mandala rather than a chain:
  - the coast road is the outer ring and Lagoona the shore beyond it;
  - Athlan, Letzo and Khabar are the ring of lands round the middle;
  - the Imperial City is its one-zone core, painted as the `citadel` on its mountain.
  - The citadel is painted finer than the other landmarks (`BACKDROP_RANKS` `landmark.citadel`) and rises 160 m, the
    island's highest ground (`megaworld.far`), so it stands at its true bearing on the coast road's and Lagoona's sky.
    From Athlan and Khabar, Letzo's hills hide it.
  - The bible's Regions tab draws a mandala as it draws a chain.
- **A denser world map** (`worldMapLevel`'s `dense`, its words `DENSE` in `gameworld/world-map.js`): every block
  holds more to do than its walk.
  - **The beats:** an ambush where the way comes in, a secret off the way (an item), the town's folk to meet and its
    inn to rest at, a word in the opening block, and a last fire below the climb.
    - A block that opens on a gate's fight has its ambush before that fight, so the pace keeps a breath after every
      peak.
  - **The play layer:** cover round every fight, the ways littered with things to go round or over, a banner at each
    vista, a cairn at the climb, and fire round the climax. Every piece is laid by the map's own dice.
  - Ceres's regions are dense, four blocks to a zone with no plains between, so a block is a place with things in
    it rather than a stretch of road.
  - Its folk follow the town's new letter (`islandFolk`).
  - Off by default: a map not asked to be dense is unchanged.
- **Gates.**
  - **Machine:**
    - An absent plate adds zero bytes.
    - Flow validation accepts and refuses a plate.
    - The island composes and its megaworld laws pass. Its horizon laws advise: Lagoona's sky carries reciprocity,
      depth and overlap notes, as it did before the slice.
    - The slice builds only its zones, its pages' horizons equal the whole island's, the citadel is on each, the
      storm shard drops in the lair where the game ends, and a slice that is not joined, misses where the world sets
      out or keys a gate from outside itself is refused.
    - A dense map's sketch laws (pace, dead air, interest) pass and it is deterministic.
    - A plate's cut-out is laid deterministically, and every name in the Fable's opening settles to a figure the run
      makes.
    - The stage's camera puts the feet and head on the rows asked; the storybook cube reads; a stage is laid
      deterministically, and inside it no sky shows.
    - `test:changed` passes.
  - **Eyes:** the person looks at the citadel, the six slides with their cast on their stages, the citadel on
    Lagoona's skyline and the slice exported and played.
    None of that is claimed here.
- **A megaworld can be built as a slice** (`megaworld.slice` in `gameworld/megaworld.js`): the zones it names are
  built and played, and the rest stay in the rings only for the world's layout and its horizons.
  - A zone left out is never built: no pages, no foes of its own, no way on a page to it. Its far look is read from
    its level's words, so every built page's horizon is the same as the whole world's.
  - The key a way off the slice opens is still found where it lies: a dragon's shard is still its reward.
  - The game ends at the slice's deepest zone, on its goal's page: a boss's lair, or a zoned map's page holding its
    route's end. A whole world's end now lands on that page too, where it landed on the zone's first page.
  - A skin whose unlock is a key that lies only in zones left out is not made and not on the wardrobe menu
    (`wardrobeOf` in `gameworld/hero-wardrobe.js`).
  - The readout's megaworld laws name what is built and what stands on the horizon only.
  - A slice must hold where the world sets out, be joined through its own zones, and find inside it the keys its
    gates need; the world says so when it does not.
- **The Fable is built as its slice** (`CERES_SLICE`): the coast road and Lagoona, played to the Storm Drake's lair.
  Athlan, Letzo, Khabar and the citadel stand on their horizons. The game makes only the slice's pages, and of the
  hero's skins only those the slice can unlock (the parade, the tidewalker the storm shard opens, and the exile's
  cloak). Lagoona's sidequests are placed; the other regions' wait with their regions. `ceresIsland(world, { slice: null })` builds the whole
  island.
