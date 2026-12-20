# Alpha 4E · When the town changes

A current render and a current artistic decision have different lifetimes. The cliff moved and six frames changed while the inherited direction still worked. The commission turned from relief to dread without changing any pixels. The director reopened the ending in all three cameras.

## Setup

Each isolated intervention starts with [4D](../world-alpha4d)'s selected J and its warm nine-frame cache. We reused the live Bellwater scene, cameras, expression budget and CPU postprocessing. The new study adapter is local to this directory. It leaves 4D intact.

1. Force all nine renders of J on each new input. This is the reference for pixel correctness. Full recomposition here means rerunning the renderer with fixed direction. We did not commission a separate artist to redesign each case.
2. Ask the unchanged 4D desk for J with a warm ledger. Measure decoded RGB disagreement with the reference.
3. Reuse only frames whose input fingerprints still match. Independently execute the reference and check all nine outputs including cache hits.
4. Give a single fresh director the [task](task.txt), original rationale and controls, original sheet and all six changed sheets. It saw the case descriptions, without metrics or previous conversation. It supplied [patches](proposals.json), then inspected all six output sheets and [recorded its verdicts](final.md). Render each plan against the changed inputs and compare with another full execution. Each intervention has its own eight-unit cap. The director could release inherited artistic choices, including the belfry setting. The six protected surface IDs stayed immutable to the director.

## Results

| Intervention | Stale 4D frames | Input refresh | Additional direction renders | Director verdict |
|---|---:|---:|---:|---|
| Blue middle awning | 6 | 6 | 6 | Revise |
| Outcrop obscuring tower | 6 | 6 | 0 | Open |
| Brighter river | 6 | 6 | 8 | Revise |
| Local cliff displacement | 6 | 6 | 0 | Keep |
| Private dread | 0 | 0 | 3 | Revise |
| Fabric provider output | 2 | 2 | 2 | Revise |
| Total | 26 | 26 | 19 | 4 revised, 1 kept, 1 open |

The old desk spent zero render calls and returned 28/54 correct frames. The adapter spent 26 for 54/54. Visual review added 19 renders, giving 45 total for the two checkpoints compared with 108 if both checkpoints were always fully recomputed. The initial warm cache, full reference runs, geometry generation, hashing, I/O and model work are excluded from those policy counts. The comparison measures render calls, with no claim of elapsed time or inference savings. See [digests and frame lists](results.json).

The outcrop fully hides the tower from Span and reduces its original 34,064 visible ownership samples in Cut to 4,336 before downsampling. The source of the signal became illegible to this director. The fallback still displays J and carries no approval. Brighter water affected two cameras directly, but the director redistributed the limited allowance across surfaces, causing two additional changes in Span as well.

## Evidence boundary

The adapter hashes the 4D renderer file, tag vocabulary, full camera base and ownership map, visible controls and actual provider output where positive grain is used. Smoothing can sample adjacent pixels, so the whole base participates. The adapter checks inputs again and verifies cached RGB digests before accepting a set. It assumes a stable executable environment and offline files. These checks do not provide an atomic live snapshot. Provider output was altered under the same names without a cache notification. Discovery begins at the materialized render inputs. If an upstream edit never reaches those files, this adapter cannot discover it.

The cliff and outcrop are real mesh edits followed by raster, shadows, observation and texture generation. Cloth and water edits operate on the rendered base. The provider case substitutes fabric gain values. It tests changed output, not identity changes with identical output. The changed brief requires human or agent review even when all render keys match. The review was explicitly requested for every case. No automated discovery of creative dependencies, blind preference study or general theory of artistic quality is implied.

## Replay

Use the [4B instructions](../world-alpha4b/README.md) through texture.mjs in a fresh output directory with the same software versions. The following commands run there. The base J digests must match the 4D record.

```sh
set -e
study=/absolute/path/to/mojulo/docs/world-alpha4e
python "$study/worlds.py"
python "$study/audit.py" "$study/proposals.json"
python "$study/test_audit.py"
python "$study/viewer.py"
```

Open Bellwater-Changes.html. Compare each stage with the arrows. The outline marks fresh renders for that transition. Replay applies the saved director decisions. For another live review run audit.py without the proposals first. Supply changes/*-before.png as the seven named sheets in task.txt, together with 4B's brief and interface, 4D's final.md and J's plan. Then rerun with new proposals and present the after sheets.
