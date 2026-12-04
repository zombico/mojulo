### The README opens on mojulo in a nutshell

- **A new banner** (`docs/images/nutshell.png`) replaces the New York aerial at the top of the README and the npm page:
  the wordmark as the brand's white dot relief over a world mojulo made (a harbour island's city at dusk, seen
  from the sea, so the white has the dark under it), and under it one frame in three steps, your idea, one studio
  (design, heroes, worlds, music, film) and a game to play. It reads at the width npm shows it.
- **The README opens on the banner** (it carries the wordmark, so the page's own title goes), then a new opening: a
  game made with your agent from the idea to a first level you play, the studio behind it (its design, heroes, worlds,
  music and cutscenes), the handoff to a team's engine, and the smaller things the same studio makes. The npm page
  opens the same way.
- **It is remade from its runner** (`docs/images/src/nutshell/run.mjs`): the landscape's recipe is kept whole
  (`landscape.json`), minted, shot from one camera, and the banner snapped over it in the mojulo-ai site's look.
- The README media runners' `captureWorld` takes `frames` (the same camera drawn that many times, so a city's buildings
  are on the page) and hides the World page's orbit hint when it is written across several spans.
