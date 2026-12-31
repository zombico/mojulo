# 1231 × 09 · The Distribution

31 December 2026 · [Plan](../../../docs/4.0/1231.md) · [Evidence](results.json) · [Inner archive hashes](SHA256SUMS)

**Pixel hypothesis.** A freshly installed studio should show an edit to a saved workshop using only the files it ships. A world export should let us tell which part of that appearance actually travelled with the world.

## What reached the screen

| Route from the clean install | Result | Limit |
| --- | --- | --- |
| Packed stdio MCP, workshop 10 | Views on calls 4 and 6 around an edit on 5. The press moves aside and the torch becomes visible. | The press reaches 280 mm beyond a wall and 100 mm above the ceiling. |
| CLI, workshop 07 with two additional settings | Same call sequence. The wall takes the warm colour of the lamp. The press clears the bench by 985 mm and sits 25 mm inside the nearest wall. | The operator supplied both settings. The bench and tool still look like the same material. |
| CLI, portrait 09 | The original character request reached 150 seconds without returning a reference. | No portrait to assess. The deadline alone cannot identify the expensive build stage. |
| CLI, river 03 | The original request saved a recipe. The observed export timed out after writing 21,085,212 bytes. | That HTML was found on disk. The caller received neither the page nor a picture. |
| World CLI, chamber 03 | Recipe preview, bind, stale edit rejection, view and HTML export. The renderer digest matched between the view and the exported stage with 19 groups. | A single eligible room, without explicit props. |
| World CLI, furnished workshop 10 | The exact recipe and digest survived binding and export. The player contained zero prepared stages. | The room with props and dress falls outside [stageEligible](../../../world/stage-node.mjs). Use the studio's ordinary export for this workshop. |
| Installed runtime API, chamber with C17 motion | The public export function combined the same room, two actors, four lighting choices and Golden Defaults in one player. The four variants refer to a shared body. | The caller supplied the motion and opted into the policy. The ordinary workshop calls never requested that policy. |

The [08 comparison](../08/README.md) remains six pages, four first images and three observed revisions in ten fresh visits. This checkpoint used **scripted operator replays** of known inputs, with new save references and generated palette seeds. We replayed the six workshop calls and selected earlier failures, without scoring new agents. The two settings added on CLI call 5 were a 0.45 scale on the press and `cast: "authored"` on the first light. The recorded request hashes were checked before substitution. The same original adapter counted the calls. The captures changed above 12 channel levels on 486,970 pixels for CLI and 390,989 for MCP out of 491,400. The different rooms and seeds preclude a direct image-quality comparison. No claim about general speed, GPU savings or Mac performance follows from these timers.

The [fit check](fit.mjs) uses the installed definition of each piece and its footprint. It measures clearance from the press to the room bounds and bench along the placement axes. It cannot certify the walking path, all other objects or visual quality. The standalone workshop and the resident chamber are two different examples. Only the former includes the actual workshop furniture.

## Candidate boundary

Version `4.0.0-rc.4.1231.1` is a private evaluation build from the 08 tree at `2c6ba2e4`. The [builder](build.py) starts with the hash-checked F06E archive, puts nine current studio inputs into the **package**, replaces the world runtime with a fresh reviewed pack, updates all three package versions and both dependency locks, and pins the Work launcher to the resulting inner ZIP. The dashboard's compiled assets are still RC.3. This is an incremental core and dashboard repack with a freshly built world runtime. No post-install source copies, live data, package publication or plugin channel changes.

The Linux x64 glibc installation used Node 24, an empty npm cache, an isolated home and 135 local dependencies. [The audit](audit.py) verified 146 files in the inner kit and compared 5,432 core, 4,324 dashboard and 256 runtime files against their installed copies. Matching file bytes prove transport. The route checks above address use. The host adapters are local simulations. No vendor client was used. The macOS registry installer remains untested.

## Studio and recovery checks

On the first packaging pass a local connection closed after synchronous CLI work. Another run timed out during startup. Tracing showed the first stale write correctly rejected with 409, followed by a closed connection when exercising the second stale write. The revised [installed test](../../../packages/recovery-candidate/world.test.mjs) closes each connection, includes the full read in the readiness check and never retries mutations. The same three tarballs were compared byte for byte on rebuilding. Only the external test, checksums and package references to those checksums changed. The final launcher installed into another empty workspace. The unchanged runtime and CLI checks include eight local adapter sessions and 21 recovery checks. The final installed test passed Studio creation, CLI editing, agent learning, stale tick and revision rejection, Studio movement, reopen and read-only preview.

The outer archive is `Mojulo-4.0-1231-09-Test-Kit.zip`. Its SHA-256 is `7a7b5bdc352b5b68aa48a7ad4a0f5455e6fd975e229759e110c50195babdb18d`. Extract it before following START-HERE.md. Use the nested Studio ZIP to install and keep the plugin archives separate. Open the two examples directly in a desktop browser. A small window can crop the bottom of the workshop. The studio frames used a 1120 × 780 CSS viewport at scale 0.75. A window of 840 × 585 CSS pixels is a different view even if the PNG has the same dimensions.

## Offline result

On the matched viewport the two standalone workshops reopened without page errors or external requests. Compared with the live captures, 5,337 pixels in the CLI view and 10,105 in the MCP view changed by more than 12 levels in any RGB channel. The flame is animated. Both earlier 840 × 585 CSS viewport checks produced large differences in framing and are retained separately. The narrow check does not measure image loss.

In the chamber, five of the six motion samples shared a draw with the camera on one observed turn. The turn uploaded 10,561,536 actor bytes. The blue lighting switch used zero **actor** upload bytes. Changing light still requires work. The first comparison counted transfer bytes as part of actor identity and failed. The corrected check compares the complete actor records except the upload counter, checks that counter separately and verifies a saved page in a fresh browser. Ira and Tavi reopened with their turn-one positions, wrists and foot contacts under the blue light. This establishes neither whole-frame equivalence nor Mac GPU performance.

## Reproduce

Use Node 24 and npm, Python 3.12 with Pillow and Playwright, and a local Chromium with SwiftShader. Use a new root outside the repository, with no data directory overrides. Supply the original F06E test kit. The motion JSON is the [05 take](../05/take.mjs) reused in 07, with its digest in the evidence. It is input data for the player, separate from the install.

```sh
set -eu
D="$PWD/research/1231/09"
S=$(mktemp -d)
V=4.0.0-rc.4.1231.1
K="$S/clean/Mojulo-$V"
export HOME="$S/home" MOJULO_HOME="$S/state" MOJULO_UI_NO_FETCH=1
export MOJULO_SEMANTIC_INDEX_DISABLED=1 NEXT_TELEMETRY_DISABLED=1 npm_config_offline=true
export MOJULO_CHROMIUM=/absolute/path/to/chromium
unset SQLITE_PATH MOJULO_DATA_DIR
mkdir -p "$HOME"
python3 -B "$D/build.py" /path/to/Mojulo-4.0-F06E-Test-Kit.zip "$S/kit"
unzip -q "$S/kit/Mojulo-$V.zip" -d "$S/clean"
(cd "$K" && sha256sum -c SHA256SUMS && node install.mjs)
python3 -B "$D/audit.py" "$S/kit" "$K" > "$S/audit.json"
python3 -B "$D/visits.py" "$K" "$S/trial" 10 7 9 3
node "$D/fit.mjs" "$K" "$S/trial/logs" > "$S/fit.json"
node "$D/routes.mjs" "$K" "$S/trial/logs/10/recipe-6.json" "$S/rooms" /path/to/motion.json
python3 -B "$D/offline.py" "$S" workshop player
bash "$D/launch.sh" "$S/kit" "$S/launcher"
(cd "$K" && node world.test.mjs studio && node adapters.test.mjs studio && python3 recovery-tests.py studio)
python3 -B "$D/bundle.py" "$S" "$S/Mojulo-4.0-1231-09-Test-Kit.zip"
```

Use `python3 -B research/1231/09/check.py` for the historical compact record. Passing the original run directory verifies the raw file hashes. With those exact captures, `python3 research/1231/09/report.py "$S" "$S/report.html"` recreates the viewer. A new run has its own references, pictures, timestamps and timing. Do not overwrite the original evidence with an automated score.
