# Study 06 · What survives a world edit?

Start in the limestone cove at dusk. Move the sun to dawn. The light changes the colours of 59,190 faces, yet the entire ordered mesh survives. We can send the new colours to someone who already has dusk and reconstruct the dawn scene exactly. We can also ask a separate question. How much of the calculation that produced those colours can we skip?

## Experiment

Use `resolveWorldScene` at baseline `ba913c1` with the GeoCube preset `limestone-crags`, domain `cove-dusk`, sketch ref `study-06`, title `Cove` and default seed. Each row compares an independent edit to that same dusk scene. The dusk payload occupies 15,860,402 bytes of compact JSON.

| Edit | Matching geometry | Identical whole faces | Update bytes |
| --- | ---: | ---: | ---: |
| Dawn | 61,507 | 2,317 | 2,920,570 |
| Noon | 61,507 | 4,133 | 2,920,575 |
| Rain | 61,507 | 61,507 | 371 |
| Snow | 61,507 | 61,507 | 371 |
| Rain with clouds following weather | 61,507 | 61,507 | 484,737 |
| Thunderstorm with clouds following weather | 61,507 | 61,507 | 484,745 |
| Stone, grass and sand palette | 61,507 | 2,345 | 2,919,421 |
| Dawn, new palette, rain and linked clouds | 61,507 | 0 | 3,448,135 |
| Grit set to zero | 42,733 | 0 | Full rebuild |
| Switch domain to crag-path | 0 | 0 | Full rebuild |

The combined edit gives the clearest result. Every face changed, yet every corner, normal and group stayed in place. Replacing two colour columns and the changed scene fields reconstructs all 16,387,961 bytes from a 3,448,135-byte update (79.0% smaller). Returning to dusk after the domain switch reproduced the original digest.

Geometry matches require the same group and exact ordered corners. Both face counts use multisets so repeated faces can match only as many times as they occurred. Updates additionally require the same face sequence and property layout. A complete face includes normals, paint and other attributes. The script hashes the remaining payload fields individually and the entire serialized payload with SHA-256.

The cove's walk settings (including spawn and climbs), seven anchors and four cameras survive even the grit change. The domain switch changes all three. These are checks on serialized scene data. They do not establish identical collision behaviour on changed terrain or cover live game state, NPC logic or a running physics simulation.

## What changes

- **Precipitation alone.** Rain and snow only add the weather channel. Reading the climate and deriving its seed from the sketch ref reproduces each full result directly from dusk. This shortcut is specific to the bare fixture. Wind, clock, style air, wet surfaces and other consumers of weather require their own checks.
- **Cloud cover.** With the same rain and `clouds: 'weather'`, sky and localMeru also change. A weather-only patch would leave a stale sky even though every face still matches.
- **Light and palette.** Dawn and noon change background, haze, fabric, sky, localMeru, geocube and vertexContrast. The palette edit changes stone, grass and sand together. It changes localMeru, geocube and vertexContrast. The only face columns that change are `fill` and `cornerFills`.
- **Surface detail.** Setting grit to zero leaves 44,429 faces. Of those, 42,733 match old geometry, but none match a whole old face. The ordered update must be discarded. Switching to crag-path shares zero matching faces. A palette change and a change in how the land is sculpted need different invalidation rules.

## Two distinct savings

**Payload.** For a client holding the exact dusk payload, send its digest, the target key order, changed top-level fields and complete changed face columns. The script round-trips that update through JSON, applies it to dusk and requires the same digest as a full build. Dawn takes 81.6% fewer bytes this way. This is an uncompressed representation study. It still builds the reference target, and measures neither network compression nor model tokens.

**Calculation.** Each ordinary cove build enters GeoCube assembly, terrain planning, ground construction, walk construction, light baking and land shading, including the precipitation-only cases. In the second run a process-local hook retains one result of `shapeOf` in `local-meru/shading.js`. This function finds welded neighbours, crevices, ridges and surface blend weights. Its input key covers ordered groups, normals, corners and mixing options (rings and seed). The colours are evaluated again. Every output must match the corresponding independent build.

All 12 replay payloads matched their reference digests. Eight calls skipped shape computation, including the combined edit. The initial build, grit change, domain switch and return to the evicted cove all missed. The return still matched the original dusk digest.

In one Node 24 run, the eight hits spent 82–145 ms forming the key (median 93 ms). The two uncached dusk shape builds took 742 and 723 ms excluding key construction. Key construction itself spiked to 699 ms on the return to dusk. These are observations of one stage under variable machine load. Hashing large arrays can be expensive. A stable revision ID from the terrain builder could remove that scan if it covers every input listed above.

## 06b · Recognize terrain before generating faces

Can a recent land edit reuse the neighbours and surface weights from the previous scene without reading its mesh? For this experiment the editor keeps two entries, discarding the least recently used when a third arrives. It computes the key before calling `resolveWorldScene`.

For the limestone fixtures the key is the ordered tuple (preset, domain, view, seed, grit). For example, the cove at dusk and the same cove at dawn both give `["limestone-crags","cove-dusk","land",1,"preset"]`. A new view, a new trail seed or a change to grit gets a separate entry. GeoCube accepts a seed on the trail view and refuses it on plain land.

The key is deliberately narrow. The script recognizes a small set of colours, hours and weather inputs. Unknown fields, other presets, buildings, wind overrides, custom climates and unsupported views are ineligible. Eligibility never replaces GeoCube validation. Every request still goes through the resolver. The preset definitions and render context remain fixed for the process. A key stored across sessions would need to account for changes in those definitions and the implementation.

### Check for false matches

1. Build each target independently. Record both the complete scene digest and a fingerprint of exactly what the shading calculation receives (ordered face groups, normals, corners and mix options).
2. Replay the edits using only the small input key for lookup. On a hit, compare the selected entry's reference fingerprint with the target's reference fingerprint. A mismatch fails the run. The replay never scans the faces to choose an entry.
3. Compare each resulting scene to its independent build, including after eviction. Verify that changes to grit, domain, view and trail seed change the full input fingerprint.

| Sequence | Expected behaviour |
| --- | --- |
| Original cove, dawn, rain, snow, storm, palette | Build once, reuse five times |
| Smooth surface, then combined colour, light and weather edit at original grit | Build smooth, reuse the original terrain |
| Crag path, then original cove | Evict smooth, reuse the cove |
| Trail seed 3, then seed 5 | Build both, evict crag path then cove |
| Trail seed 3 at noon, then original cove | Reuse the trail, rebuild the evicted cove |

All 14 replays matched their independent scene digests. All eight hits matched their target shape fingerprints. All ten shared cases also matched the preceding study's saved results in this run.

| Operation on the eight matched edits | Median | Range |
| --- | ---: | ---: |
| Fingerprint full shape inputs in reference pass | 124.42 ms | 72.85–233.12 ms |
| Compute recipe key and look up entry in replay | 0.043 ms | 0.026–0.083 ms |
| Build shape in reference pass | 816 ms | 499–1,362 ms |

The eight skipped calculations took 6.37 seconds in the reference pass. The old mesh fingerprint was itself experimental, so its cost cannot be counted as a production saving. Median whole-scene resolution on those edits was 6.01 seconds in the reference pass after subtracting fingerprint time and 3.56 seconds in replay. Even misses ran faster in replay. The reference pass ran first and overlapped a separate heap probe. Machine load and warm-up confound the difference. Use alternating runs under controlled load before attributing any end-to-end improvement to this cache.

### Memory and scope

In a separate Node 24 process, dropping the cove entry released about 19.27 MB of JavaScript heap. Dropping the seed 3 trail entry released about 19.51 MB. The estimate uses heap differences after forced garbage collection, with payloads out of scope. It excludes GPU memory and does not measure total process usage.

This experiment only skips `shapeOf`. Planning, geometry construction, lighting and the remaining paint calculations still run. Keep the experiment local to an editing session. Before expanding eligibility, test a settlement where rain can change the surfaces and a terrain whose shape depends on a style card. A production implementation should derive its key from resolved terrain dependencies, enforce a memory budget and fall back to a cold build for unsupported inputs.

## Reproduce

Run from `control` with dependencies installed and Node 24. The second command consumes the first run's JSON lines. The tracing hooks live only in the study process.

```sh
work=$(mktemp -d)
export MOJULO_DATA_DIR="$work/data"
node scripts/world-revisions.mjs > "$work/full.jsonl" &&
node scripts/world-revisions.mjs "$work/full.jsonl"
```

For 06b, run the isolated replay and heap measurements separately.

```sh
node scripts/terrain-identity.mjs
node --expose-gc scripts/terrain-identity.mjs --heap
```

This study leaves the production compiler unchanged. Human visual review remains separate.
