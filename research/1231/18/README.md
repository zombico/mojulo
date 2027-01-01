# 1231 × 18 · The Unfamiliar World

31 December 2026 · [Plan](../../../docs/4.0/1231.md) · [Briefs](briefs.json) · [Requests, receipts and measurements](results.json)

**Pixel hypothesis.** If the existing studio already carries a creator's intention into a new medium, we should be able to see or measure the requested consequence in its export. When a change matters, removing it should change the result.

**Outcome.** Five artifacts, three written tests met, one partial and one missed numerical target. One of the passes exposes an optional goal. This is one operator's breadth test. The five separate workspaces shared the same experienced operator and general orientation. This study gives no fresh-agent score.

| Commission | Calls | Written test | Evidence |
| --- | ---: | --- | --- |
| Orchard Night | 5 | Pass with caveat | Steering collected four apples and reached the flag. The shell displayed Cleared and granted four items. A second run with no items also cleared. |
| The Long Second | 3 | Miss | Both periods exceeded the small-angle prediction by 7.32%, outside the 5% target. The more appropriate finite-angle calculation agreed within 0.0001%. |
| The Night Archive | 5 | Partial | A same-reference edit uncovered the desk and shelving. Walking and turning worked. The dark desk did not show the requested warm pool of light. |
| The Reduction | 6 | Pass | A 2 to 1 pair with 18 and 36 teeth and approximately 6 and 8 mm bores. Solver and exported geometry agreed under sampled checks. |
| The Turning Beacon | 3 | Pass | Silent H.264 video, 60 different frames over four seconds. Front and rear attachments change visibility. The output was 640 × 1,074 despite a square recipe request. |

## Why the controls matter

* The game brief asked for a winning run with three or more items. It did not specify that collecting was mandatory. The exported level awards items and has an independent exit rule. The [browser test](game.py) used the exported controller's turn and forward inputs in 1/30 s increments toward recipe locations. It observed the shell's outcome message and screen without writing inventory, poses or victory. A new browser context took the direct route. Daylight scenery and gem markers also limit the title's visual interpretation. This demonstrates mechanical playability with known waypoints. It does not establish ease of navigation.
* The [pendulum test](science.py) estimated periods between two descending horizontal zero crossings, interpolating adjacent exported samples. At 9.8 m/s², the 1 and 1.6 m runs took 2.153971 and 2.724586 seconds. The exhibit releases both at 60°. The initial small-angle target was a poor choice for that release. A separate energy-integral calculation yields 2.153973 and 2.724584 seconds. That check explains the miss without changing the original threshold. It measures agreement with an ideal law.
* The [walk](room.py) used the native walk button, W and D, then mouse movement. The first bench covered the desk. The revision moved it, adjusted the desk and lights and disabled optional dressing. The result makes the furniture easier to see. The wall stays bright and the desk dark. This is a visual judgment and the edit changed several things together.
* The [STL test](device.py) traced both end caps of the 6 mm extrusion, counted radial tooth peaks and measured the holes across flats. Both tip diameters agree with module 2 using the standard unshifted gear proportions. The assembly's declared coupling gave a reverse half-speed output. A separate sweep rotated the exported outlines through two input turns at 0.5° intervals with that ratio. No transverse edge crossings occurred. A 5° phase error in the wheel produced a crossing. This is a discrete check. It does not certify continuous clearance, torque transfer or print tolerances.
* The camera study used the built-in lathe and turntable recipe. The report uses the unmodified clip. The gear slider draws measured STL contours for inspection. It adds no functionality to the exported mechanism.

## Scope and replay

The frozen 17 kit was 4.0.0-rc.4.1231.9 at ff2520fb. Check its ZIP against the archive digest in results.json and verify the kit SHA256SUMS. The 3.3.0 workspace launcher was used only for preliminary orientation. The five commissions used the installed 17 CLI. All 22 paid invocations exited successfully. The six-call limit per commission included detailed help, creation, edits, measurements and exports. Shared orient, tools and packs ran before the briefs, which deliberately target advertised routes. External verification, selection of recipe values and report construction are outside the budget. Some processes overlapped. Elapsed times include startup and contention. No benchmark of frame time, authoring tokens or unattended discovery follows.

No engine or generated asset was edited. Authoring included normal per-brief work such as specifying a lathe profile and calling existing gear modules from a SCAD recipe. All browser and geometry tests are observers. No post-budget repair entered the score. These paths exercise shipped Studio facilities. The test did not establish participation by every PCB component, resident saves, WebGPU or the 17 compiler.

Run `python3 research/1231/18/check.py` to check the archived receipts, including the failed target and the empty-bag control. To rebuild, install the matching kit in a private directory. Set MOJULO_CHROMIUM to a local browser, link the installed studio to TRIAL/studio and copy briefs.json into TRIAL. Use Node 24 and Python 3 with NumPy and Playwright, plus FFmpeg and ffprobe. For each commission replay results.json calls in order using `python3 visit.py TRIAL NAME help TOOL` or `python3 visit.py TRIAL NAME call TOOL --json JSON`. Substitute the references returned on this run. The game export takes the playable game's ref. Inspect the first room before the edit. The trial keeps its own output hashes and timings.

From this directory, using an absolute trial path, run the following checks. Repeated renders and generated references may differ between hosts. Keep new evidence separate from the archived run.

```sh
python3 game.py "$TRIAL"
python3 game.py "$TRIAL" --skip
python3 science.py "$TRIAL"
python3 room.py "$TRIAL"
python3 device.py "$TRIAL"
python3 record.py "$TRIAL"
python3 report.py "$TRIAL" "$TRIAL/report.html"
python3 qa.py "$TRIAL/report.html"
```

The optional trial argument to check.py and the archive builder pack.py verify the original run's hashes. Use a separate copy of the study directory with the new results.json to audit and package another run.
