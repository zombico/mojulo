# Reproduce 02

Use Node 24, npm, Git, Python 3.12, tar, Bash and the original trusted study archives. A full run is optional. The compact check reads the saved measurements only. Use disposable directories for full runs. The installed 3.3 core plus 4.0 alpha runtime below is an internal compatibility test. It is not a distribution instruction for users.

## Baseline and installed probes

Run from the 02 checkout. Set WORK to a new absolute scratch directory outside it. The census reads a clean Git tree and excludes generated audit files by using the 01 commit. Install the control dependencies in that worktree and the 02 checkout. The Linux study used the existing offline kit dependencies with the matching SWC, Next parser and es-module-lexer versions. For the commands below, make sure the locked dependencies are available, including the platform SQLite module. The control dependency tree must not already contain the world runtime.

```sh
set -eu
HERE=$PWD/research/1231/02
mkdir -p "$WORK/logs"
git worktree add --detach "$WORK/base" 5521a1232536ff4f71ba1efcc1d169de8e98b739
cd "$WORK/base"
(cd control && npm ci --ignore-scripts)
node research/1228e/census/scan.mjs "$WORK/census"
(cd control && npm pack --offline --pack-destination "$WORK")
node packages/world-runtime/pack.mjs "$WORK"
M="$WORK/paired/node_modules"
mkdir -p "$M/mojulo" "$M/@mojulo/world-runtime"
tar xzf "$WORK/mojulo-3.3.0.tgz" --strip-components=1 -C "$M/mojulo"
tar xzf "$WORK/mojulo-world-runtime-4.0.0-alpha.52.tgz" --strip-components=1 -C "$M/@mojulo/world-runtime"
ln -s "$PWD/control/node_modules" "$M/mojulo/node_modules"
export MOJULO_CHROMIUM=/absolute/path/to/chromium
python3 "$HERE/trace.py" "$WORK/paired" "$WORK/trace"
node "$HERE/pin.mjs" "$WORK/paired" "$WORK/trace" > "$WORK/pin.json"
node "$HERE/index.mjs" "$WORK"
node research/1228d1/verify.mjs > "$WORK/logs/d1.log"
node research/1228d/verify.mjs > "$WORK/logs/d.log"
```

The trace uses temporary homes and V8 coverage. Do not publish raw process logs or user saves. A fresh room with the original input may acquire a different palette seed. The test checks light neutrality and path selection. Phase 01 fixes the palette for byte comparisons.

## Browser and external evidence

Install developer Playwright outside the product. Set CHROME_DIR to the directory containing Chromium named chromium and its SwiftShader libraries. Set STUDIES to the folder containing The-Inheritance-of-Discernment.html and The-Measure-of-Equivalence.html. Run the original [PCB steps](../../pcb-manifestation-01/README.md) from the same baseline checkout.

```sh
P="$PWD/research/pcb-manifestation-01"
node "$P/build.mjs" "$WORK/gpu"
(cd "$WORK/gpu" && node "$P/verify.cjs" && node "$P/transfer.cjs" "$STUDIES")
unzip -q "$C17" -d "$WORK/c17"
(cd "$WORK/c17" && python3 wind/pack.py)
```

C17 is the path to Game-Studio-C17.zip. In the extracted disposable directory, run `npm test` and capture stdout and stderr in `$WORK/logs/c17.log`. The archived suite currently exits nonzero at the hand assertion. If it passes or fails elsewhere, investigate that change instead of assuming the original result. The isolated probe keeps the threshold and logs both arms of the comparison. It evaluates only the audited translations.

```sh
python3 "$HERE/hands.py" "$WORK/c17" > "$WORK/hands.json"
python3 "$HERE/cast.py" "$WORK" "$C17"
cd "$HERE/../../.."
node "$HERE/prove.mjs" "$WORK/logs/suites"
python3 "$HERE/report.py" "$WORK"
```

The run covered 62 Node entry files, including the suites list, additional world tests and runtime preservation. In the original audit, the first browser fixture stopped on a missing DOM method. The fixture was fixed, an accessible label assertion added, and the file rerun. A local 180-second process limit interrupted standalone testing. The complete file passed without that limit and the final runner omits it. The summary counts the latest completed run of each file once. The external C17 suite is reported independently. The compact receipt excludes raw paths, timing logs and private assets.

The report is a baseline instrument. Once the implementation changes, review the negative stage expectation, joint measurements, exact counts, release package names, source revision and table labels before using it to certify a successor.
