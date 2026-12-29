# 1228d1 · The last crossing

The combined research tree carries forward Science Studio, the lighting studies through The Breathing Vault, the original Iris and Groundfall performances, Robotics 01 and Product Designer 01. The studies share evidence and selected model code. Each keeps its own scene and controls.

## Open the collection

From the repository root, use Node 24, Python 3 and Bash.

```sh
node research/1228d1/landing/build.mjs Mojulo-1228d1.html
node docs/4.0/check.mjs --1228d1
bash research/1228d1/extended.sh
```

Open the HTML file in a current browser with WebGL 2 and gzip decompression support. Choose one of sixteen studies from the title menu. Switching reloads the study from its initial state. Save study extracts the unmodified standalone HTML. Save an investigation from inside the study to keep an experiment. Replaying the Vault includes a brief flash.

The extended rebuild uses the [Linux prerequisites](../README.md#rebuild-and-inspect). For fresh rendering checks use a disposable checkout with Playwright, Chromium and NumPy. From research/1228d1 run the following. The probes write local evidence files.

```sh
(cd phenomena && node build.mjs && python3 browser.py)
(cd aqueduct && node build.mjs && python3 test.py)
(cd glassworks && node build.mjs && python3 test.py)
(cd door && bash build.sh && python3 verify.py && python3 qa.py && node replay.mjs)
(cd relay && (cd station && python3 pack.py && python3 validate.py) && python3 probe.py && node compact.mjs && node relay.mjs)
```

## What a successor can challenge

From the repository root, `node research/1228d1/science/compare.mjs` takes one of these commands. Append `> pair.json` to save the output. Read it with `node research/1228d1/science/compare.mjs replay pair.json`. Review a changed model or result before accepting a new record.

| Command | Question | Source of the answer |
| --- | --- | --- |
| dam | Can equal spill hide a different power balance? | Hydro model |
| light | Which geometry matters at night? | Street construction budget |
| step | Can the hips move while the feet keep their path? | Groundfall measurements |
| carry | Where do the fragments land after inheriting motion? | Foundry contact model |
| bridge 200 -0.22 | What happens to the east pier when a crate moves west? | Static aqueduct model |
| relay 0 0 | Does a change of signal affect the relay cap? | Recorded RGB differences for relay 0–2 and phase 0–2 |
| door 0 | Which shadow updates agree with full redraws? | Captured traces for settings 0–3 |
| vault 4.5 1 | What fraction of light passes below the central pane? | Model at 0–9 s. Shutter modes 0 sealed, 1 east, 2 west, 3 both |

Run `vault 6.5 1` after `vault 4.5 1`. The sign reverses. Moving smoke briefly reduces transmission before the room clears. In the recorded [plinth views](evidence/vault.json) the same reversal appears in display luma with visible smoke hidden. Disabling attenuation makes the comparison views equal at each time. The model and the image answer different questions.

## Handoff to 1228e

The [original Sundial record](earlier-sundial.json) replays with 248 and 318 water contacts. The [crossing regression](crossing.mjs) uses four separate command processes including two replays. Its observations are the [inherited centre](centre.json), 21 cm west, [22 cm west](west.json), then a replay of the last record. Two work units are available.

| Purpose and load | Decision in the game | Reason to reconsider |
| --- | --- | --- |
| Keep the span standing, centre | Shore | Lock exceeds the east limit by 69 N. Moving the load changes that. |
| Preserve timber, 21–22 cm west | Shore works across the interval. Withhold a definite verdict on Lock. | The static balance switches at 21.1009 cm west. Find which side of that point the crate occupies. |
| Preserve timber, 22 cm west | Lock | The east reserve is +2.94 N. The carriage remains at zero. |
| Require arrival at +2.4 m | Shore | Keeping timber no longer compensates for missing the destination. |

This automated check uses the task logic. A blind handoff remains untested. For that test give a fresh investigator the [brief](Brief.md), centre.json in the checkout root and the executable sources without the answers, regression tests or review history. Record the choices and observation cost separately. Neither this static game model nor the smoke model provides physical safety guidance.

## Boundaries

- The [captured browser checks](evidence) compare 11 Foundry views, seven aqueduct views and six Vault treatments with redraws. They use Chromium 158 and software WebGL. They establish agreement on those samples. Physical GPU timing remains open.
- [Door](../door/Results.md) retains the first full build separately. Four settings share the same aperture and actor. Preserve the dormant source, closed-door, off-screen sleeve and return tests if the update rule changes.
- The five [product reviews](../product/01/README.md) and the [robotics transfers](../robotics/01/README.md) have dedicated checks. The generic comparison command accepts only its registered instruments.
- This handoff concerns the research branch. Publishing the package, changing the shipped CLI and deploying a site remain separate decisions.
