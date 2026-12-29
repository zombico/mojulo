# CLOSE 04 · Embodied Action

Research intake for E03A, checked against the E02 named-save contract from 1228e-consolidated at 6888d480fa5b5a01989c226216d17dc247b833a7. The High Pass application uses the embedded 1228e Westward Harbour browser runtime. No installed entry point changes. Run with Node 24 and the trusted original distribution and head table supplied in the source kit.

```sh
node research/1228e/character/action/check.mjs /path/to/heads.json /path/to/Westward-Harbour-1228e.html
```

The optional third argument writes a new Brann project at the fort. Use a fresh output path. The test imports JavaScript from the trusted game distribution. Never substitute a player-supplied HTML file. The viewer imports data-only JSON.

## Character to world

Bind one project character to High Pass's Scout with takePost. A role swap exchanges the two bindings and leaves both characters, both worlds and all equipment intact. The role knows the trail. The character owns the practice. This is an explicit choice for the two-world demonstration.

Create a native session from scout(project).checkpoint. Supply controlPost with the project, session and a pose function taking the current character record, clip and time. Materialize the record, select its trusted head, and use bindBody with repair, balance 1, an art direction and actionArms enabled. Cache the rig only while the anatomy, motion inputs and memory agree. Each call must return a fresh posed frame. Use the optional display callback to show that very frame. Returning false cancels before the world command.

- Reach reads wrist and shoulder ring centroids. At the end of the take the right wrist has to reach at least 110 mm beyond the shoulder midpoint on the lateral axis and 62 mm forward of its own shoulder, with no more than 210 mm drop. The guide must offer the trail lesson.
- Guard requires both wrists at least 84 mm above the corresponding elbow and both knees bent beyond 12 degrees. It prepares one crossing and expires on cancellation of that crossing, reassignment or reload. It never consumes a world turn.
- Crossing requires the lesson, a fresh guard and a valid exit. At sampled instants the two-step Groundfall solve must show continuous support, clearance above 10 mm for each foot and subsequent contact with load above 0.5 on each side. The game sends one native walk. An accepted arrival records one practice observation. The controller does not invent an equipment job for this route.

The limits are artistic interaction tolerances in the authored coordinate system. The signal is a gesture, with no prop collision simulation. This is a discrete action controller. It does not provide free movement, combat, impact physics, animation blending between clips or a general-purpose skeleton importer.

## Preserved paths

Only an opt-in illustrated guard or reach requests the new arm solve. On Brann, those actions use the existing balanced shoulder shape and 181 mm and 251 mm segments. They skip the walk-specific hip lift and leg edits. The other two bodies use their source arm extents. The hand axes drive the illustrated gloves. The guard follows an arc relative to the moving chest with clearance for different shoulder spans.

The walk observation uses the 17 channels from Character 03. It samples the actual actor's two-step solve at 20 Hz, including both endpoints, with and without the performance contribution. This is a deterministic model measurement, not player motion capture. Identity saves store the resulting observation. Pose previews change neither clock. The controller checks the world tick, author revision and checkpoint before submitting a native action. The existing native store remains responsible for committing it.

## Verification

The checks exercise both geometry densities, full guard and reach cycles for Brann, unchanged walk and lookout meshes, matching ankles, deliberately displaced wrists, cancellation, concurrent input rejection, stale clocks, native lessons, round trips with a reconstructed browser session and equipment preservation. The gap check measures distance between projected glove centres in 3D. It does not certify every triangle as collision-free.

Modified from Mojulo 1228c research. See repository license and notices.
