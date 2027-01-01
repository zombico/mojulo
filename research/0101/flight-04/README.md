# 0101 × FL04 · The Inheritance of Formation

Can independent craft keep a shared formation when one falls behind? Three controllers fly through a common simulation at 30 Hz. The same Group positions and feedback rules run over the FL01 island and in the starfighter scene.

## Try it

Open Flight-04.html in a WebGL2 browser. Pick Coast or Orbit. Select a response in the table to change the policy while holding the current time. Select a pilot and Take control to replace its commands while the other two keep flying. V cycles formation, overhead, chase and side cameras. A/D bank in air and yaw in space. W/S control throttle. Up/down control pitch. Q/E roll in space. Space pauses or resumes. Left/right step through the simulation. Exit live restores the reference flight at the current time.

1. Start with Wedge, 48 m and a throttle cut on Wing 1. Compare Follow turn and Ease off. The leader trades forward progress for recovery time. Change to Orbit and compare again.
2. Select Inspect close pass. In a column, Wing 2 runs up behind Wing 1. Compare Ease off with Make room at the same time. Click Closest to find each run’s own minimum.
3. Select Test limits. Over the coast a late cut leaves too little time to rejoin. In orbit the tightest column still crosses a buffer. Switch realms to see both. The table describes the reference runs even when the user takes control.

## What the simulation shares

- The existing Group pre-step allocates wedge, line and column slots and retains the same pilot assignments. The travel anchor follows the leader’s heading. Wings also receive small positive and negative vertical offsets. For the three craft, left and right refer to Wing 1 and Wing 2, including when they fly in a column.
- Each seat owns a native FL01 fly or starfighter body. All pilots read the same pre-step snapshot, produce independent normalized inputs and advance the same clock. Positions are set at spawn. Subsequent corrections go through steering, pitch and throttle. The leader follows a common turning and climbing schedule for 40 seconds.
- Over the coast, a transport leads a trainer and jet at a nominal 68 m/s. All three receive the same FL02 air mass. Cloud and water patterns follow the wind. In space, a shuttle leads an interceptor and strike craft at 74 m/s. These are fictional starfighter controls without orbital gravity.
- A three-second throttle cut holds a negative lever input. The native Earth rule applies braking once at idle. The exercise does not teleport or damage a craft. At the default 7 s start, pilots have 30 seconds after the cut to recover.
- Copy inputs sends the leader’s stick settings to the wings. Hold position corrects position against the lead’s velocity. Follow turn includes the velocity of a rotating slot. Ease off reduces the leader’s target speed according to lag. Make room adds a response between the wings. The lower wing projects their separation up to three seconds ahead and aims lower when the horizontal paths converge.
- Clean means both wings finish within 8 m of their assigned positions and no buffers overlapped during any step. Rejoin measures time from release to a full second with both wings within tolerance. A first rejoin can precede another separation. Forward progress measures displacement along +X rather than path length.

## Results

[Base recordings](results.csv) cover 2 realms × 3 shapes × 3 spacings × 3 disruption choices × 5 responses. The count below excludes the undisturbed controls. Each cell counts clean finishes out of 18 flights with a cut.

| Response | Coast | Orbit |
| --- | ---: | ---: |
| Copy inputs | 0 | 0 |
| Hold position | 9 | 15 |
| Follow turn | 9 | 16 |
| Ease off | 16 | 16 |
| Make room | 18 | 18 |

In the coastal 48 m wedge with Wing 1 losing throttle, Follow turn finished with a 193.26 m error. Ease off reduced that to 5.97 m, with 219.34 m less forward progress. In the orbital version both finished in position. Easing off reduced rejoin time from 11.8 to 9.0 seconds and cost 148.92 m of progress.

In a 48 m column, both groups could rejoin after crossing each other’s buffers. Adding the third pilot’s lower lane changed minimum clearance from −2.89 to +5.23 m on the coast and from −5.15 to +2.69 m in space.

[Timing checks](timing.csv) change spacing to 32, 56 or 90 m, the cut start to 3, 13 or 22 s and coastal wind to 9 m/s from the south. The same two policies and three shapes ran with either wing losing throttle.

| Response | Clean coast | Clean orbit | Overlaps across both |
| --- | ---: | ---: | ---: |
| Ease off | 47/54 | 48/54 | 12 |
| Make room | 51/54 | 53/54 | 1 |

All three remaining coastal failures involved a late cut on the trainer in a column. The remaining orbital failure was a 32 m column with a cut at 13 s. It missed clearance by 0.077 m.

The minimum is swept relative center distance between steps, less the two gameplay radii. The radii approximate half the longer horizontal dimension, rounded up. Overlap counts as a failure without impact physics. The approach models a station relative to a leader, not wingtip geometry or wake. Scenery has no collisions. These are deterministic gameplay tests with scripted feedback controllers. They do not measure human skill or real flight safety.

## Compose and reproduce

Read the flight-handling card with get_game_vocab and send its formation example to run_experiment_sweep. The CLI and packed MCP accept the same JSON. The default response in the JSON API is pace. The review opens on yield so the new behavior is available immediately.

```json
{"play":{"flight":{"realm":"space","formation":true},"trials":[
  {"shape":"column","spacing":48,"loss":"left","mode":"pace"},
  {"shape":"column","spacing":48,"loss":"left","mode":"yield"},
  {"shape":"column","spacing":32,"start":13,"loss":"left","mode":"yield"}
]}}
```

Use Node 24 and a matching control directory. Set BOARD_CONTROL to use a separate control tree. Browser checks require Playwright and WebGL2 Chromium. Verification used a test host with database and scheduling disabled.

```sh
d=research/0101/flight-04
out=/tmp/fl04
mkdir -p "$out"
node "$d/check.mjs" "$out"
node "$d/timing.mjs" "$out"
node "$d/../flight-01/bake.mjs" "$out"
node "$d/emit.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium --scores
python3 "$d/browser.py" "$out" /path/to/chromium --skip-photos --live
python3 "$d/transport.py" "${BOARD_CONTROL:-control}/scripts/mcp-stdio.mjs"
```

The tests compare the transport results, input replays, reverse stepping, disturbance controls, shared wind displacement and browser scores. The default flight and its undisturbed twin are compared before the cut. With Follow turn the wing loses speed without affecting the lead or other wing. With Ease off both respond. The browser computes the flights locally. Only the comparison table for the standard scenarios is precomputed.

All 270 standard browser scores matched the native results. On the software WebGL host, running the whole suite with captures sometimes closed Chromium. The two commands above split the checks. The first pauses the render loop while exercising the page controls and comparing scores. The second runs live WebGL at reduced pixel density, exercises keyboard takeover on both courses and checks the mobile layout width. Full-size views were captured separately.
