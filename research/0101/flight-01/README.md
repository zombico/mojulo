# 0101 × FL01 · The Inheritance of Handling

Can a pilot carry a decision from one craft to another? Three independent authors flew the same island airfield and orbital approach using the fixed-wing and starfighter movement rules. The author chooses a pilot, a reference vehicle and a second objective. The common task is to enter three checkpoint spheres in order in 78 seconds. The route is known to the pilot from the start.

## Try it in 3D

Open Flight-01.html locally in a WebGL2 browser. No network access is needed.

1. Choose **Cirrus**, **Jet**, **First draft**. The aircraft misses the last island gate. Compare **Revised pilot** from the same elapsed time. Cirrus aims inside the bends and adjusts speed. The jet finishes in 45.60 seconds with a peak horizontal acceleration of 0.276 g. **Fixed inputs** repeats the revised transport controls and reaches just one gate.
2. Choose **Tide**, **Orbital rendezvous**, **Shuttle**. Switch between **Even power** and **Revised pilot**. The same approach takes 26.93 and 22.13 seconds respectively. Both arrive at 5 m/s. The extra power saves time. This objective does not require it.
3. Try **Diverted course**. Gate 1 is unchanged. The other two are reflected across the original heading. All controllers and goals are frozen before this test. Switching pilots, vehicles or courses preserves elapsed time up to the end of the selected recording. Changing worlds starts at zero.
4. Jump to a gate, step with the left and right arrow keys or drag the timeline. **Take control** preserves position, attitude, speed, lever, power and task progress. **Recording** returns to the recorded flight at the corresponding time. Press V to cycle chase, pilot and wing views. Space pauses playback. W and S move the throttle, up and down control pitch. A and D bank on Earth and yaw in orbit. Q and E roll in orbit. Tap F to add engine power or R to reset the split. The current pace also applies to live control.

The gold ring marks the active checkpoint. Acceptance is at first entry into its spherical volume. The diagram shows a horizontal projection. The recording score covers the whole run. Live gauges show the current instant. The vehicle buttons always show recorded results.

## Results

The [brief](brief.txt) gave each author the same controls, starting state, route, internal units and freedom to choose goals. Authors submitted a draft before rehearsing. The [second round](revision.txt) allowed at most six revisions against the original courses. Each evaluation covered both realms and all craft. The diversion was held out. The three authors worked from structured observations and a local rehearsal harness. They did not fly by looking at rendered pixels. We checked the presentation separately.

| Author | Evaluations including draft | Earth | Orbit |
| --- | ---: | --- | --- |
| Tide | 4 | Look ahead along the route. Bank under 30°, pitch under 11°, no stalls. | Move power to engines and brake by remaining distance. Arrive within 43 s at 12 m/s or less. |
| Cirrus | 4 | Aim into the bend. Keep horizontal acceleration below 0.42 g. | Manage the throttle with a speed margin. Arrive below 30 m/s. |
| Ember | 6 | Adjust speed to the bend. Bank under 26°. | Use engine power and a different braking curve. Arrive at 22 m/s or less. |

| Flights meeting both goals | Original Earth | Original orbit | Diverted Earth | Diverted orbit |
| --- | ---: | ---: | ---: | ---: |
| First draft | 8/9 | 9/9 | 9/9 | 9/9 |
| Revised pilot | 9/9 | 9/9 | 9/9 | 9/9 |
| Original reference controls | 4/9 | 3/9 | 0/9 | 0/9 |
| Revised pilot with even power | — | 9/9 | — | 9/9 |

[All 126 results](results.csv) include gate count, objective result, elapsed time, peak attitude, final speed and the resource measurements. For incomplete flights the speed is at termination. Six of the seven original-course fixed-input successes are controls replayed on the originating vehicle. The only successful transfer in 12 swaps is Tide from transport to trainer. Inputs are quantized to 0.0001 and applied at 30 Hz. When a reference recording ends before the trial, the controls release and the last lever position holds. Peak lateral g is the coordinated-turn model's horizontal acceleration divided by gravity. Engine pip-seconds measure allocation over time, not energy expenditure.

The strongest result is the difference between transferring a pilot and transferring inputs. The authors converged on similar passenger comfort and rendezvous goals. Their drafts already succeeded 35 times in 36. A mirrored route tests one form of transfer. These samples give little evidence about human difficulty, combat, general navigation or diversity of game types.

## Give another model a starting point

On the matching branch use `forward_context` with a flight simulator or space combat game brief. Read `get_game_vocab` with id `flight-handling`. Pass the card's example or orbital object to `run_experiment_sweep`. The packed routes are pack_game for vocabulary and pack_plan for the sweep. Both are read-only. For example, a new route and three variations can be exercised through the CLI.

```sh
mojulo call run_experiment_sweep --json '{"play":{"flight":{"realm":"earth","targets":[[810,55,230,95],[1640,-180,280,110],[2990,200,180,120]]},"trials":[{"craft":"trainer","cruise":61,"bank":25,"corner":0.5},{"craft":"jet","replay":0},{"craft":"jet","speeds":[65,70,100],"bank":30,"corner":0.55}]}}'
```

Trials can vary gates, start, cruise or per-leg speeds, bank cap and how far to aim into a bend. In space they can set engine power and desired arrival speed. The bounded JSON controller borrows ideas from the authors. It accepts no executable source. The study's author functions have a separate local interface. `flightDesk` exposes open, see, step and fly for trusted local policies. Recordings serialize controls for native re-simulation. The six small goal tests also run locally for live scoring. To produce a full game use design_game and check flight_proof on the actual level.

## What is connected

- The exercise runs `buildRulesFly` with sim assist, and `buildStarfighter` with native ship initialization, generator and power allocation. It uses the same movement functions on the host and in the review. Existing Pilot School and Rebel Storm missions remain unchanged.
- The 3D review builds a dedicated Three.js scene using Mojulo's vendored renderer and six real craftPieces assemblies. It moves the propellers and drive glow from the simulated state. The island and orbital scenery, plan view and HUD are specific to this review. The pilot camera is an instrument sight without a modeled cockpit interior.
- Aircraft use trainer, transport and jet class envelopes. The interceptor flies on its own cockpit card, the strike vehicle pairs a facetRaider body with strikeFoil tuning, and the utility shuttle uses heavyFighter tuning. Handling comes from class and card values. Replacing a mesh alone does not recompute performance.
- Both runs start airborne. Earth uses flat ground at zero. Scenery has no collisions. There is no wind, air traffic, landing, weapon use or full mission AI in this handling exercise. The earlier seed 3 Pilot School ring timeout remains a separate test case. The flight rules are game models, unsuitable for flight instruction.

## Reproduce

Use Node 24, a complete matching control directory, Python Playwright and Chromium with WebGL2. Set BOARD_CONTROL for a separate matching control tree. The isolated trial environment disabled database and scheduling access. The tests do not require persistence.

```sh
d=research/0101/flight-01
out=/tmp/fl01
mkdir -p "$out"
node "$d/trial.mjs" "$d/cirrus-first.mjs" "$d/cirrus-final.mjs"
node "$d/guards.mjs"
node "$d/check.mjs" "$out"
node "$d/bake.mjs" "$out"
node "$d/emit.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium
python3 "$d/transport.py" "${BOARD_CONTROL:-control}/scripts/mcp-stdio.mjs"
```

check.mjs compares the two goal tests, recorded buttons, reference replays, all simulation results and the CSV. browser.py compares all 126 end states by result, gate frames, time, speed and peak bank. It renders selected flights and tests live input, view changes and narrow layout. transport.py checks the installed vocabulary path and compares CLI and packed MCP trial results. The adapters make no change to saved games.
