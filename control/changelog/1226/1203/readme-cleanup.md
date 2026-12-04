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
- **The README is laid out as worlds, characters, then gameplay.** The 3D objects section is set aside, and homes, rooms and exhibits move to a short "More than games" after the export.
  - Worlds opens the page and is told as procedural generation in layers, each reading the one before: the look from a sentence, the hour's light, the ground read from the land, what grows on it, towns on it, zones seen on each other's skylines.
  - Characters shows a grid of generated heads (`docs/images/character-heads.jpg`: seven anime heads from their archetype words (one with spiked hair), each in an outfit for the part, drawn cel-shaded with an ink outline; six realistic faces rolled from a seed, a people and an age, each in an outfit of its own). It says how faces are generated and shows a male and a female body, then the same pair recast as saikyo, front on at their heights and unlabelled (`docs/images/body-types.jpg`, from the body-study panels). Outfits and moves become one smaller row; weapons, gear and vehicles are no longer shown there.
  - A new "How characters move" follows Characters: `docs/images/stick-rig.jpg` (five panels: the stick, each joint's range, a pose from words, the skin bound to its bones with a joint's ring shared, one pose on an adult, a brute and a chibi), drawn from `figure-vajra.js`, `figure-posing.js` and `figure-cast.js` by `docs/images/src/stick-rig/run.mjs`. The npm page gets the same section in three bullets. It says poses and moves are directed in conversation, and that templates are saved tunings (`gameworld/feel/cards.js`) a game sets its own numbers over or blends between, open to change.
  - Gameplay says how a feel's numbers make the game (a platformer's, a soulslike's) and how each level is sized from the hero's measured jumps. "Made with mojulo" becomes "Start with these templates": each game is a template a new game starts from, keeping its structure and feel while its name, hero, world and story are the person's.
  - The templates are a grid of three across with smaller pictures, so more fit. Each card says the kind of game, the games it is after (Armored Core; Mega Man X and Metroid; Devil May Cry and Bayonetta; A Link to the Past; Metal Gear Solid; Dark Souls) and what its tuning carries, not the game's story; each is called a demo, a first level. Steel Serpents is just "Steel Serpents", Hidden Jericho dropped here and on the npm page.
  - The export section opens on the game bible and on targeted changes: only what a change touches is remade and comes back for review, hand edits are left alone, and a re-handoff replaces only mojulo's own folder.
  - "More than games" opens on homes and rooms, then a new "Useful things": `docs/images/everyday-objects.jpg` (a wall hook, a phone stand, a lidded box, a Raspberry Pi case, a storage bin, a bolt with its nut and washer, meshing gears, a motor and its pulley), each an OpenSCAD solid from the recipe book or a few lines over the mechanical library, remade by `docs/images/src/everyday-objects/run.mjs`. Exhibits follow.
  - Get started no longer suggests a plywood chest of drawers or a sword and shield; it suggests a case for a Raspberry Pi.
  - The body-types paragraph, here and on the npm page, no longer names heroic or chibi.
  - Contributing is one line pointing at CONTRIBUTING.md; the recipe-book pitch and the maintainer's stance live there.
  - The Steel Serpents alt text calls Coral "him", as his recipe does.
  - The npm page follows the same order, in words.
