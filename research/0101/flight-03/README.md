# 0101 × FL03 · The Inheritance of Scale

Can a decision survive a change of aircraft? FL03 reuses Tide, Cirrus and Ember’s existing FL02 controllers. No new pilot training or author round. Each flight starts 1,050 m from runway 09, 71 m above the surface, at 1.48 times its own stall speed. Each pilot observes its aircraft’s state and the same wind function.

## Read the three views

Open Flight-03.html in a WebGL2 browser. Select an aircraft in the table or click its small view. V cycles chase, pilot, wing and overhead. The first three views move with the aircraft. The overhead view uses a common camera height on desktop. The two smaller screens are independent runs. There is no wake or inter-aircraft collision.

- **To contact** aligns the final seconds. Playback starts at the beginning of the shortest flight. Inspect each plane's clock and wind sample. Use Threshold or 7 m high to align around an event in the selected flight.
- **Same clock** aligns the wind. Start at zero to see all three cross the same air mass. Each view freezes on first contact. Switch approaches or pilots with Contact selected to inspect that event again.
- **Take control** continues the main flight, freezing the others. At touchdown it rewinds six seconds. Use W/S for throttle, ↑/↓ for pitch, A/D for bank and Q/E for rudder. Exit live restores the comparison.
- **Inspect Tide’s jet** goes straight to the descent-only result in the first gust. Click 0 on the Adapted row. Sink remains near 1 m/s. Speed falls from 79.49 to 74.90 m/s, touchdown moves from 17.23 to 18.10 s, and sideways speed increases from 1.39 to 2.69 m/s.

## What transferred

The table excludes trainer self-replays. Steady means calm or a 6 m/s crosswind from north or south. Gusts use the same field as FL02, from 020° with speed 5 m/s and amplitude 4. We shift its clock by 0 through 23 seconds. Each case uses one of the three FL02 pilots on either the transport or jet.

| Approach | Steady landings / 18 | Steady precision / 18 | Gust landings / 144 | Gust precision / 144 |
| --- | ---: | ---: | ---: | ---: |
| Trainer inputs | 0 | 0 | 4 | 0 |
| Original pilot | 18 | 0 | 144 | 0 |
| Power only | 18 | 0 | 144 | 0 |
| Descent only | 18 | 18 | 144 | 75 |
| Adapted | 18 | 18 | 144 | 82 |
| Wing low | 18 | 18 | 144 | 85 |

The trainer tape copies absolute-time stick inputs. Original pilot runs the same code again on the new observations. The next three choices independently replace the pitch command, throttle/brake command or both. They preserve the original bank and rudder functions. Wing low uses both replacements with the pilot’s alternative lateral strategy. Calm inputs replay the same aircraft’s adapted calm recording. On that last test all nine aircraft and pilot combinations missed in each steady crosswind.

A pitched path that descends gently at one speed can hit the ground too quickly at twice the speed. We use a shallow final slope based on 1.04 m/s divided by target airspeed and begin that segment 2.8 target-speed seconds before the aim point. A height correction uses current ground speed. Power uses each native mass, thrust and drag. The aircraft keep their own pitch response, bank ceiling and sink limit. Horizontal wind, rudder response and slip decay still follow FL02. The adapted profiles use the same speed ratio on both larger aircraft. Only the trainer retains each author's original descent and speed preferences.

Adding power control to descent alone turned 35 gust misses into precision passes and 28 passes into misses. Of the remaining cases, 47 passed both ways and 34 missed both ways. Repeated starts are samples of one pattern. They do not establish a universal ranking or isolate gust phase as the sole cause.

[All 1,701 rows](results.csv) cover 3 pilots × 3 aircraft × 7 modes × 27 conditions. This includes deliberate repeated controls. Landing requires contact on the strip at or above stall within the native sink limit. Precision adds the FL02 position, alignment, bank, drift and sink limits, with airspeed between stall and 1.6 times stall. These are game scoring choices. The simulation stops at first contact with flat ground. No rollout, terrain collision, wing strike, wake, spatial wind gradient or certification model.

## Compose a trial

Get flight-handling through get_game_vocab and pass its fleet example to run_experiment_sweep. The bounded JSON pilot uses the two Ember policies. In a landing trial, craft defaults to trainer, fit to true and technique to late. Choose transport or jet to adapt power and descent. A false fit retains the trainer pilot. Use power or descent to replace only that output. Cruise requires fit true. Replay uses the exact inputs of a prior trial. Set craft and wind on the receiving trial.

```json
{"play":{"flight":{"realm":"earth","landing":true},"trials":[
  {},
  {"craft":"transport","replay":0},
  {"craft":"transport","fit":false},
  {"craft":"transport","fit":"power"},
  {"craft":"transport","fit":"descent"},
  {"craft":"transport"},
  {"craft":"jet","technique":"wing-low","wind":{"from":20,"speed":5,"gust":4}}
]}}
```

## Reproduce

Use Node 24, a matching control tree and Python Playwright with a WebGL2 Chromium. Set BOARD_CONTROL to use another matching tree. The isolated verification environment disables database and scheduling access.

```sh
d=research/0101/flight-03
out=/tmp/fl03
mkdir -p "$out"
node "$d/check.mjs" "$out"
node "$d/bake.mjs" "$out"
node "$d/emit.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium
python3 "$d/transport.py" "${BOARD_CONTROL:-control}/scripts/mcp-stdio.mjs"
```

The check replays input, verifies the CSV and compares the JSON pilot to the independent Ember implementation. The browser generates the control recordings locally from the same policies and fly rule. Only the gust grid summaries are precomputed. The transport check uses the real flight card, packed MCP and CLI. For regression coverage also run the FL01 and FL02 guards and fixture checks.
