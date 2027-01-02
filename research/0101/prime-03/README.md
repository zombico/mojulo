# 0101 × Prime 03 · The Inheritance of Understanding

[Prime](../../../docs/4.0/PRIME-0101.md) · [Prime 02 baseline](../prime-02/README.md) · [Package visit](visit.json) · [Contact control](contact.json)

**Did the runner leave a print when it landed?** The agent can now answer from the decision rehearsal itself. The painter can reuse the same evidence. The author still chooses whether to illustrate the actual event, add a symbolic effect or change the action.

## Use the installed studio

1. Read the existing book with `design_game({ref,readout:"changed"})`. Its `workingEdits.map.level` includes the attached material setting when present.
2. Give `workingEdits.practice` to `design_game`. Each side of the comparison has a `landing` for the first transition from air to support on the target floor, or null. The existing `landed` flag still describes the end of the inputs. Keep the recipe.
3. Copy `recipe.rehearse.decision` to `workingEdits.painting.rehearse.decision` and set `workingEdits.painting.rehearse.painting.sample` to `"landing"`. Give the resulting painting request to `design_game`. A missing arrival blocks that request. Numeric samples still work.
4. Read `report.guide.feet` for the projection and `report.guide.landing` for the observation at that sample. Paint your own marks. Preserve the returned recipe for a successor.

| Reading at arrival | What it establishes |
| --- | --- |
| `material.status="observed"` | `contact` reports whether the pilot was on the field. `added` counts marks made during this tick. `marks` includes earlier steps. |
| `"absent"` | The course has no attached field. |
| `"unobserved"` | A field was configured but the rehearsal lacks a confirmed reading. No mark count is claimed. |

The independent soil study still performs a separate calibration walk. It cannot tell a visitor where this player stepped. A projected point also cannot establish visibility through intervening geometry.

## What crossed between operations

The same recording reached the second island at tick 149, sample 37, in both cases. Shortening only the far end of the floor moved its centred field under the runner. The second measurement uses the original controls on an in-memory copy.

| Measurement | Original floor | Shortened copy |
| --- | ---: | ---: |
| Far edge along course | 13.619 m | 11.310 m |
| Near edge of soil | 8.248 m | 7.0935 m |
| Runner along course | 7.1445 m | 7.1445 m |
| Contact | No | Yes |
| New marks on landing | 0 | 1 |

On the original level a packed MCP process projected the landing and added the Prime 02 arrow. Two fresh CLI processes hid it and changed the camera aim in separate edits. **All four paintings inherited the comparison.** The unmarked and marked PNGs matched their respective Prime 02 hashes. Hiding the arrow restored the original image and preserved the parts sheet. The new camera moved the projected feet from (256.139, 121.822) to (238.348, 118.345) at 480 × 270. The measured position stayed fixed. Authored brush coordinates remain in screen space. A camera edit can require moving the arrow.

## When a result still applies

The [decision driver](../../../control/lib/graph/game/course-decision.js) always executes both alternatives for a successful explicit decision study. It measures the live field immediately before and after the landing step. The [local record](../../../control/lib/graph/game/course-observation.js) keeps one successful comparison per built level in SQLite, including its traces. A new explicit study retires the last one. Deleting the level removes its record. No saved sketch or playable game acquires the recorded footprints.

The [painter](../../../control/lib/graph/visual-development/edition.js) validates recorded inputs and compiles the current capture page. Reuse requires the same level reference, full manifest, emitted page, replay driver, observation format and input recording, plus an intact stored result. An incomplete reading is ineligible. Missing or changed evidence sends the request through the browser again. A recipe alone carries no authority to assert an observation. A different installation can replay it.

A painting reports `observation` as `inherited` or `measured` when it uses a decision. Reuse skips both browser runs. Compilation, hashing, projection and painting still cost work. This is a local record of a prior measurement. Runtime conditions outside the compiled page are not exhaustively tracked. Rehearse explicitly for a fresh observation.

## Recheck

Use Node 24, Python 3, the package dependencies and local WebGL-capable Chromium. The Prime 02 setup phase writes only to the dedicated temporary home. The last two commands produce a positive contact control from a separate in-memory level copy.

```sh
set -e
pkg="$PWD/control"  # or an extracted package with dependencies
study=research/0101/prime-03
work=$(mktemp -d)
export MOJULO_CHROMIUM=/path/to/chromium
node research/0101/prime-02/check.mjs "$pkg" rain "$work"
node "$study/measure.mjs" "$pkg" "$work" measure
python3 "$study/visit.py" "$pkg" "$work"
node "$study/measure.mjs" "$pkg" "$work" shorten
node "$study/measure.mjs" "$pkg" "$work" probe
```

The recorded run used the Prime 02 rain fixture, Node 24.24.0, Chromium 158 and an extracted npm pack with local dependencies. The opening comparison ran through the source rehearsal function. The four subsequent paintings used the extracted package through packed stdio MCP and the CLI. These were scripted operations. They establish transfer across processes. They provide no fresh-agent success rate. The browser and full registry competed for memory in this environment. After process failures we ran the measurement, transport visits and positive control in separate processes. The positive control exercised the with-press driver on the emitted page. It did not repeat the omitted-press trial.

Run the focused tests in `control` with `node_modules/.bin/vitest run lib/graph/game/course-observation.test.js lib/graph/visual-development/paint.test.js --maxWorkers=1`. The tests use a simulated capture bridge for contact states and a controlled page adapter for invalidation, with real SQLite, projection and paint. Check a changed jump, history, recording, compiled scene, damaged record, deletion, missed landing and explicit remeasurement.
