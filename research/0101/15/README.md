# 0101 × 15 · Gameplay Defaults

> Make a third-person action game with a sword and a dodge roll.

The [phase 14 inventory](../14/README.md) found a working movement and combat library. Neither suggestion helper picked a study for this request. Now the PCB offers an optional, editable encounter for this family of requests. The first call runs it with a follow camera, one pursuing swordsman, an attack, a dodge, health, victory, defeat and a fresh start per trial. It runs without drawing anything.

## Try it

Use this branch's CLI or MCP. Give `forward_context` the [brief](brief.txt) as `intent`. Use the offered `run_experiment_sweep` request.

```json
{"gameplay":{"preset":"third-person-sword"}}
```

The result includes a recipe and three trials. To test a change, send the recipe under `gameplay` and supply your own trials alongside its settings. Try the same attack from close range.

```json
{"gameplay":{"preset":"third-person-sword","distance":1.4,"trials":["...........","..R........",".....R....."]}}
```

| Input | What happens after 1.1 seconds | Health left |
| --- | --- | ---: |
| Wait | The opponent lands a hit | 10 / 20 |
| Roll after 0.2 seconds | The roll avoids the hit | 20 / 20 |
| Try to roll after 0.5 seconds | The blow has already landed | 10 / 20 |

Each key lasts a tenth of a second. WASD move, F strikes, R rolls, J jumps and a dot waits. A trial stops on victory or defeat. Open means unfinished. You can change starting distance (1–8 metres), health and enemyHealth (1–100 each), lock and dodge (booleans). Disabling dodge removes R. Keep the JSON for the next call. This tool makes no persistent changes.

## What the machine supplied

| Player expectation | Implementation and evidence |
| --- | --- |
| Move and jump | Existing Artesia movement card and platform controller. All four directions changed position with lock off. The jump returned to ground. |
| Walk, run and sprint | The [adapter](../../../control/lib/world/sword-game.js) uses the stamina version of the card and takes walking speed from its alternate configuration. Slow walk, normal travel and held boost produced increasing distances in a separate live check. |
| See where you're going | Existing chase camera, camera-relative travel and target lock. With lock off, turning the camera turned the direction of forward travel. No screen was rendered. |
| Dodge | One R sends the existing double-tap input. The live controller owns the motion, immunity, stamina and cooldown. Timing changed damage in the comparison above. |
| Fight | Starter sword moveset, a melee opponent that seeks the hero, and health on both bodies. At three metres, standing still lost on frame 102. Advancing and striking won on frame 65. |
| Finish and retry | Health reaching zero ends the encounter. Restart builds a new instance from the same settings. The same winning inputs after defeat reproduced all observations. |

The request does not have to name an internal game, card or weapon identifier. The developer chose this combination and supplied the encounter, timing, controls, victory rule and editable parameters. The [intent reader](../../../control/lib/mcp/intention.js) recognizes a narrow family of English requests. It does not infer a new engine or search arbitrary combinations. An agent can ignore the suggestion. The existing study matchers and design book remain separate.

## The six-call visit

| Call | What changed | Trials | Result |
| ---: | --- | ---: | --- |
| 1 | Use only the offered preset | 3 | Loss, win and a roll |
| 2 | Start farther apart, turn off target lock | 6 | Movement and jump compared with waiting |
| 3 | Start 1.4 m apart | 6 | Early roll avoids damage, late roll takes damage |
| 4 | Lower enemy health from 6 to 4 | 5 | Roll and counter wins on frame 94 with full health |
| 5 | Disable dodge | 4 | Attack still wins. Defeat and retry reproduce the same fight. |
| 6 | Restore original recipe | 5 | Original win repeats. Rapidly pressing attack also wins on frame 50. |

**Balance remains open.** Repeated attacks won faster than the approach and strike sequence. The roll is useful in a real exchange. The opponent gives a player little reason to use it if they attack immediately. The next check is how movement, timing and feedback feel under direct control.

We used the previous [meter](../12/meter.py), one free orientation and six successful CLI calls. The operator chose the later probes after seeing the earlier results. This was a developer-run integration exercise. There was no fresh-agent trial. Each call allowed 1–12 trials, each with 1–24 inputs at six 60 Hz updates per input. The 29 trials supplied 503 inputs and consumed 292 through the first endings. The gameplay code uses zero model calls. Equal input ceilings say nothing about compute cost. The six CLI processes took 47.67 seconds combined including startup, plus 6.99 seconds for orientation. Development, tests and MCP replay are separate.

## Reproduce the evidence

Run `node research/0101/15/check.mjs` on Node 24. It checks the digest of every [recorded result](visit.json), including intermediate observations, and tests live camera rotation, movement, restart, invalid requests and routing. The result file records the requests, final observations and digests. The digest covers the compact JSON response, excluding CLI diagnostics.

For an installed build, run `python research/0101/15/transport.py /path/to/node_modules/.bin/mojulo`. The study used an isolated local install with this checkout's library, scripts and package metadata over an existing dependency installation. Packed MCP reproduced the six CLI result digests after the visit. No public release was made.

Phase 16 still needs a visible arena, actors, camera obstruction handling, input bindings, readable hits, health display, restart control and a playable export. Reuse the same scene and live step functions so those checks exercise this encounter.

## How much memory did the rehearsal need?

The first response matched exactly whether the caller loaded the gameplay module directly or launched the general CLI. On this Linux workspace the [memory probe](memory.py) recorded 76 MiB peak resident memory for one direct request, 86 MiB for all six requests together in one process, and 468 MiB for the first request through the general CLI. A preliminary run measured 76, 87 and 456 MiB respectively. Run `python research/0101/15/memory.py` with the control dependencies installed to remeasure. The figures include Node startup. They do not measure the whole machine, GPU or Vitest.

The wider repository checks ran out of memory while suites overlapped. The four changed-code test files passed with one worker. The broader critical run was interrupted and also reported an existing fitted-actor help size failure. The two suites compete for memory independently of the game. The [world worker queue](../../../control/lib/world/concurrent.js) already limits worker count, and [partitions](../../../control/lib/world/partitions.js) bound cached entries. Neither allocates physical RAM across external processes. A useful next test would start large jobs one at a time, measure peak resident memory by job type, and admit another only when measured headroom allows. Keep the same test selection and compare failures, wall time and system memory pressure.
