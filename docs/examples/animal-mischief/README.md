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

## The Annex from dusk to 1 AM

For a walkable visual study with the Grande mascot and the same GeoTown seed, run this from control.

```sh
node ../docs/examples/animal-mischief/build.mjs Annex.html --corner
```

Open the file in a desktop WebGL 2 browser. Keys 1, 2 and 3 reset Grande and the camera at the porch, lane and crossing. Press H to hide or restore the controls. Press N to switch between dusk and 1 AM at the current camera position. Use `--night` in place of `--corner` to start at 1 AM. Move with WASD or arrows, hold Shift to dash, drag to turn and scroll to zoom. From the porch, back up and turn right to go around the houses. Approach the wooden ramp from the lane to get onto the garage.

One second advances a minute in town. The evening runs for six minutes, or one minute at 6×. Scrubbing pauses the clock. Play continues from there, and Replay restarts at dusk. Pausing holds the schedule and lighting while Grande and the camera stay responsive.

The neighbour sweeps until 8:30 PM and climbs the porch. The cook checks the bins hourly, walks to the crossing at 11 PM and goes inside by 11:46 PM. Kitchen windows go dark just afterward. These routines follow the same timeline when seeking in either direction. Run `node --test evening.test.mjs` in the example directory to check the schedule.

Press 4 for Grande’s portrait. B blinks, F sniffs and C scratches. The gestures also play automatically when standing still. Movement interrupts them. On all fours Grande skips the scratch.

### Laundry day in 3D

Build the Annex with `--yard` to start in the rear lane facing the barbecue yard, or press **Y** in the street example. Enter through the gate between the bins and the fence. **WASD** moves, dragging orbits the camera, **E** uses the nearest prop and **R** restores the yard. Moving during the reaction brings the camera back to Grande.

Release the red reel while the sheet is dry. Reset, turn on the sprinkler, wait for the linen to turn blue, then release it again. Try folding the umbrella, locking the wheels on the right or pushing the barbecue from the left. The dog investigates nearby sounds and switches to chasing loose food. The physical interactions work independently of the picnic objective.

**Testing a variation** — From this example directory, run `node yard-run.mjs` for the wet route or `node yard-run.mjs trial.json` with a file like this.

```json
{
  "positions": { "cart": [15, -2] },
  "actions": [[0, "tap"], [3, "post"]],
  "until": 10
}
```

The report includes accepted inputs, the last 64 events and final body states. Inputs use simulation seconds and the verbs `tap`, `post`, `shade`, `push` and `brake`. The runner injects actions at the prop, bypassing player navigation. Position overrides are for simulation experiments. Keep the grill to the left of the wheel stop and use distinct line endpoints.

**Reusing reactions** — The `links` array in `backyard.mjs` is JSON data. Supply `connections` to replace it in a trial. Each link selects a source, event, target, 3D range in metres and named effect. For instance, `{"from":"shade","on":"knock","to":"cart","range":1.03,"effect":"roll"}` passes the impact to the cart only within reach. The roll effect checks its brake. Effects are host functions and can emit another spatial event. Use `bindReactions` and `reactionField` from `control/lib/graph/rupa/reactions.js` with custom bodies and effects for another scene.

The example uses a 120 Hz fixed step, ballistic water samples, a constrained slide and pivot, wheel drag, a bouncing projectile and contextual behaviour. Range checks approximate collisions. The existing fence, player and street furniture remain outside that solver. The camera briefly slows airborne food in the browser. The runner reports simulation time throughout.

### Three yards, one cookie

Hold **O** in the yards or lane to see the three properties. From the **Y** or `--yard` starting view, follow the lane left past the barbecue yard to the potting bench gate. The picnic table sits one lot farther along, under the striped canopy. Each yard has its own rear gate. Continuous cedar fences run from the houses to the lane. Climb with **Space**, walk the fence tops and press **J** with a direction to drop into a neighbouring yard.

The homeowner protects the picnic table. Use **E** to ring the hanging pots, or cause a hard stop at the barbecue. The homeowner checks the sound, walks out to the shared lane and in through the other rear gate, inspects the source and returns. A loud crash takes priority over the pots. The street's sight test, solid cover and scent markers also apply to this resident.

Take the cookie when the homeowner is away and bring it to the dog bed. Use **E** to stash it. Sustained detection by the homeowner sends Grande back to the first yard and returns the cookie to the table. Switching camera locations also forfeits an unstashed cookie. **R** replays the yard. Only the first success each night adds food to the backpack.

For a headless trial, put the following in a JSON file and pass it to `node yard-run.mjs`.

```json
{
  "threeYards": true,
  "actions": [[0, "tap"], [3, "post"], [4, "ring"]],
  "until": 20
}
```

Inspect `state.owner` and `events`. Remove the sprinkler action and the resident should be checking the pots instead. This tests the distraction and travel independently of player movement. The yard behaviour extends the same reaction field with extra bodies, links, effect handlers and a fixed-step update. Paths use the authored gate positions.

### Six gardens, one fence

Follow the rear lane east through the opening into the laundry yard. The next six houses face away from each other and their gardens meet along one continuous fence. The laundry yard opens into the pool garden. On the opposite side, walk around the supper table to reach the pumpkin beds. Other boundaries require a climb.

Press **U** or build with `--gardens` to start on the shared fence facing east. Hold **O** to survey both rows. Walk forward with **W**, then hold **A** or **D** and press **J** to drop. **Space** climbs back up from beside the fence. **Y** returns to the cookie mission. The gardens are a traversal area with no separate mission.

### The Great Cannoli Incident

Build with `--bakery` to start inside the pastry shop. In the regular Annex, use **K** for a shortcut or **E** near the striped front steps, the laundry yard door or the upstairs door across the garage walkway. Grande can leave through a different door. The street clock pauses indoors.

Hold **Tab** for a four-floor cutaway. Walk with **A/D**, press **W/S** once per floor at the brass bread hoist on the far left, and use **E** at a sparkle or door. The on-screen controls also accept touch. **Esc** returns to the entrance. **R** after a rescue resets the puzzle and keeps the souvenir.

- To rescue Pip quietly, take the brass crank from the flat to the cellar winch.
- To make a mess, hook up the basket in the shop and tug the washing line in the loft.

The browser saves the basket, crank and completed rescue when local storage is available. Leaving during a chain reaction lets you start it again. `bakery.mjs` defines the interactions and sequences, `pasticceria.mjs` builds the cutaway and `chain.js` samples the timed actions and their sound cues.

The foreground uses hand-placed instanced geometry, generated textures and a static shadow map. GeoTown provides the outer streets. The porch and both pizzeria bins are interactive. Birds and the streetcar are scenery. The two residents follow scripted routines without pursuit. Omit `--corner` to build the original Bun Run mission.

### L1 · Trash sense

Hold **Q**, **L** or a standard controller’s **L1 / LB** to stop and look through Grande’s eyes. Drag, use the arrow keys or turn the right stick while holding L1. Release to return to your previous camera. Clicking the Trash sense button toggles the view. The clock and residents keep moving. Finish a jump, climb or lock puzzle before looking.

Try **1**, then look right for the porch bin. Green scent curls mark dinner until the bin is searched. Look at the dial up close for a hint about the food. Try **9** to see the ladder and drainpipe. Fence tops and usable handholds get a softer tint. Green represents Grande’s interest in an otherwise monochrome view.

The reusable `makeLook` primitive in `control/lib/graph/gameworld/animal-mischief/look.js` takes Three.js, the renderer and a maximum region count. Position its Z-up eye camera, then pass the scene, highlight boxes and elapsed seconds to `draw`. Each box specifies its world centre, half extents and tint strength. Keep bounds tight around the prop as any visible surface inside receives the tint. Call `dispose` when removing the view.

### Tracking dinner

A fresh game starts on the sidewalk. **T** returns to this spot. Hold **Q** or **L1**, then release and follow the pulsing green wisps to the porch bin. With the starting camera, walk forward and turn left at the corner of the trail. Leaving the trail by more than 3.6 metres loses the scent. Sniff near it to recover. Searching the bin clears the trail until next night.

The map rotates with the camera. Green dots flow toward dinner. Amber markers show outdoor residents within 12 metres, even behind cover. The fans approximate ground-level sight, clipped by the same barriers as spotting. A pulsing marker warns when someone approaches. Red means Grande is in sight. Seek to 7:28 PM at the trail start to see the neighbour coming.

### The Midnight Menu

Approach the front of a bin, or use **B** from the street for the porch and **P** to alternate between the two pizzeria bins.

| Bin | Approach |
| --- | --- |
| Green porch | **E** to stand up and test the lid. |
| Blue pizzeria west | **E** to hop, catch the rim and set both rear paws on the rail. |
| Plum pizzeria east | **E** falls short. **Space** uses the wooden crate to cross to the higher rail. |

The approach uses Grande’s bind-pose reach and maximum step. The body-length estimate runs from the tail base to the head pivot plus a muzzle allowance. The crate gives him a new takeoff height and a lateral hop of 1.25 body lengths, under the 1.3 limit. This version uses authored bin positions and a fixed crate. The dial becomes active once his feet settle.

1. Wait for the dial prompt. Hold **D** or **Right** until the clicks rise in pitch and the first lamp turns green. Release the key and press **E** to set the dial.
2. Turn back with **A** or **Left**. Press **E** at the second green light. A miss gives a clunk and keeps the first setting. The dial slows as it approaches each click.
3. Grande opens the lid, dives in, kicks his hind paws and pulls out dinner. The first porch haul includes a roast chicken drumstick and a subway token. Press **P** to visit the two pizzeria bins in turn.

The evening continues during the puzzle. **Esc** lets Grande step away before the lid opens. If a resident spots him on the approach or while he works the dial, he loses the attempt. The reveal plays through once both lamps are lit. To practise without the neighbour, switch to 1 AM with **N**.

Press **I** for the backpack. This pauses the scene. Choose **Eat** to check off a dish. Only food eaten from a bin counts toward **Garbage Gourmand**. The picnic table slice is separate. Bonus keepsakes stay in the backpack.

Choosing **Eat** plays a short portrait cutaway and returns to the backpack. The night pauses. **Space** or **Esc** skips the performance. The serving is counted once when selected. Press **M** in the street to cycle through free previews of the nine eating animations. Previews leave the collection alone.

Search all three bins to enable **Next night** in the backpack. The nine dishes and four bin keepsakes are available over three nights. Later nights repeat the dishes. Replay and the time slider leave the collection and searched bins alone. Progress saves locally in the same browser when storage is available. Moving the HTML file can start a fresh save.

### Digging for a buried scent

Enter the pumpkin patch from the fence or press **G** to start beside the loose soil near the back door. Hold **Q / L1** to sniff the mound, release, then press **E**. Grande plants his hind paws, rakes the soil six times and pockets a golden acorn. This fifth keepsake stays in the backpack across nights. Once collected, the disturbed ground remains and its scent disappears.

### Combed fur

Press **4** for a portrait. **V** or the fur button cycles from Combed fur (default) through Original coat, Fine fur and Scratchy fur. The Annex viewer grows tapered strands once in the bind pose and animates them with Grande’s skeleton. The cheeks fan out, the body fur falls and the tail fur follows its curve. This adds one draw and about 52,000 triangles for Grande. Switch to Fine fur for lighter rendering with a mipmapped stroke texture. The exported GLB keeps its original paint, mesh and clips.

In Combed mode the tips catch sunset and nearby lamps, trail behind movement and spring back on landing. Search a bin to rumple the coat for nine seconds, or press **Ruffle** in the portrait. Toggle **L** for a local shower. The coat darkens and clumps over two seconds and dries over six. The rain is a visual effect and ignores overhead cover.

After at least a short soak, toggle **L** off and stand still. Grande braces, shakes from head to tail, sheds droplets and puffs up before his coat settles. **X** or the **Shake** portrait button requests the same gesture while wet. Walking interrupts the shake. Rain left on will soak the coat again.

In portrait view (**4**), press **Z** to switch between standing and all fours. The four-paw shake flexes the elbows and knees with the pads planted. It also plays in the lane (**2**) or when stopping a walk with a shake queued. The spray follows the lower spine.

### Crossing studies

Build with `--crossings` or open the corner viewer with `#crossings`. Five staged side views use Grande’s tail-free body length and the same reach thresholds as the bins. The crates, bin, and fence let the forepaws land before the last rear paw leaves. The maple requires a short airborne push. At the rooftops Grande tests the empty space and withdraws.

Use the arrows to switch views, **Space** to pause, **S** for half speed, **R** to replay and **Esc** to return to the Annex. These isolated studies do not add new paths to the free-roaming map.

### Vertical traversal

Use `--vertical` or open the corner viewer with `#vertical` for four side views. Grande stands to reach the bench, rolls up on his toes on a split stone footing, uses a two-paw hop and a wooden foot rail to mount the shed landing, and withdraws at a smooth wall. The controls match the crossing studies above.

The reach check uses the lower of the two hind-foot surfaces plus a heel lift measured from the foot bones. Each hind paw pivots around its own toe joint. Both hands hold the edge through the initial pull, then advance in sequence. These are staged traversal examples, separate from the free-roaming map.

### Ground walk

Walk with **WASD** to see Grande pace. The front paw follows the hind paw on the same side, with a brief overlap across pairs. The stride follows distance travelled, so pushing into a closed fence stops the cycle. The shoulders and hips twist against one another as the nose looks around. The pad paths assume flat ground and straight travel. Turns use a body lean and the slope follows the root. **Shift** still selects the gallop. The narrow walk uses its own fence and branch targets.

### Tail motion

Walk forward, change diagonals and release the keys to watch the last rings follow the turn. The Annex viewer blends Grande’s rigid brush and its coat onto the existing outer joint at load time. The pivot follows the base at its original distance. The tip lags the change in heading and settles after the turn. Fence walking has a wider counterbalance, while galloping hands the pitch back to the run clip. These are pose adjustments without terrain or prop collision.

### Above the lane

Press **0** to start on the fence above the pumpkin patch. Leave the camera where it starts for these directions.

1. Hold **D** across the pale arbor to the maple. Turn with **W** to follow the rising fork onto the first garage.
2. On the roofs, move freely in any direction. Follow the paw prints across the seam to reach the rear maple. Press **Space** there to climb down, or turn back with **S**.
3. When the trellis prompt appears on the first garage, hold **A** to cross back to the fence. Turn with **S** and follow the cap back to the arbor.

The entire route works in reverse. The roof footprints in `yards.mjs` control the slabs and the available walking area. The sloped supports share endpoints with fence caps, branches and roofs. Nearby junctions accept an early turn, and walking into an unsupported edge stops Grande.

### Backyard shortcuts

Press **5** to start on the ground beside the lane fence. Press **Space** to climb at any reachable stretch of pale cedar. Move with WASD or arrows. Grande balances automatically. Steer toward a branch at the junction. Hold a direction and press Space to drop on that side. If there is no clear landing, move along the fence. On a fence Grande automatically uses a quiet four-beat walk. Shift quickens the steps without breaking into a trot. The animation follows distance along the cap, with the hind paws tracing the forepaw path and the tail counterbalancing turns.

The `--footwork` build or `#footwork` starts at view **5**. Grande steps onto two uneven stones and rises onto his toes to catch the cap. On bare ground he hops, braces on the first crosspiece and pushes off one rear foot at a time. Both approaches turn into the narrow walk. The same toe pivot animates a reach or push at the bins. For a quick crossing, press **Space** from view **5**, wait for the quiet walk prompt, then hold **A** and tap **Space**. He backs down facing the fence and releases just above the ground.

Grande catches a ledge with both forepaws, loads both rear feet and hops onto the cap. Bark and cedar poles use alternating diagonal pairs. One forepaw and the opposite hind foot stay planted while the other pair passes them. Ladder rungs and secured drain brackets retain discrete steps until the two-paw transfer onto the garage.

Try **7** beside the maple. Press **Space** to climb, then move along the branch with **A/D** in the starting camera view. Space walks Grande back to the trunk and down. There is another climbable maple at the far end of the lane.

**6** starts at the secured downspout, **9** at the fixed ladder and **8** at the cedar pole. The ladder and pipe lead to the garage roof. Approach either route from above and press **Space** to descend. The pole ends in a hanging pose. Space also reverses an in-progress vertical climb.

Press **J** for a short jump down from a branch, a fence, a vertical hold or a clear garage roof edge. On the roof, move to a clear section of the lip between the maple fork and the pipe first. Directional input selects a side on fences and branches. The jump checks the path and landing and covers less than a metre horizontally. Use **F** or the **Leap** button for a short leap on level ground, or a directed drop from an elevated support. The standing hop reaches 0.54 body lengths. Build speed with WASD and Shift to reach up to 1.3 body lengths. The path shortens before obstacles. The forepaws catch first and the hind paws settle about 145 ms later. Build with `--leap` or open `#leap` to start in the lane.

The corner derives reach, step height and grip width from Grande’s rig. Routes in `climb.mjs` supply the actual supports. A smooth wall or an unbracketed pipe provides no route. The first brace must put the cap within reach, and each later foothold must be close enough to the previous one.

From view **5**, climb and follow the cap forward. Drop left into the pumpkin patch. Press **E** near the scarecrow. Cross the divider to reach the laundry court and check the open box on the picnic table. The slice can be taken once per page load. The time slider changes lighting and resident schedules independently of the collected item.

The neighbour and cook can spot Grande on the ground. Climbing a fence or breaking their line of sight lets attention fade. A sighting gives feedback without failing this exploration study.

The fence endpoints in `yards.mjs` define the planks, collision and climbable routes together. A junction needs a common endpoint. Run `node --test *.test.mjs` from this directory.
