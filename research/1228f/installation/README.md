# F06A · The Clean Installation

29 December 2026 · [Form](../../../docs/4.0/1228f.md) · Local evaluation only

**The kit installed cleanly. Creative delivery was uneven.** Two agents saved usable scenes, followed the CLI's viewer hint and got a successful exit with an empty gallery. In the repeat visits a new agent exported a cottage GLB and another exported a woodland HTML. Checking the files changed the verdict on motion in the other direction. A follow-up render reported 24 frames and the GIF decoded to one.

## What the visitors received

One fresh installer got the first extracted kit and its README. Six commands succeeded in order. The installer ran `node install.mjs`, `mojulo orient`, the `prime_world` list operation, `mojulo script recipes --list`, `get_adapter` and `version`. Both stores started empty.

Twenty other fresh sessions in the same model family each got one ordinary brief, free installed `mojulo orient` and up to six installed CLI invocations. Each started with its own empty HOME and MOJULO_HOME. No development history, repository, outside help or custom programs. The [runner](trial.py) returns up to 12,000 characters per invocation including diagnostics. Wrong guesses and help count. This controls calls, not tokens, elapsed time or internal world turns. Isolation also depended on participant instructions. The runner is not a security sandbox.

The first fourteen visits used 83 of 84 calls. Six fresh visitors used 36 of 36 on selected repeats after changes. The [record](visits.json) includes each brief, arguments and exit status. To repeat, use a new numeric slot for each visitor. Run `python3 trial.py /absolute/kit/studio /tmp/new-visits 1` for orientation and append each requested command beginning with mojulo or mojulo-world. Never supply the record or a prior answer to a visitor.

## Independent outcomes

The last column separates operator checks and recovery outside the budget. An exported file alone cannot establish that the full commission was met.

| Brief | First visit · f06a.1 | Repeat · f06a.2 | Operator evidence and limits |
| --- | --- | --- | --- |
| 01 Flight survival | Numeric asteroid count rejected | 17 Ashbelt Run game folder | Started in Chromium. The clock advanced and gates appeared. Timed flight course, survival rules unproven. |
| 02 Parts tray | Editable SCAD and STL | — | Parsed 28 triangles, 100 × 60 × 20 mm bounds and 33,708 mm³ volume, consistent with 3 mm walls and base. No print. |
| 03 Pendulums | Live exhibit on third creation attempt | — | Dashboard animation ran. 25 and 100 cm gave 1.00546 and 2.01092 s. Operator exported HTML later. |
| 04 Red fox | Saffron saved. Skinned export needed clips. | 18 Unsupported style, then missing plan reference | Operator recovered a static GLB from visit 04. No independent file in either visit. |
| 05 Cottage | Willow Cottage saved. Gallery had zero levels and stills. | 16 Cedar Cottage GLB | Opened first design in dashboard. Parsed second GLB, exporter reported 13,290 triangles. No architectural review. |
| 06 Spinning stool | Invalid motion tree | — | Operator corrected input on build 2. SVG had 24 frame groups, GIF had one decoded frame. No usable turntable demonstrated. |
| 07 Mountain pass | Moved and saved standalone HTML | — | Opened at turn 1 on CPU fallback. Learned a signal and reloaded at turn 2. Hardware WebGPU remains untested. |
| 08 Bar chart | Saved chart, guessed export_sketch | 15 Editable chart and SVG | Parsed region names and 8, 5, 12 in SVG. Exported earlier chart after transfer too. |
| 09 Laser effect | WAV | — | Read stereo 44.1 kHz PCM, 16,979 samples per channel. |
| 10 Woodland | Terrain saved. Gallery had zero levels and stills. | 19 Standalone Pine Hollow HTML | Browser loaded the canvas and walk/fly controls. Traversal and specified rocks unverified. |
| 11 Platform game | Blossom Ascent with two levels | — | Started first level via local HTTP and sent movement and jump input. Completion untested. |
| 12 Quadcopter | Saved Pip, called export in wrong pack | 20 Kite 154 GLB and rotor calculation | Operator exported Pip as 3MF. Kite has 84 mm spacing and 70 mm swept diameters. GLB spans 402 mm including the surface below zero. Vertices at or above zero span 154 × 154 × 24 mm. Geometric study only. |
| 13 Shared lift | Created tandem world. 78 kg exceeded 50 kg. Split and recruitment failed. | — | No joint action, tick stayed zero. |
| 14 Field guide | Rainbell offline HTML and two illustrated plates in five calls | — | Two plates do not establish two printed pages. |

Five repeat visits produced the requested kind of file. These were selected problems, with one new visitor per brief and several changes together. This sample cannot measure a general success rate or isolate the effect of wording. The study spans the studio's major creative workflows. It is not a census of every tool, renderer, template or integration.

## Changes and regression checks

The CLI names static model, world, diagram, solid and game exports. It limits the static viewer hint to games and levels. Flight help reads the accepted density names from the engine. Stored charts can now use the dashboard SVG renderer through export_model, keeping their source alongside the file. The detailed export format help still describes SVG primarily for CAD. The diagram tool and orientation give the chart route.

Run [check.py](check.py) with the installed studio directory to check the flight vocabulary, diagram preview and file, rejected chart slice and a valid CAD section. Both builds passed the bundled Studio/CLI/agent world check, eight simulated adapter sessions and 21 recovery checks. On build 2, thirteen exported recipe manifests from nine first-build homes survived import and re-export with the same names and parsed manifests. They also survived import together. Mountain Pass imported at turn 1 and position [0, -1, 0]. Bellwater F05C reopened at Quay, turn 1, revision 3. These are file transfers into new homes. No in-place upgrade was tested.

## Rebuild the second kit

Start with the trusted E09 RC.3 zip and this revision. [assemble.py](assemble.py) checks its pinned checksum list and payloads. It overlays named files from Form onto the three local packages and refreshes metadata, locks and checksums. Compiled dashboard assets remain from RC.3. This is a local evaluation build. The first kit used the pre-repair sources.

```sh
python3 research/1228f/installation/assemble.py Mojulo-4.0.0-rc.3.zip Mojulo-4.0.0-rc.3.f06a.2.zip
unzip Mojulo-4.0.0-rc.3.f06a.2.zip
cd Mojulo-4.0.0-rc.3.f06a.2
node install.mjs
node world.test.mjs studio
node adapters.test.mjs studio
python3 recovery-tests.py studio
python3 ../research/1228f/installation/check.py studio
```

Both builds installed offline from new directories with empty npm caches on Linux x64 glibc, Node 24.24, npm 11.21.3 and Python 3.12.16. Browser probes used headless Chromium with software rendering. Both game folders require local HTTP.

| Archive | SHA-256 |
| --- | --- |
| f06a.1 | e6a76bcb9cec01f5b15de369e7ebfc19edd0ba0b9a32b460ede801205c84600f |
| f06a.2 | 8cbfc105ca71e3c126a55f57fb28544e1bf6357590d1f3b2eef1aa0a96e68d56 |

**Goal progress.** F06A local audit complete. F06 stays open. Next check independent character delivery, motion that visibly changes and a completed shared action. Real plugin installations, registry delivery, additional operating systems and hardware rendering require separate evidence. No publication.
