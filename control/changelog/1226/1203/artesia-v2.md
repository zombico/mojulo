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
- **Ceres is an island, with the citadel at its centre** (`ceresIsland` in `gameworld/artesia.js`, now the fable
  rail's world). Its megaworld is a mandala rather than a chain:
  - the coast road is the outer ring and Lagoona the shore beyond it;
  - Athlan, Letzo and Khabar are the ring of lands round the middle;
  - the Imperial City is its one-zone core, painted as the `citadel` on its mountain.
  - Every zone's horizon has the citadel at its true bearing, painted finer than the other landmarks (`BACKDROP_RANKS`
    `landmark.citadel`), so from anywhere on the island the walk has the castle ahead or beside it.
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
    - The island composes and its horizon laws pass.
    - A dense map's sketch laws (pace, dead air, interest) pass and it is deterministic.
    - `test:changed` passes.
  - **Eyes:** the person looks at the citadel, the six slides, the citadel on Lagoona's skyline and the slice played.
    None of that is claimed here.
- **Not yet:** the exported game still ships every zone as a level. Exporting the Lagoona slice alone, with the
  other zones only on its horizon, is the next step.
