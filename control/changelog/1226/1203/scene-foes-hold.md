### The foes hold while a scene plays

- **A level's scene holds the foes as well as the player** (`scene/channels/scene-channel.js`). A scene already took the
  player's input while it played, but the foes' minds went on.
  - In the Fable's coast road, Artesia was walked into the goblins' ambush and held there for Rhayu's cry for help, and
    the goblins cut at her while she could not answer.
  - Now the world's AI switch (`aiEnabled`, the practice room's "AI attack" switch) is off from a scene's first frame to
    its last. No mind seeks, swings or fires while it is off.
  - The scene's own walks, blows and beams are the cast's, and play on.
  - When the scene ends the switch is given back as the scene found it: a player who had turned the foes off keeps them
    off.
  - Only a page with scenes carries it.
- **Gates.**
  - **Machine:**
    - In Chrome, a hunter six metres from the heroine stands where it stood while a scene's line waits for a press, and
      closes on her once the scene is skipped. Without the hold it came on through the scene.
    - `test:changed` passes.
  - **Eyes:** the person plays the coast road's opening. Not claimed here.
