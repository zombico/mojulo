# E07 · Exports and Recovery

Choose the person who will receive the result and the action they need next. Run these examples with the installed `mojulo-world` command or substitute `node world/cli.mjs` in a checkout.

| Recipient | Command after `mojulo-world port` | What continues |
| --- | --- | --- |
| Creator | `export layout.json` | Use `mojulo-world fresh create layout.json` for the same definition at turn zero. |
| Operator | `export --browser moment.json` | Import a public checkpoint into a new native or browser save. |
| Player | `export Play.html` | Open the trusted page offline. Save a new copy to take later progress with you. |
| Web publisher | `export --web site` | Serve the whole site folder or open index.html. |
| Desktop builder | `export --desktop app` | Electron project with game.html and the same portable runtime. Requires Electron. |
| Both publishers | `export --handoff release` | Web and desktop receive identical HTML from one read of the save. |
| Owner | `export --private vault` | Private directory with the active databases and host credential. Keep it off public hosts. |

## Continue an offer in another process

Use new destinations outside existing saves and deployment folders.

```sh
mojulo-world port create harbour
mojulo-world port learn Ren signals
mojulo-world port walk Tower
mojulo-world port learn Bea dispatch
mojulo-world port walk Desk
mojulo-world port offer W
mojulo-world port export --handoff release
mojulo-world --handoff inspect release
mojulo-world successor import release/web/index.html
mojulo-world successor accept W
mojulo-world port look
```

East still holds duty in port on turn 5. West holds duty in successor on turn 6. The water has not moved. A recipient can also import the checkpoint named by handoff.json or use the definition to begin a new watch. Later actions in a browser profile stay there until the player downloads a new checkpoint or playable copy.

## Inspect before sharing

`mojulo-world --handoff list` describes the supported formats and scene adapters. Use `mojulo-world --handoff inspect PATH` on a definition, checkpoint, player, tagged game, Visit, scene handoff.json, pristine target folder or paired release. Inspection reads files without executing them. The package API exposes handoffOptions(), inspectHandoff(path), exportTargets(save, destination, target) and the asynchronous snapshot(save, destination). Choose web, desktop or handoff for target. The default is handoff.

A target receipt names the entry, recipient, next action, checkpoint, definition, turn and revision. Inspection checks the exact file set, recorded SHA-256 digests, shell, matching data and the common player in paired releases. Check the pristine copy before adding dependencies, domain files or deployment metadata. A receipt does not authenticate the author. Only run code from a trusted source. Native import reads checkpoint data from returned pages and rechecks the reconstructed save. Review authored content and embedded recipes before sharing, including names, observations, history and character data.

For static hosting copy the contents of web/ including notices and .nojekyll. Keep the desktop project separate. In a trusted working copy of desktop/ run `npm install` then `npm start` on a graphical machine. The project targets Electron 44. Signing, installation, service configuration and remote deployment are separate steps.

## Recover privately

```sh
mojulo-world port export --private vault
mojulo-world --handoff recover vault recovered
mojulo-world recovered look
```

Use a trusted local save or backup. Recovery copies the committed regional databases and host files into a new directory. Unrelated files and discarded regional copies stay behind. The backup remains available. Inspection recognizes a private directory by delta.sqlite without reading its contents or testing recovery. This is a world backup. Back up Studio library assets and account data separately.

## Other entrances

- For a [game Visit](GAMES.md), use `mojulo-world --game resume RELEASE.html VISIT.html NEW.html`. The release supplies code. A different gameplay revision cannot continue the Visit.
- For supported scenes, use the existing export_model tool. Godot, Blender, Unity and Unreal receive assets and level information. The inspection command recognizes their version-zero handoff.json records. It does not open or validate engine projects. A model, drawing or STL carries no playable turn.
- Web and desktop exports here use the installed world runtime. The existing export_game tool keeps its own game sources and uses the same desktop shell.
