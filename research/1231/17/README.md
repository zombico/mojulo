# 1231 × 17 · The Inheritance of Life

**Pixel hypothesis.** If a character belongs to the world, inspecting her sword should identify the same source as inspecting her face. Reopening a saved turn should reproduce the pose and the next consequence.

**3D outcome.** A mage from visit 2 occupies Iva's role in visit 1's workshop at the Quay. Select **Learn signals from Ren**, **Save playable HTML**, then **Wait one turn** twice. Open the saved page and wait once. The world grants travel to the Tower and the sword drill follows the same sequence. The save is playable offline. The study combines two independent creations with operator assistance.

## What the run established

| Check | Observation |
| --- | --- |
| Causality | Travel before training was refused without spending gas. Waiting alone gave pose 0 at tick 1. Learning gave pose 4 at tick 1 and left 23 of 24 gas. The return from the Tower gave pose 12 at tick 3. |
| Rig | 73,964 source vertices, 141,212 body triangles, 8,780 sword triangles, 70 bones. Both ankles stayed planted across 97 solved samples. The soles required a 24.658 mm vertical offset. |
| Gear | The right-hand mount and grip centres agreed. The greatest sword tip discrepancy against the rig transform was below 0.000001 m. This checks attachment and ground clearance. Finger contact, obstacle clearance and combat remain untested. |
| Expression | The saved listening track drove 21 active controls. With the head and skeleton held fixed, all 97 samples differed from neutral. Peak displacement along one coordinate was 12.35 mm. The relational head is the body's own face. Likeness to the separate fitted portrait remains unverified. |
| Pixel trace | Face (424,192), robe (415,442) and sword (547,244) returned the same source and distinct triangle addresses. Each inspector RGB value matched its screenshot pixel. |
| Return | At 840 × 585 the teaching turn changed 21,723 pixels. Reopened and continued images both matched their uninterrupted counterparts at every RGB channel. The actual browser download also returned through the installed native importer. |
| Cost | 8,026,636 bytes in the initial HTML. Each changed sample writes 1,911,264 position and normal bytes on the CPU, four samples in the measured advancing turn. Zero model calls in play. No hardware timing or GPU savings measured. |

The comparison uses offline Chromium with software WebGL, the spawn camera and a fixed lamp clock. The world clock advances normally. Separate playback uses ordinary visible buttons with a live camera and lamp. These measurements describe one renderer and one scene.

## Limits and implementation

The timed-out character came from a read-only SQLite lookup. Both original source hashes match the [16 receipts](../16/results.json). The press in the workshop hit a wall and ceiling and overlapped a workbench. On a copy the operator moved it to (5.01, 4.64) at scale 0.42. Two lamp color warnings remain. A first version exposed knees through the robe. Two garment adjustments now respond to knee travel and pelvis descent. These are specific to this costume. Neither original was overwritten.

The authoring scripts bind one saved recipe and its own gear and expression to an existing chop clip. The role, placement and relation between signals and the drill were chosen for this test. The world supplies the capability and time. Learning later joins the absolute world clock. Play performs local mesh deformation and redraws the stage. A native save pins identity and resource content. Exporting it needs the matching compiled actor again. The browser save contains the full resource. This is an experimental Node route. Neither the ordinary Hero link nor fresh CLI and MCP creation has demonstrated this assembly independently. Study 16 remains at 6/4/3.

## Verification

Run `node research/1231/17/check.mjs` with Node 24 from the repository root. This checks public receipts and exercises the deformation and validation code. Full reproduction uses the private 16 trial directory, the F06E kit from 09, Python with Playwright and Pillow, and a Chromium binary. Set TRIAL, KIT and MOJULO_CHROMIUM first. Keep all working data outside the checkout.

```sh
set -eu
d="$PWD/research/1231/17"
s=$(mktemp -d)
export MOJULO_HOME="$s/state" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
export MOJULO_FACE_RIG_DIR="$s/rig" npm_config_offline=true
python3 -B "$d/candidate.py" "$KIT" "$s/build"
name=Mojulo-4.0.0-rc.4.1231.9
unzip -q "$s/build/$name.zip" -d "$s"
(cd "$s/$name" && sha256sum -c --quiet SHA256SUMS && node install.mjs)
ln -s "$s/$name/studio" "$s/studio"
python3 -B "$d/sources.py" "$TRIAL" "$s"
node "$d/face.mjs" "$s"
node "$d/compile.mjs" "$s"
node "$d/run.mjs" "$s" "$s/run"
python3 -B "$d/watch.py" "$s/run"
python3 -B "$d/watch.py" "$s/run" --probe
node "$d/verify.mjs" "$s" "$s/run"
python3 -B "$d/play.py" "$s/run/player.html"
python3 -B "$d/report.py" "$s/run" "$s/replay.html"
python3 -B "$d/qa.py" "$s/replay.html"
```

The report generator checks this run's byte count and image results. Inspect new receipts separately when rebuilding on another renderer or after changing the runtime.
