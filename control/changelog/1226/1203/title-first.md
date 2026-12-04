### A game started in play opens on its title when it has a front

- **A world that starts in play and names its own `front` opens on its title screen** (`game/flow.js` `startInPlay`,
  `{ title: true }`).
  - A world laid from a sentence starts in play: its opening cutscene, then straight into the first level, with the
    title only where quitting goes back to.
  - A front is the creator asking for a title screen, and the front move already promised that the exported game
    "opens on it". It did not: the opening still came first, and the title was seen only on the way out.
  - Now such a world starts at its title, or at its attract ("press start") when it has one.
  - Its Start (New Game once there is a save) plays the opening cutscene, then the first level, and a name is asked
    after it where the game asks one.
  - Its Continue goes on to the save's level without the cutscene.
  - Nothing idles back to the opening.
  - A world with no front of its own starts in play as before.
- **The Fable of Artesia's slice is given its front**: the hero-pose start screen with Artesia on it, her game's name
  and its menu. Its Start plays the story's slides, then the coast road.
- **Gates.**
  - **Machine:**
    - The flow starts at the title. Start plays the opening, then the first level; Continue goes to the saved level;
      the flow reads clean.
    - A world with no front still starts at its opening.
    - `test:changed` passes.
  - **Eyes:** the person opens the game on its title and starts it. Not claimed here.
