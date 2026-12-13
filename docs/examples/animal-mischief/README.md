# Animal Mischief

The quick rail makes a single third-person neighbourhood raid. Grande starts with a backpack. Steal the pastries along the walk and reach the far side with the full haul. The third sighting ends the attempt.

```js
design_game({ quick: { goal: 'animal-mischief', world: { id: 'maple-mews', seed: 7 } } })
```

The quick goal accepts `guards`, `guard`, `alarms`, `pickup`, `hero` and `geotown`. The default town uses the bay-and-gable pattern and leafy streets in the Annex neighbourhood layout. For a different lead, pass `hero: { mascot: { facets: { style: 'feature', animal: 'fox' } } }`. Pickups use the walk's intermediate stops and avoid guard posts when possible. The exit checks the number of items placed.

## Grande Trash Panda · The Bun Run

The offline example stages a more elaborate set of interactions on a particular street. It uses the town generator and rigged mascot from the same recipe. Its patrols, props, activities and skyline are specific to the example. The generic quick goal uses Mojulo's bag, watcher and exit mechanics.

From a checkout with control dependencies installed, run

```sh
cd control
node ../docs/examples/animal-mischief/build.mjs Bun-Run.html
```

Open the resulting file in a WebGL 2 browser. The file embeds its model, geometry and Three.js runtime. It makes no network requests. The builder can also take a prebuilt Grande GLB and a cached street scene after the output path. Keep the example's town seed and flat ground when editing its street unless you also move the activities and cover in `control/lib/graph/gameworld/animal-mischief/block.js`.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Move | WASD or arrows | Left stick |
| Turn camera | Drag | Right stick |
| Dash | Shift | Right bumper |
| Interact or hide | E | South button |
| Chatter | Q | West button |
| Pause or resume | Escape | Start |

On the minimap, gold marks errands, red marks neighbours, green marks bins and cyan marks home. The white line points along the camera. Hedges block sight. Chatter draws nearby neighbours toward the sound for four seconds. If the attention bar fills, Grande returns home. The third sighting resets the errands. Complete all three, then interact at the den to finish.

## Annex corner at dusk

For a walkable visual study with the Grande mascot and the same GeoTown seed, run this from control.

```sh
node ../docs/examples/animal-mischief/build.mjs Annex.html --corner
```

Open the file in a desktop WebGL 2 browser. Keys 1, 2 and 3 reset Grande and the camera at the porch, lane and crossing. Press H to hide or restore the controls. Press N to switch between dusk and 1 AM at the current camera position. Use `--night` in place of `--corner` to start at 1 AM. Move with WASD or arrows, hold Shift to dash, drag to turn and scroll to zoom. From the porch, back up and turn right to go around the houses. Approach the wooden ramp from the lane to get onto the garage.

The foreground uses hand-placed instanced geometry, generated textures and a static shadow map. GeoTown provides the outer streets. The study isolates lighting, scale and walking routes. The latch, residents, birds and streetcar are scenery. Omit `--corner` to build the original Bun Run mission.
