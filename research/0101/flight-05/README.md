# 0101 × FL05 · The Inheritance of Pursuit

Three independent authors built squad controllers for one fictional starfighter encounter. A Strike leads two Interceptors against a matched squad. The existing Group rule assigns the starting formation. After the start each craft flies independently. Each controller reads a common snapshot at 10 Hz and issues an order for its own ship. The underlying movement and combat advance at 30 Hz.

## Watch the wingmen

Open Flight-05.html locally in a WebGL2 browser. Press **B** for the squad camera. Use **V** to cycle through chase, target, overhead, cockpit and squad. Switch agents at the same time, or jump to the first hit, first elimination, first reversal or end. The first reversal is when a surviving friendly craft points along negative X with a forward X component below −0.2. A shorter encounter clamps the timeline to its end.

1. Choose **Lark**, **Focus lead**, **86 m**, **Wedge** and **Agent orders**. Press B for squad view or choose overhead. Start from zero. Toggle Revised to First draft and compare. The draft lost all three ships at 7.80 s. The revision drew pursuit away with the lead while the wings scored all three eliminations. All three blue ships survived at 11.27 s.
2. Choose **Split pairs** and compare Lark and Vale around 6 s. Lark’s wings fire at the same target from two flanks. Vale’s revised pilots close on the lead before choosing a target. Select Wing 1 and press V to inspect the approach.
3. Try **Wide fire**. The slower close-range policies have different outcomes once pilots can fire from the start. Use **Range only** and **Throttle only** to change one setting at a time.
4. Select any living blue seat and **Take control**. W/S move throttle, A/D yaw, arrows up/down pitch, Q/E roll and F fires straight ahead. T selects a target, P cycles power, G cycles the wing order when the wings are present. A gold arrow points to an off-screen intercept. The active human controls override automatic flight and firing. Exiting live control restores the reference flight. The comparison cards always describe the automatic runs.

## How the agents worked

Each agent received the [same controller interface](brief.txt), wrote one standalone function in at most 65 lines, then inspected its own cockpit and overhead frames from the 86 m split run at 5.5 seconds and six numeric reports. Each had one revision. The authors worked independently. Their visual evidence consisted of two stills per author. No language model runs in the player. Their decisions run locally as deterministic functions with separate memory per pilot.

- **Lark** saw two trailing wings and no hits yet. The revision sends wings forward when multiple opponents choose the leader and gives a pursued pilot a route away from the group.
- **Flint** saw its squad lining up on Ash. The revision retains that early target choice and briefly accelerates with shield power under concentrated fire.
- **Vale** saw Ash closer than Rook and both wings behind the leader. The revision estimates when two ships can engage, sends the wings forward, then adjusts power and pursuit when the fight opens up.

The original briefs allowed full weapon range. An exploratory run frequently ended on the opening approach. Before distributing score reports, the study set a common 255 m automatic firing window and 42% minimum automatic throttle to exercise pursuit. The reports covered the standard wedge against three opponents at two spacings. The later entry and rules variations were withheld from the revision pass. Wide fire restores full range and a zero floor. The study does not isolate the value of images over numbers. Each author received both.

## Results

The main [360 runs](results.csv) cover four setups, three rivals and two spacings. Each of three authors has one draft and four revised wing configurations per encounter. Each table cell counts wins out of 24. An elimination of the opposing squad with at least one survivor is a win. Time expires at 36 seconds. A timeout remains unresolved even when one side has more ships.

| Author | Draft | Revised | Lead target | Nearest | Alone |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lark | 11 | 13 | 13 | 7 | 0 |
| Flint | 15 | 14 | 13 | 3 | 0 |
| Vale | 9 | 9 | 7 | 1 | 0 |
| Total out of 72 | 35 | 36 | 33 | 11 | 0 |

The revised squads won 36, lost 16 and timed out 20 times. Their leads and wings together retained 128 of 216 ships. Across the close setups revisions gained nine wins, from 25 to 34 of 54. Wide fire went from ten to two wins out of 18. Keeping the draft is useful when changing the engagement rules.

In the lead-target comparison both wings adopt a common simple controller pursuing the lead’s last selected target while the lead is alive. They revert to their authored logic when that target is unavailable. Nearest replaces the wing controllers with a simple nearest-opponent chase. Both comparisons change steering policy as well as target selection. Flying alone removes the two blue wingmen and leaves the opposing three ships present.

### Range and speed

[180 additional controls](controls.csv) separate the two settings in Wide fire. Each row below compares the same 18 standard wedge pairings. The last column includes timeouts.

| Wedge rule | Auto range | Min throttle | Draft wins | Revised wins | Mean revised duration |
| --- | ---: | ---: | ---: | ---: | ---: |
| Close | 255 m | 42% | 10 | 12 | 26.03 s |
| Range only | 1,800 m | 42% | 12 | 5 | 6.62 s |
| Throttle only | 255 m | 0% | 5 | 10 | 21.59 s |
| Wide fire | 1,800 m | 0% | 10 | 2 | 6.39 s |

Changing range alone had the larger effect on the revised squads. Both settings apply to both teams. These are paired game scenarios with hand-authored opposition and deterministic starting states. Win counts describe this sample only.

### What runs

The two leads start 1,050 m apart along X. Both teams use Group travel slots. Blue starts at Y = 0 and Z = 0. Red’s nominal height is 32 m. Wing heights are staggered by 28% of spacing. Entry codes 0, 1, 2 and 3 are Wedge (+65 m lateral offset), Crossing (−197 m), Line (+120 m) and Wide fire (same wedge). Codes 4 and 5 are the two separate rule changes. Split pairs by ordinal then takes the nearest available target. Nearest uses a 98% throttle request. Focus lead chooses the lowest surviving blue seat.

The existing starfighter rule moves each craft and handles pitch, yaw, roll, thrust, power allocation, generator ticks, shield recharge and directional shield absorption. The encounter supplies a fixed-step aiming controller and a local bolt resolver using card speeds, energy costs, damage, rate of fire and fuse. The standard bolt travels at 900 m/s. A swept moving sphere test selects the first enemy intersected. Bolts pass through friendlies. Hits resolve by time within the step, then by source seat for ties. The match ends on the first tick with either squad gone. Scenery and ship bodies do not block one another. This is a read-only encounter study with simplified combat, no persistence or campaign.

The CSV columns blue and red count survivors. Hull is total damage to opposing hulls. An assist credits another ship that hit that target at any point, including shield hits. Shared measures seconds in which a wing shared the live leader’s selected target. It does not imply simultaneous fire. Each author had access to the same state, including the previous decisions of opponents.

## Reproduce or compose

Request the flight-handling card through get_game_vocab. Pass its pursuit example or the following JSON to run_experiment_sweep on CLI or packed MCP. The options are bounded data. Authors can also supply a local controller directly to pursuit.open when developing new policies in code.

```json
{"play":{"flight":{"realm":"space","pursuit":true},"trials":[
  {"blue":"lark","red":"focus","spacing":86},
  {"blue":"lark","red":"focus","spacing":86,"wings":"assist"},
  {"blue":"lark","red":"focus","spacing":86,"wings":"free"},
  {"blue":"lark","red":"focus","spacing":86,"wings":"solo"},
  {"blue":"lark","red":"focus","spacing":86,"reach":1800,"floor":0}
]}}
```

Use Node 24 with a matching control tree, Python Playwright and WebGL2 Chromium. BOARD_CONTROL selects an alternate control directory. The test host disabled database and scheduler access. All 540 automatic runs were checked by replaying their inputs in reverse craft update order. The 216 author-controlled draft and revised runs also matched the HTML with rendering paused. Live keyboard control, shooting, solo mode, mobile width and the five views were checked separately. The regression check runs the FL04 recordings.

```sh
d=research/0101/flight-05
out=/tmp/fl05
mkdir -p "$out/reg"
node "$d/draft.mjs" "$out"
node "$d/check.mjs" "$out"
node "$d/../flight-01/bake.mjs" "$out"
node "$d/emit.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium --scores
python3 "$d/browser.py" "$out" /path/to/chromium --photos --live
python3 "$d/browser.py" "$out" /path/to/chromium --drafts
python3 "$d/transport.py" "${BOARD_CONTROL:-control}/scripts/mcp-stdio.mjs"
node "$d/../flight-04/check.mjs" "$out/reg"
```
