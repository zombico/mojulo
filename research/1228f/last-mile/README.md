# F06B · The Last Mile

29 December 2026 · [Form](../../../docs/4.0/1228f.md) · [Clean installation](../installation/README.md)

**Three specific briefs reached observable results on the revised local kit.** Six fresh agents from the same model family each received one original request, free installed orientation and up to six CLI calls. Separate empty homes, the [same runner](../installation/trial.py) and the same 12,000-character reply cap applied throughout. The [visit record](visits.json) includes requests, arguments and exit codes. No visitor had repository access as part of the task. Isolation relied in part on instructions. Operator diagnosis, tests, previews and portable copies came afterward, outside the call counts.

| Brief | Unchanged f06a.2 | Revised f06b.1 | Independent check |
| --- | --- | --- | --- |
| Fox | 6 calls. Static GLB, supplied colours ignored | 6 calls. Rowan, static GLB, 542,072 bytes | Imported both into Blender 4.3.2. Rowan has a vermilion body, cream belly, cream tail tip and dark socks. Head retains a warmer brown. The large studio floor was hidden for the preview only. |
| Spinning stool | 6 calls. Invalid joint tree prevented rendering | 3 calls. Sorrel, 96-frame GIF | Decoded all 96 composited RGB frames, counted 96 unique hashes, summed 4,800 ms. Viewed different angles of the seat, three legs and stretchers. |
| Shared lift | 6 calls. 78 kg exceeded 50 kg, no movement | 6 calls. Lockyard, witnessed 80 kg installation | Reopened turn 7 with 17 gas. Restored operator exports into separate homes from both HTML and JSON. Each returned the same state as seven individual waits on f06a.2. |

## What changed

- **Animal.** The species path now applies explicit colours to a copy of the palette before compiling the stored plan. A requested belly adds surface paint to the torso. Unsupported slots and malformed hex codes fail early. Head materials may be independent of the coat. No change to the existing fox shape was required.
- **Motion.** A 3D array of literal lathes can stand alone. The camera guide gives a spindle example and identifies object coordinates and camera arrays. The GIF writer reads encoded pages back from disk. The result distinguishes rendered samples from GIF pages, which can coalesce. The regression test also compares decoded images.
- **World.** Freight repair and gripping a movable block are different operations. The installed guide describes both. A counted wait executes each existing wait in sequence. Each consumes world gas and commits individually. An invalid count is rejected before any step. If an individual step fails later, inspect the save before resuming.

In Lockyard the visitor used waits of 5, 1 and 1. The first four turns exposed timber damage. Ren combined 78 kg of cedar and a 2 kg peg on turn 5. On turn 6 the team braced the assembly. On turn 7 Ren and Iva both moved one metre along positive Y and installed it on deck 2. The record names both actors, gives the mass and positions, and marks the installation witnessed. A proposed route or the earlier brace alone would have been insufficient. The visitor discovered how to advance the keeper's work. The simulation chose the joint move. Directly commanding a partner to push an arbitrary object remains untested here.

**Budget boundary.** Both rounds had the same six-call ceiling. The first used 18 calls and the second 15. A revised call can cover more elapsed world turns. The comparison measures what the installed interface allows within six calls, with equal starting world gas. It cannot isolate agent reasoning or establish reliability from one repeat per brief.

## Rebuild and check

Use the exact F06A archive from commit 5908925 (SHA-256 8cbfc105ca71e3c126a55f57fb28544e1bf6357590d1f3b2eef1aa0a96e68d56). Build F06A at that revision if needed. The [builder](build.py) checks its pinned payload list and replaces selected sources in the three packages. Compiled dashboard assets remain from RC.3.

```sh
python3 research/1228f/last-mile/build.py Mojulo-4.0.0-rc.3.f06a.2.zip Mojulo-4.0.0-rc.3.f06b.1.zip
unzip Mojulo-4.0.0-rc.3.f06b.1.zip
cd Mojulo-4.0.0-rc.3.f06b.1
node install.mjs
node world.test.mjs studio
node adapters.test.mjs studio
python3 recovery-tests.py studio
python3 ../research/1228f/last-mile/check.py studio
```

The [regression checks](check.py) require Pillow for independent GIF decoding. They use a shorter 12-frame replay and compare the full state of one counted wait against seven individual waits. The bundled Studio round trip, eight simulated adapter sessions and 21 recovery checks passed on the installed Linux x64 build. F06B archive SHA-256 is 276f8612f40afc4b1862ff2bf74d2c2627f1605686c32ef7cf045ec7e6d1f295.

**Goal progress.** Close these three local examples. Keep F06 open for actual host installation and distribution verification. No registry, marketplace or hardware claims.
