# 0101 × Mojulo Fighter 02 · The Distance of a Decision

Can the player see and reproduce the opening from [the first study](../fighter-01/README.md) inside Warrior’s Road II?

Open the emitted road.html. The first view is one frame before contact. Pick an opening, switch the paired choices or drag the frame control. Replay runs at quarter speed or normal speed. Contact seeks to the damage frame, or the other choice’s damage frame if this one misses. The readout verifies the result when the last frame is reached. Fight CPU starts a fresh round with the same two fighters. Press J to join, use WASD to move, J/K/L to strike, U for special, I for throw and Enter to pause. Return to practice restores the selected opening.

## What changed at the game camera

The three revised intents are unchanged. Each now rides a measured character. The arena compiles the character's proportions and uses its legs to determine how close the pair can stand. The floor stripes mark the limits of the Casablanca lane. Select an Original entry to restore the earlier distance **on the measured fighters**. This isolates distance from changes to moves, inputs or the camera.

| Opening | First spacing | At that spacing in 3D | New spacing | At new spacing in 3D |
| --- | ---: | ---: | ---: | ---: |
| Darya vs Serein, wall / open | 800 mm | +98 / +98 | 1300 mm | +98 / 0 |
| Darya vs Vesper, wall / open | 800 mm | +98 / +98 | 1300 mm | +98 / 0 |
| Serein vs Vesper, heavy / medium | 1150 mm | 0 / −72 | 1100 mm | +85 / −72 |
| Vesper vs Serein, wait / step in | 1100 mm | −45 / −54 | 1030 mm | +90 / −54 |

Values are signed damage dealt minus damage taken. The old controls still matter. Darya now gains the chance to hit at the wall, while retreating on open ground leads to a miss by both. In the 2D study her open-ground opponent had actually punished her. Restoring a decision can leave the penalty different.

All four previously successful fixed tests lost their distinguishing advantage at the old distances. The two other heavy and bait tests still fail against Darya. Serein's alternative light still wins 21 against Darya at 1150 mm. The six featured choices use this new answer and the four spacing changes. Vesper still loses 102 to Darya on both lines. These are scripted comparisons, with no new CPU win-rate claim.

The sweep samples 620–1620 mm every 10 mm. It checks for the opening block on the kick setups. Vesper's desired split against Serein appears from 1000 through 1060 mm on that grid. At 1140–1200 mm the step-in instead gives Vesper the hit. These bounds describe samples, not guaranteed continuous ranges.

## What travels

Call withExchanges on the result of versusArenaData after resolving characters. Each drill takes two seat indices, a title, two labels, a test and a control. The helper derives the opening from the compiled roster, current rules and lane. The optional World channel feeds the pads to stepMatch and uses the arena's own poses, viewpoint, effects and HUD. The test compares the terminal state hash and damage with the headless run. Unattached arenas omit the practice desk. No new tool is required.

## Reproduction

Run from the repository root with a matching control checkout, Node 24, Python Playwright and WebGL2 Chromium. BOARD_CONTROL may point at the checkout's control folder.

```sh
d=research/0101/fighter-02
out=/tmp/road2
node "$d/cast.mjs" "$out"
node "$d/scan.mjs" "$out"
node "$d/emit.mjs" "$out"
node "$d/check.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium
```

The native Casablanca stage uses the western lighting setup. The demo uses lightweight skinned bodies, landmark heads and distinct clothing. A higher-detail relational head export exceeded the resources available for the pass. A different cast needs its own measurements and trials. Tests used an isolated source checkout with database and scheduler access disabled. Chromium exercised both inputs for eleven openings, a timed replay, a keyboard chassé in live CPU play and the return to practice. This checks the simulation and control handoff. Human recognition, physical controllers and real-time frame rate on target hardware are unmeasured.
