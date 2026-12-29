# One Game, Many Entrances

A creator can publish a game again. A player can return to a moment in it. Those operations change different histories. E03D gives both the Studio and the recipient a way to tell which game they have.

| Entrance | What identifies the rules | What the player keeps |
| --- | --- | --- |
| Stored world levels, live or exported | Game ref, normalized manifest, resolved contracts and source dependencies at shell assembly | Play slots, seen steps and level progress in that browser origin |
| Stored arena, live or exported | Same resolution, including shared maps and city landmarks | Local progress and the shell's portable save JSON |
| The Survey | Verified project page and recipe. The edition number records creator history | Mission clock, rules and run in a Visit |
| Kurotani | The Last Bell and Village Beyond the Gate each have a distinct game ID and original page digest | Chapter, combat, decisions and clock in a Visit |

## Start or return

Open a published game in a browser with WebGL 2. In Kurotani, **M** opens the map. Choose **Save visit** and open the downloaded HTML to resume. In The Survey, **P** starts the mission and pauses it for saving. Each reopened Visit advances the generation on the next save. A player can also use the installed Node 24 CLI.

```sh
mojulo-world --game inspect Village.html
mojulo-world --game inspect Visit.html
mojulo-world --game resume Village.html Visit.html Return.html
```

Use your own fresh E03D release as the first file. The command checks its original page digest and takes only the declared Visit data from the second file. It writes a new page once, retaining the first file's code and the second file's generation. No saved world directory or Studio database is needed. The browser still runs the game's own restore checks. Inspection reads metadata and checks transport fields. It cannot certify a player's history, prove authorship or make an arbitrary game safe to run. Use trusted games and saves.

## Publish from a checkout

Run from the repository root on Node 24. The release builders and assets live in the checkout. Substitute `node world/cli.mjs` for `mojulo-world` there.

```sh
node research/1228e/games.mjs ward Village.html
node research/1228e/games.mjs bell Bell.html
node research/1228b/studio.mjs new Survey
node research/1228e/games.mjs survey First.html Survey
node research/1228b/studio.mjs revise Survey 1 '{"boostSpeed":41}'
node research/1228e/games.mjs survey Faster.html Survey
node research/1228b/studio.mjs restore Survey 2 1
node research/1228e/games.mjs survey Restored.html Survey
```

A Visit from First can return through Restored because edition 3 restores the exact page from edition 1. Faster has different rules. Keep the original archived pages and their receipts. Historical Visits can still open themselves. They lack the revision required for this transfer. The original Visit kit and release builders remain unchanged.

## Stored games

Open the stored game at its Studio play URL or call `export_game`. Inspect the exported `game.html` with the command above or read `gameplay` on the tool result. The `mojulo.game/1` receipt in the shell is available before play. The game world owns the outcome. Cosmos design settings, the export's short manifest hash and Prime World ticks have separate roles.

The revision is conservative. Editing a resolved source row, including presentation in the recipe, can give the game new slots. Reverting to identical source under the same ref brings the earlier slots back. Changing served URLs, folder paths or baked plates alone leaves the revision intact. Reload after editing live levels. The receipt identifies what the shell resolved at launch and cannot freeze a running server. Keep an export to preserve a playable build.

Browser storage is local to its origin. The same revision on another machine does not synchronize slots. Older title or campaign keys remain untouched. Unlabelled arena saves cannot identify the producing game and are refused. Direct shell previews, separate tabletop and other specialized exporters retain their existing behavior. A stored game's JSON and a standalone Visit have different restore paths.
