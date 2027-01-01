# Mojulo Fighter 03 · The Rules of Victory

Can a designer change what a move means without remaking the cast? Try Serein against Darya Breakwater in Rome. At a 600 mm gap, replay `L 5*9 M 5*9 H` against an idle opponent. First touch awards the round on frame 3. Classic starts only the light. Sky rush starts all three attacks. Clinch asks Serein to get close enough to finish a throw.

## Building a bout

| Start | Finish | Attacks | Movement | Defence |
| --- | --- | --- | --- | --- |
| First touch · duel | touch | links | standard | parry |
| Ring-out · ring | ring | links | step | block |
| Sky rush · rush | ko | chains | air | pressure |
| Four limbs · iron | ko | limbs | step | parry |
| Clinch · grip | throw | links | step | pressure |
| Classic · road | ko | links | standard | block |

Start with Sky rush. Change only the finish to Ring-out. The aerial dash now gives a fighter caught outside the line a chance to return before landing. Change attacks to Four limbs and defence to Parry. Save the combination, change the starting format, then reopen the JSON. It carries two roster IDs and the rules. The selector resolves the choices against the current roster and its compiled rules. It starts a fresh bout.

Select **Fight CPU** and press J to join, or use **Watch CPU**. Move with WASD. J, K and L strike, U uses a special and I throws. Four limbs assigns J and K to hands, L and U to feet. Enter pauses. Edit rules returns to the selector.

## Authoring

Use `get_game_vocab` with `fighter-exchange` and pass a format alongside the fighter in `run_experiment_sweep`. For example, add this field to `play.versus` and compare a retreat and a second jump from a 950 mm gap.

```json
{"format":{"from":"rush","finish":"ring","attacks":"limbs","defense":"parry"}}
```

`composeFight` in control/lib/graph/versus/versus-format.js expands the starting format and overrides into choices and existing versus rules. It defaults to road and accepts 1–5 rounds to win and 10–180 seconds. The selector uses two wins and 45 seconds. Attach `withFightFormats(versusArenaData(config))` after measuring the roster to include the selector in a 3D world. A fixed practice recording needs its own arena. See emit.mjs for the working export. Keep the normal recipe for links and chains. The existing limb adapter supplies four-limb move slots.

The simulation scores after both fighters act. A block earns no touch, simultaneous clean hits draw and a throw must survive the escape window. A grounded centre reaching either line loses the round. The Rome lines sit 1.8 m from centre. A narrower arena reserves 350 mm beyond each line and requires both starts inside. Both views draw the scoring distance. A knockout or time decision can still end a round.

## Evidence

The 108 combinations use four finishes, three attack schemes, three movement choices and three defences. Each ran in both seat orders with Serein and Darya, seed 1. Replaying both recorded inputs reproduced the full terminal state in 216 of 216 matches.

| Selected finish | Last round of 54 matches |
| --- | --- |
| First touch | 54 first touches |
| Throw | 54 completed throws |
| Ring-out | 43 ring-outs, 11 knockouts |
| Knockout | 49 knockouts, 5 time decisions |

Only the deciding round is counted. See check.mjs for the same-input comparisons, trade, escape, recovery, invalid settings and replay checks. The browser test opens six formats, changes opponent to Vesper, saves and restores a mixed format, rejects invalid input, watches the CPU, plays a rear hand and checks page width at 390 px. The read-only CLI and packed MCP tests exercise the mixed rules through the same rehearsal.

This remains a two-fighter game on one movement plane with lightweight skinned 3D characters from pass 02. Sidestep is a timed evasion. This study establishes neither competitive balance nor human readability. The test environment disabled database and scheduling access.

## Reproduce

From the repository root, use Node 24, the matching control checkout with its dependencies, Python Playwright and WebGL2 Chromium. BOARD_CONTROL may point at the control folder.

```sh
d=research/0101/fighter-03
node research/0101/fighter-02/cast.mjs /tmp/road2
node "$d/emit.mjs" /tmp/road2 /tmp/road3
node "$d/check.mjs" /tmp/road2 /tmp/road3
python3 "$d/browser.py" /tmp/road3 /path/to/chromium
python3 research/0101/fighter-01/transport.py /path/to/mojulo
```
