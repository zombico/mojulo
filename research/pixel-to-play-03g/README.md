# Pixel to Play 03G × Humanji × Someone Lives Here

Open Kurotani-03G.html. The first incident starts automatically. Replay restores all three lamps, the keeper's flame and their starting point, then douses the inn lamp at 0.85 simulation seconds. Both Cedar and Slate have the same three new serviceable posts. Older scenic lights keep the 03E lighting field. The new posts use local analytic shading. Their paper, glow, contribution to surfaces and wet highlights follow the same world state the keeper observes.

## Try changing the outcome

* Click Light Inn while the keeper approaches. The keeper can observe the intervention and turn back.
* Douse the carried light during the approach. The keeper cannot light a wick until you restore the flame.
* Douse Bridge or Shrine road. The view moves to the post for the player. The keeper receives no message. Use Find keeper or walk to see where they are.
* Douse all three, or press Wait to suspend the patrol. Resume lets the keeper continue. The renderer and weather remain active.

## Where the decision happens

watch.mjs separates the ward, which owns lamp states, from a deterministic controller. The controller receives local observation, traversability and conditional ignition functions. It receives no outage event, target index, omniscient list of lamp states or camera position. The HUD has world information and labels the three lamps for the player.

At roughly ten scans per simulation second, a patrolling keeper checks a 2.85-unit radius and a forward cone with a 1.29-radian half-angle. The village collision query samples the line to the post. Visibility is an approximation based on walkable space, with semantic lamp state read inside the visible region. The keeper does not process framebuffer pixels. The route and the obligation to repair visible dark lamps are authored. No LLM runs inside the game.

For a visible outage the controller considers 16 stances and tests straight and single-bend paths against the village and other posts. The keeper leaves the circuit, turns the carried lantern toward the wick and checks that the body is within 1.06 units, the actual lantern centre is within 0.49 in 3D and a flame is available. It verifies the result, returns to the recorded departure point and continues. This is a local planner for the street, with no general pathfinding claim. The two runs use the same controller, coordinates and initial conditions in separately loaded villages.

## Evidence

The initial incident sampled at 60 simulation steps per second in both villages produced the following observations.

| Event | Simulation seconds |
|---|---:|
| Outage | 0.85 |
| Spotted | 0.95 |
| Flame transferred | 3.70 |
| Light verified | 4.30 |
| Patrol resumed | 6.63 |

The demo uses capped deltas. Interactive timings vary with frame pacing and are expressed in simulated time. Both still sequences recorded one static grid build. The motion clip is offline at 15 fps, independent of hardware presentation rate.

Each village passed ten controller cases with the actual village collision and floor functions. These include one healthy patrol, three single outages, three changed starting points, another person lighting the post, no available flame until restored, and all posts out. Trials start with the chosen faults already present. They exercise different timings from the initial demo. Checks cover detection, counts of repairs and verifications, route re-entry, collision samples and subsequent movement. Additional probes check view direction, range, a synthetic obstruction and attempts to light from too far away. Results and event traces are in cedar.json and slate.json.

## Reproduction

Run from this directory in the 1228-consolidation checkout. Optional target.png and a/feedback.png and b/feedback.png populate the art comparison buttons. The HTML needs WebGL2. Tests require Playwright and Chromium. Set CHROMIUM to override the executable. The image and video scripts use FFmpeg with drawtext.

```sh
python build.py
python trials.py cedar slate
python film.py cedar slate
bash plate.sh
python render.py cedar slate
bash encode.sh
```

render.py resumes existing JPEG frames. Clear only the generated frames in a fresh working copy for a clean recapture after changing the simulation. The original long software-rendered capture crashed in Chromium partway through. The resumed capture renders in short batches by replaying the same simulation clock. The UI check also needed a browser retry. The tests do not establish 60 fps or a production GPU budget.
