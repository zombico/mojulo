# Alpha 5C · A director controls the hoverbot

The director chose the quieter whole-town preview for a pedestrian. At beat three, a yellow light by the tree could be mistaken for the messenger arriving early. The over-water view separated the bank from the crossing. The director also valued the more festive destination in the bridge-only version. The [verdict](verdict.md) distinguishes what the images establish from why the lights went out.

## How the observation unfolded

One fresh agent received the [brief](brief.md) and a command to request matched photographs. It had no 5B walk, schedule, labels, answer key or access to the scene code through that command. The experiment relied on the agent respecting the desk instructions. A mapped to the withheld whole-town preview and B to the published bridge-only version. Both used the 5B capture implementation and 5 lighting decisions. No new authority was granted.

| Requests | What the agent did |
| --- | --- |
| 1–2 | Looked from the aisle and then the bridge entrance. A post occluded part of the first view. |
| 3–6 | Held the entrance camera fixed and filled in the other four beats, reusing the second view. |
| 7–9 | Moved above the water to distinguish the landing from the rails for beats three to five. |
| Stop | Left three pairs unused because extra counts were unlikely to change its preference. |

See the [agent log](log.md) and [camera receipts](requests.json). The brief included a sample camera near the bridge and described the check direction. The agent chose its exact positions, order, repeated observations and stopping point. It did not attempt a continuous walk.

## Independent check

A separate camera at [0, -16, 8] was fixed before the agent started. Its five paired images were hidden. The agent chose a nearby oblique view at [5, -15, 6]. This is a modest transfer across framing. It is one run and there was no survey of human preferences.

Both treatments showed west gate, first arch, no messenger, east arch, no messenger. B had more visible festival lamps beyond the bridge on every beat. All 15 [predicted entries](forecast.json) matched the [check](truth.json). The ten bridge entries represent five shared events. The five comparisons have a constant winner. The score does not establish artistic superiority or prove the observation set was minimal. The evaluator counts festival lamp centres in view with a clear ray to the camera through the town mesh. It omits peripheral glow and does not model human visibility.

## Costs

| Workload | JPEGs | JPEG bytes | Draw calls | Submitted triangles |
| --- | ---: | ---: | ---: | ---: |
| 5B paired walk | 30 | 1,763,980 | 982 | 7,939,484 |
| 5C agent requests | 18 | 1,083,882 | 986 | 4,775,828 |

The agent requested 40% fewer images and 38.6% fewer JPEG bytes. Draw calls were almost unchanged. Different camera positions and tasks limit this comparison. These counts exclude the ten check renders and independent test replays. Each batch starts a new browser and rebuilds the ledger. No end-to-end latency, inference token or billing claims follow from these counters.

## Reproduce the saved review

Use the [5B prerequisites](../world-alpha5b/README.md), including MOJULO_CHROMIUM and optionally THREE_BUILD. From the repository root, use a fresh output directory.

```sh
node --test docs/world-alpha5{b/select,c/observer}.test.mjs
study="$PWD/docs/world-alpha5c"
mkdir -p /tmp/bellwater-review/desk
cd /tmp/bellwater-review/desk
cp "$study"/{forecast.json,verdict.md,log.md} .
node "$study/look.mjs" "$(node -p 'JSON.stringify(require(process.argv[1]).map(r=>r.query))' "$study/requests.json")"
cd ..
node "$study/check.mjs"
python3 "$study/review.py"
```

The review exports Field-Review.html with captions for this specific request sequence. To conduct a new trial, give a fresh director just the brief and an executable named look that forwards its argument to look.mjs in an empty desk. The tool caps requests at 12 matched pairs per desk. Keep the forecast separate from the check until submission. Adapt the editorial captions for new requests.
