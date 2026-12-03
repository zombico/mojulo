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
