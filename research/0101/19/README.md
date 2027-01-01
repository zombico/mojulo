# 0101 × 19 · The Inheritance of Intention

In phase 18, both Beacon Run visitors made a walkable trail and climb. Neither winning run required jumping. Here both fresh visitors made a single 3D course with a low sun, five floating islands and a signal light. Omitting any one jump on the tested route caused a fall and respawn. Taking all four reached the light. The game reported CLEARED in both original exports and in both separately packaged files.

| Measure | CLI | Packed stdio MCP |
| --- | ---: | ---: |
| Calls through creation | 2 | 2 |
| Paid calls through export | 5 | 6 |
| Course length | 36 m | 40 m |
| Signal centre along the course | 32.729 m | 36.329 m |
| Paid command time | 64.88 s | 46.54 s |
| From orientation ready through export, including shared worker waits | 101.47 s | 114.92 s |
| Largest child peak reported by the meter | 587 MiB | 557 MiB |
| Paid reply characters | 24,015 | 17,520 |

## What changed before the visits

The common orientation now directs agents who need platform jumps to the reach card. The card exposes an optional `quick.gaps` setting to `design_game`. For example, a reach goal with `gaps: {sky: "sunset", marker: "light", length: 36}` uses the 3D platformer Cube with a course, follow camera, platform rule and reach-exit mechanic. Plain reach and climb retain their normal paths.

The [course adapter](../../../control/lib/graph/gameworld/island-course.js) measures the pilot with reachOf, uses coursePlan and courseLaws, and passes separate landing bounds to platformField. The new dressing includes tapered rocks, peripheral scenery, takeoff marks, the sky configuration and a lamp at the existing goal. The collision, movement, fall, win, drawing and export systems already existed. No name matching, per-visitor edits or new gameplay runtime. The trial measures discovery and execution after adding this route for a known class of requests. It cannot establish spontaneous composition, creative variety or relative interface quality.

## Meter and evidence

The [brief](brief.txt), [protocol](protocol.md) and [meter](visit.py) match phase 18 byte for byte. One fresh agent per transport, separate homes, one shared worker, a free orientation and at most six paid invocations, including help, errors and checks. Limits were 150 seconds per call and 12,000 characters per reply. No token counts were recorded. Engineering, isolated smoke tests, the operator’s browser review and packaging were outside the meter. No model runs during play.

Both read the reach card and built on their second call. The CLI author then read export help, checked the existing game and exported. The first frame passed, but automatic traversal stopped at spawn and left completion unproved. The MCP author read two manuals, tried a preview without a patch and used the final call for export. That rejected preview counted. The saved games predate the operator tests.

[Results and hashes](results.json) cover the original folders. Gap widths were 0.535, 0.765, 0.918 and 1.071 m in both. In the exported level, a 60 Hz replay ran forward, dropping one jump per attempt in sequence. Each miss returned the player to [0, 1, 0]. The final attempt landed on islands 2 through 5 and won within 0.8 m of the lamp. This tests the intended route. The follow view compresses the gaps, and the two games differ chiefly in runway length. No human difficulty, frame rate or all-path guarantee is implied.

Separate Chromium tests clicked Play, waited for the level, clicked inside and used W and Space. The harness paced drawing and stepped the existing controller at 30 Hz between draws. The shell received the game’s own outcome. No external requests, media play, buffer starts or oscillator starts were detected. Both folders require a local web server for asset loading. Direct file opens failed in Chromium. Single-file copies use embedded banks and a Blob URL for the level and were checked separately from disk.

## Replay

Source baseline dd8b4c72b83d0418f4da132408fde67d3bd808a8 on 0101-consolidated. The phase 18 local kit used 4.0.0-rc.4.1231.9 with the non-test control/lib and control/scripts changes from f2af5247 through phase 17. Only the eight production files in the phase 19 patch changed for the new kit. The library fingerprint stayed constant through both visits.

On Node 24 with control dependencies installed, run `node research/0101/19/verify.mjs` or pass the absolute installed Mojulo package directory. The seven checks cover ordinary trail and climb routing, invalid combinations, floor and collider agreement, and the goal at five course lengths. The meter expects a local installed kit at kit/studio/node_modules beside it. Use separate empty visit directories for new runs. The study archive holds the raw folders, logs, browser scripts and packaging helper.

The next useful test is whether Mojulo itself can reproduce a win and an omitted-action failure before it tells a creator the game is complete.
