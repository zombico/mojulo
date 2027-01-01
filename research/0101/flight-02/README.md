# 0101 × FL02 · The Inheritance of Air

One airfield, one trainer, three pilots. Load Flight-02.html, keep North selected and switch between Calm inputs and Revised pilot. Watch the sock, pavement and aircraft. At 7 m high the trainer is still pointing upwind. Slow to ¼ speed, play through contact and compare the direction of the nose with sideways motion. Try Rudder locked at the same event. Select Gusting NNE and change the gust clock from +0 to +6 s.

Click a pilot in the table to stay at the selected event on their flight. Scrubbing instead holds elapsed time when switching. V cycles chase, pilot, wing and overhead views. Left and right step through the recording. Space plays or pauses. Take control continues from the selected state, or six seconds before touchdown if already at contact. Use W/S for throttle, up/down for pitch, A/D for bank, Q/E for rudder. Exit live returns to the recording. The comparison table always describes the recorded pilots.

## One shared cause

The native fly rule accepts optional air from flightSky. One time function supplies the horizontal wind in metres per second. At 30 Hz the trainer adds that sample to its air-relative velocity. The integrated wind moves clouds, grass patterns and water ripples. The striped sock samples earlier instants along its length and sags in light wind. The inset looks east at the first sock using a second camera. Scrubbing reconstructs the same drift history. The controls turn the nose before the air-relative path catches up. This allows an aligned nose and a sideways landing, or the converse.

The island scene uses Mojulo's lightSingle mesh with gear down and the native trainer envelope. Atmospheric effects are illustrative. The simplified game model has uniform horizontal wind, no vertical turbulence, no tyre dynamics, no scenery collision, no rollout. The exercise ends at first contact with the flat ground plane, or 65 seconds. The lowest wheel is placed at the simulated height and a three-degree visual trim is added to path pitch. The sky and handling change together only in this opt-in exercise. Other flights retain their defaults.

## What the authors changed

The three FL01 authors worked independently from [the same brief](brief.txt) with current state and wind observations. They submitted their first policies before testing. Each chose a late yaw correction. [Round two](revision.txt) asked for a revision and a contrasting technique. Each also produced a wing-low approach with earlier rudder. Tide and Cirrus tried six candidates each including the draft. Ember tried seven. They practiced calm and a 6 m/s wind from north. South and gusts were held out. The agents wrote feedback controllers using numeric observations. The 3D presentation replays their controls through the same rules and supports human takeover.

Precision requires first contact 100–480 m along the 1,500 × 45 m runway, within 5 m of center, sink and absolute sideways speed at most 1.5 m/s, nose within 5°, bank within 6° and airspeed 25–40 m/s. The wider landing check uses the entire strip, stall speed and the trainer's sink limit. Positive lateral values are left looking down runway 09. Positive bank is right.

| Revised pilot | North wind decision | Offset | Sideways | Nose | Gust +0 s | Gust +6 s | Precision over 24 starts |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tide | Bank upwind before straightening | +0.029 m | −0.061 m/s | 0.249° | +0.670 m/s | −2.713 m/s | 16 |
| Cirrus | Approach slower and align in the flare | +0.214 m | −0.523 m/s | 1.570° | +2.033 m/s | +0.681 m/s | 10 |
| Ember | Leave room for a short rudder correction | +0.115 m | −0.035 m/s | 0.799° | +0.763 m/s | −2.487 m/s | 15 |

- All three revised pilots met precision in calm, north and mirrored south. Cirrus improved north drift from −1.525 m/s to −0.523 m/s.
- Replay the exact calm controls in north wind and all three miss by 212.2–228.8 m. The displacement equals wind × airborne seconds. Remove only rudder from the corrected flights and all three land within half a metre of center, with the nose still 10.7–11.4° off.
- The gusts come from 020° with mean speed 5 m/s and amplitude 4. All pilots face the same timeline. Tide, Cirrus and Ember arrive at 37.87, 40.83 and 37.97 seconds. At the original start their crosswind components at contact are −5.88, −2.99 and −5.84 m/s. Cirrus has the lightest instantaneous crosswind and the most sideways motion.
- Shift the weather clock in one-second increments from 0 through 23 without tuning. All revised and alternative runs landed. The wing-low alternatives scored 16, 12 and 14. These are repeated samples from one deterministic pattern. Treat them as a timing sensitivity check. No general ranking of pilots follows.

[Base results](results.csv) cover 3 authors × 4 conditions × 6 modes. [Timing results](timing.csv) cover 3 authors × 2 policies × 24 starts, including the original gust case. On a changed wind, fixed inputs run out to neutral if contact comes later. The lever retains its state.

## Compose another landing

Read get_game_vocab with id flight-handling and use the landing example in run_experiment_sweep. The bounded JSON pilots inherit Ember's two policies. Vary cruise speed or the lead time for late alignment. Change wind.start independently. Replay references a prior trial by zero-based index. No save or DB is required.

```json
{"play":{"flight":{"realm":"earth","landing":true},"trials":[
  {"wind":{"speed":0}},
  {"wind":{"from":0,"speed":6},"replay":0},
  {"technique":"late","cruise":36,"alignment":0.2},
  {"replay":2,"lockRudder":true},
  {"technique":"wing-low","wind":{"from":20,"speed":5,"gust":4,"start":6}}
]}}
```

## Reproduce

Use Node 24, a matching control tree, Python Playwright and Chromium with WebGL2. BOARD_CONTROL can point to a separate control tree. The isolated verification environment disabled database and scheduler access.

```sh
d=research/0101/flight-02
out=/tmp/fl02
mkdir -p "$out"
node "$d/guards.mjs"
node "$d/check.mjs" "$out"
node "$d/timing.mjs" "$out"
node "$d/bake.mjs" "$out"
node "$d/emit.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium
python3 "$d/transport.py" "${BOARD_CONTROL:-control}/scripts/mcp-stdio.mjs"
```

The guards compare the two reusable policies with the author's originals. The base check verifies velocity, drift integration, repeated input and recorded outcomes. The browser test checks playback against native results, compares timing rows, exercises takeover and verifies the narrow layout. Pass --skip-photos to omit captures. The transport check compares the read-only CLI and packed MCP results.
