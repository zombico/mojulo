# Steel Serpents · Hidden Jericho

From `control`, run `node scripts/spikes/jericho/build.mjs --no-cast --check` to read the campaign, verify progression and print the dungeon laws and resolved brief without rendering. Use `--level prototype-bay-1 --out jericho` in place of `--check` to render a page. The build script lists the cast and full game options.

## Held menus

Tap **G** or **D-pad up** to switch between empty hands and the last equipment selection. Hold the same control for the right-hand list, or hold **H** or **D-pad left** for items on the left. Browse with the arrows, mouse wheel or right stick. Release to confirm. Backspace or the controller’s east face button cancels while held. A quick tap opens no panel.

## Editing the descent

- `prologue.json` owns the logical fortress, its doors, terminal grants and the page alias for the concealed core. `world.json` owns playable chapters, objectives, scenes, the motivation mix and room layouts. The supply boat is part of the opening. The return stair is geography and dialogue in this prologue. There is no playable return chapter.
- `compileDungeonPages` checks the ordered shell against the critical path, then binds each space to a page. The lifts stay inside one logical fortress. Completion of earlier chapters stands for the earlier grants. Opening a late HTML page directly assumes the previous chapters are complete.
- A terminal names a use scene whose completion is an ordered objective. The final insertion also names its immediate follow-up. Optional `earlyUse` lines explain a premature interaction. Standalone scene reviews bypass the generated task condition.
- Keep the approach and reveal lighting authored. Interior night shade follows the brief and depth unless the building specifies it. The seeded `stations` layout leaves a central aisle. Adjust `fill` to vary how many complete stations appear, `spacing` for the distance between banks and `lane` for passage width. Check the final plan with the machines in place.

## Guard casting

The default build uses the saved cast. In-memory builds and rehearsals resolve those same recipes inline. A partial `--garrison` override replaces only the named roles. Use `--no-cast` for stand-ins. Run `node scripts/spikes/jericho/build.mjs --inline-cast --check` to check named roles, including reinforcements and characters who start on the floor, before rendering.
