# 1231 × 19 · The Last Rotation

**Pixel hypothesis.** At the same turn, a world with only the required laws should produce the same visible result. Removing a real cause should still change the result. Separate a clock mismatch from a rule change.

**3D outcome.** Orchard Night opens from a single HTML file. On the three-apple variant the same walk, visits to the flag, rewards and completed save survived removing 17 controller modules. Two versions of the archive at a stated time revealed a second clock inside its flames.

This study consumes the actual [18 inputs and receipts](../18/results.json) from d5905195. It changes exported copies only. The kit, public commands and fresh-operator score are unchanged. Source selection and the new condition were human-directed study choices. Local execution uses no model. No general optimizer or hardware speedup is established.

## What the player needs

| Export | Playback bytes before study | Retained behavior and test |
| --- | ---: | --- |
| Orchard Night | 6,356,957 | Shell, level, geometry, two glyph banks. The original fetches local files through a local server. The three HTML variants embed the banks and decompress a local Blob. |
| Pendulum | 31,605 | Embedded samples, controls, two SVG views. Scrubbing to 0 and 44 changed the display. Both images repeated across fresh loads. |
| Night Archive | 3,018,205 | Geometry, renderer, camera and effects. Entrance and zoom changed on input. The separate clock experiment below used a copy. |
| Gear pair | 289,284 | Static binary STL. Recomputed contours and 1,441 placements with zero crossings. The phase error still collides. To drive it, retain the separate joint recipe. |
| Beacon | 286,027 | Silent video. Two decodes agreed on all 60 distinct frames. A player needs the codec. Re-authoring needs more than the video. |

The playback column excludes instructions, alternate presentations and editable recipes. See [results.json](results.json) for the split. File isolation tests sufficiency, not the smallest possible program. The four other exports needed no server for these checks. Browser contexts were fresh, offline and blocked service workers. Requests outside the file, data and Blob resources, WebSockets and page errors were monitored. There were no observed external or model calls. Offline geometry and video tests read local files.

## The same rule, the same packaging

| Build | HTML bytes | Expanded level bytes | Gzip of HTML bytes |
| --- | ---: | ---: | ---: |
| Control, original optional pickups | 2,325,727 | 6,231,310 | 1,622,819 |
| Gated, full controller | 2,325,907 | 6,231,963 | 1,623,132 |
| Gated, reduced controller | 2,111,719 | 5,726,814 | 1,461,418 |

The five original files gzipped separately total 1,669,615 bytes. Most of the reduction from the raw folder comes from repacking and compression. Removing modules and two live authoring hooks saves 505,149 expanded bytes and 214,188 file bytes (9.21%) at equal rules. The player keeps Core, Gait and RulesBasic including walk and follow. The bake pins each input by digest, checks the profile and fails on a changed recipe. It deliberately excludes arbitrary live edits, casting and new entities. Never apply this cut to an unknown world. Browser decompression, base64 decoding, shader startup and geometry still cost time and memory. No FPS, GPU or peak memory measurement was made.

V8 recorded 140 disjoint whole-function spans comprising 46,234 UTF-8 bytes in each gated shell with no calls across the empty, full and boundary runs. This counts the intersection of zero-call function ranges after excluding called descendants, collapsing overlaps and converting UTF-16 offsets to source bytes. It excludes the embedded level. Pause is an example of why silence on these routes cannot guarantee safe removal. The level probe saw both walk and follow after the loading screen. It cannot establish total unused code.

## The counterexample

* Control kept both results and all sampled positions from 18. Reaching the flag with zero wins. Taking four also wins.
* The study adds a guard to the existing event reducer. Each active pickup increments a fresh run counter. The flag requires three. In both gated builds zero and two fail, three and four win. On the boundary route the player actually leaves the flag for the third pickup, then returns.
* Thirteen fresh routes use controller inputs steered toward authored coordinates at 1/30 s per step. Matching routes agree on sampled transforms, step counts, observations and outcome envelopes. A warm-up could hide early play. Two visible runs explicitly waited for the veil to clear. The 780 px level initially clipped the ground on short windows. All final builds cap the height to the viewport. Reopening kept the completed run, retained three in the bag and reset progress toward the new goal to zero. This checks reload in one browser profile, with local storage enabled, not portable saves or mid-walk resume.
* Live screenshots differed at 72,065 opening pixels and 10,414 blocked-exit pixels. End and reload matched. To compare at a common time, extracted level copies enabled the built-in recorder and stepped forward at 30 Hz. At ticks 1, 45 and 90 every RGB pixel matched between the gated builds. The three pictures differed from one another. These are sampled checks, not an assertion about arbitrary live frames.

## The second clock

Initial room screenshots varied, so the comparison reads the canvas immediately on redraw in fresh contexts. In the original, requesting 500 ms freezes the main step while the flames fall back to performance.now(). The research copy passes the explicit freeze time to window.__mojClock before the step. The ordinary loop is untouched.

| 560 × 780 comparison | Entrance pixels changed | Zoom pixels changed |
| --- | ---: | ---: |
| Original, 500 ms twice | 40,783 | 32,959 |
| Shared clock, 500 ms twice | 0 | 0 |
| Shared clock, 500 to 1,400 ms | 43,627 | 39,644 |

The negative control excludes simply suppressing motion. The warmer desk requested in 18 remains unresolved. A future emitter change should carry the appropriate time through other effects and test retimed shots too.

## Replay

Run `python3 research/1231/19/check.py` for the committed observations. For a fresh build use Node 24, Python 3 with Playwright, Pillow and NumPy, local Chromium and FFmpeg. This run used Chromium 158 on Linux with SwiftShader. Use the unmodified unpacked 1231-18-Commission-Files.zip, an empty scratch directory and an absolute MOJULO_CHROMIUM path. Run from this study directory. Keep assertions enabled. Timing, shader output and gzip bytes may vary across environments.

```sh
G="$INPUT/Orchard-Night"
mkdir -p "$OUT"
node refusal.mjs "$G"
node bake.mjs "$G" "$OUT/build"
python3 inventory.py "$INPUT" "$OUT/isolated"
python3 freeze.py "$OUT"
python3 play.py "$OUT" "$G" optional harvest visible boundary repeat empty exact full
python3 play.py "$OUT" "$G" lean-visible lean-boundary lean-empty lean-exact lean-full
python3 frames.py "$OUT"
python3 record.py "$OUT"
python3 check.py "$OUT/results.json"
python3 report.py "$OUT" "$OUT/report.html"
python3 qa.py "$OUT/report.html" "$OUT"
```

The viewer is for this recorded study. Check its prose and tables against regenerated measurements before reusing it on another machine. Hashes, raw counts and negative observations are in the receipt. Replaying an existing study does not count as a fresh visit.
