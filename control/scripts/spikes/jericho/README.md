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

### Coral movement rehearsal

From `control`, run `node scripts/spikes/jericho/movement.mjs movement.html` and open the resulting page.
Both lanes run the same 12 seconds of inputs through the infiltration controller at 60 Hz.
The baseline lane uses the default infiltration settings. The revised lane reads
`hero.moves.movement` from `cast.json`. The `stealth-operative` profile requires the actor's
own sprint clip and uses fitted strides for upright motion.

The rehearsal uses Coral's wardrobe, hair and clips on the lightweight rehearsal body.
The close and elevated inspection cameras stay outside the body through prone.
The campaign still switches to first person for crawling. The timeline supports seeking,
pausing and slow motion. The two cameras follow each lane independently, so use the
floor markings to compare travel.

For the obstacle course, run `node scripts/spikes/jericho/movement.mjs --parkour parkour.html`.
The three stations reset independently at 0, 3 and 7 seconds. They compare a 0.95 m vault,
a 1.85 m standing climb and a falling catch on a 3.2 m ledge with a shimmy and pull-up.
Run into the low barrier or keep pressing into the taller wall while upright.
Crouching or crawling keeps Coral in cover. The profile fits the climb to the lower
of the two wrist heights at each key and times the vault tuck to the obstacle depth.
These are root motion adjustments. Individual fingers and feet can still drift.

### Camera rehearsal

From control, run `node scripts/spikes/jericho/camera.mjs camera.html` and open the result in a desktop browser. The room uses Coral's movement rig and the operative camera on a small obstacle course without encounters. Select a station, move with WASD and use the arrow keys or click to capture the mouse. Esc releases the pointer. B switches between the original and assisted views at the current position and yaw. Home recenters. Arrow look and comparison buttons are specific to this room.

The stealth-operative profile enables `camera.tactical`. Its distance is in metres, elevation in radians, delay in seconds and mouse gains in radians per pixel. The follow rule keeps yaw under player control while moving. After sustained movement it can align to Coral on release if look input has been quiet. Home, middle click or R3 requests a smooth reset. The renderer adjusts height and distance for clearance without steering movement.

### Contact rehearsal

Run `node scripts/spikes/jericho/contact.mjs contact.html` from control. The two stations replay fixed 60 Hz inputs on Coral and a stationary practice partner wearing the sentry outfit. B restarts the current action with the other animation pass. Switch between side and follow cameras, pause, or use half speed. Manual mode uses J for a light punch, K for heavy, E for the paired action and R for reset. These shortcuts are local to the rehearsal. The campaign keeps the existing inputs.

The operative profile opts into `fistActing` and `takedown.paired`. The former retimes the existing strike clips, with a brief contact hold and a separate reaction on confirmed hits. The latter reserves the partner for the duration of the approach, turn and release. The regular knockout system owns the fall, sleep and recovery.

### Rehearsing from MCP and the CLI

From `control`, use the same arguments you would send to each MCP tool. The sample rooms need no saved campaign.

```sh
node scripts/mcp-stdio.mjs call get_motion_vocab --json '{"id":"rehearsal-studio"}'
node scripts/mcp-stdio.mjs call design_game --json '{"rehearse":{"study":"camera"}}'
node scripts/mcp-stdio.mjs call forge_motion --json '{"direct":{"arc":"suspense","seed":42,"moments":[{"type":"intent"},{"type":"release"},{"type":"reaction"}]}}'
```

Open the returned HTML path. Swap camera for movement, traversal or contact to change the 3D room. Set `rehearse.actor` to a minted humanoid sketch ref to bring your own actor. Realistic actors use a practice proxy with their outfit, palette and clips. Use `world.player` in an infiltration recipe to adopt the settings. See the movement-profiles card for clip names and overrides.

For a scene, pass the returned `direct` object to `design_game` inside `rehearse` with study `performance` or `cutscene`. This gives you a scrubber for timed cues. To make a film, review the cast and sets in the returned film order before submitting it through `forge_motion`. A three-moment plan also returns a `create_exhibit` request that transfers the two cut fractions to the pendulum film.

For shot comparisons on a built world, start with the cinematography card. Keep the seed to reproduce a take. Change it to explore another composition. Only submit the returned `apply` request after reviewing the sheet, since it replaces the world's shoot plan.
