# The Observer · Alpha 5B

How much of a walk does an agent need to see to compare two treatments? This study measures the images the machine requests. It leaves the artistic judgment to the viewer.

## One eye, two treatments

The original hoverbot drives the actual S19 Bellwater geometry through a new capture adapter. It samples the market approach and bridge every quarter second at 1.4 m/s. Ground follows the authored walking surfaces with the eye 1.7 m above them. There are 50 poses across 17.15 m, ending on the bridge facing the landing. No holes or steps above the bot's threshold were reported. The route turns abruptly with its heading. It is a camera survey, with no body collision audit.

The driver replays the Alpha 5 store and uses both the published decisions and withheld candidate preview. Each beat lasts ten samples. This timing, route and the 15 lamp mounts are study choices. The original study had screen coordinates. See scene.js for their new XYZ placements. S19 uses east/up/south, the hoverbot uses east/north/up. The viewer uses the agent's palette with new material and glow settings. There is no physical light transport or modification to the published ledger.

## What the first policy missed

The first policy requested images at arrival, new beats, sharp turns and changes in the set of visible festival or passage lights. Visibility uses a centre ray against the town mesh. At 1.75 seconds a lantern beyond the frame still cast a visible glow. Neither treatment requested an image. That pose had the largest difference between the treatments by the study's pixel measure.

The revised rule also checks nearby festival sprites whose centres are outside the screen but whose bounds overlap the view. The three-metre cutoff and sprite width are local heuristics, introduced after inspecting the reference. The paired pass takes both pictures if either direction requests one. This retains a matched comparison even when a concern exists in only one version.

| Actual pass | Bridge only | Whole town | JPEG bytes | Draw calls |
|---|---:|---:|---:|---:|
| Full reference | 50 | 50 | 6,339,750 | 3,291 |
| Centre checks | 10 | 8 | 1,119,952 | 627 |
| Include edge glow | 15 | 10 | 1,482,901 | 822 |
| Matched observations | 15 | 15 | 1,763,980 | 982 |

All selected JPEGs matched their reference bytes. The matched pass saved 70% of renders and about 72% of JPEG bytes. One local timed invocation each took 35.37 s full and 16.17 s matched, including store replay, browser startup, probes, rendering and writes. These are individual software-rendering measurements. All runs still probe 50 poses. The full reference also performs the probes for comparability. No model calls, provider tokens or human preference scores were measured.

The audit counts pixels where at least one decoded channel differs by more than 32 between the two treatments. This diagnostic can miss meaningful small features. It is used after capture and never used for selection. The peak finding is in-sample. A new path is needed to test transfer. The viewer bundles every reference JPEG and can display the retained subset. Its file size includes the full audit.

## Replay

Use Node 22.15+ with control dependencies installed, Python 3.10+ with Pillow, and a local WebGL2-capable Chromium. The driver uses the repository loader and openHoverBot without changes. For this run the available partial checkout used Three 0.187.0 from npm, puppeteer-core 24.43.1 and Chromium 133 with SwiftShader. Set THREE_BUILD to the absolute path of the npm three/build directory to use that version. With no override the script reads the repo's vendor modules. Browser and renderer versions can affect exact bytes.

From the repository root, with MOJULO_CHROMIUM set to the browser executable, run

```sh
study="$PWD/docs/world-alpha5b"
node --test "$study/select.test.mjs"
mkdir -p /tmp/bellwater-observer
cd /tmp/bellwater-observer
node "$study/run.mjs"
node "$study/run.mjs" --select
node "$study/run.mjs" --edges
node "$study/run.mjs" --paired
python3 "$study/audit.py"
```

Each pass can run independently. Use a clean working directory. The audit checks poses, ledger, per-frame render counts, matched bytes, five-beat coverage and peak inclusion. It writes results.json and Observer.html. The checked-in results file records this particular run.
