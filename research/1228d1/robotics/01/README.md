# The Body That Wasn’t Asked For

**1228d1 × Robotics 01 · Willowmere**

Can independent designers find bodies for a task and leave a successor enough to adapt when the task changes? The strongest result here is the difference between where the sensor needs to go and how it gets there.

## Method

Three isolated sessions of one model received the [same assignment](field.md), without the project history, each other's work or a named body to imitate. Each submitted its own deterministic controller, capability declaration, design notes and 3D part assemblies. The shared primitives constrain the solution space. A choice like travel at a fixed upper or lower level is explicit. Wheels, wings, cables and propellers do not feature in the scoring rules. The field guide and black-box tester lived in each participant's own directory. Isolation relied on instructions to read only the supplied material. File hashes check consistency without proving the time of creation or access isolation.

The [protocol](protocol.json), assignments for the first group, evaluator and meter were hashed before the first submissions. Each bench invocation cost one, including failed attempts. Everyone had **16 calls across all three jobs** and **12 build points per job**. The 35, 19 and 32 decision limits are separate. Gas here excludes model inference, scratch work and elapsed time. A transfer or a collection can include several unpriced real motions. A tick is a decision with no conversion to seconds.

After all three originals were frozen, they were scored in the original world and after one intervention per task. Three new isolated sessions received [the changes](handoff.md), the original guide, one predecessor’s design.js and the same budget. Each could test only in the changed world. The final check ran the successor on both conditions. A point requires independently measured completion. A deliberate hold and a timeout both earn zero but differ in the record. All scored executions are deterministic replays. These are six design sessions, not 36 independent participants.

| Job | First A / B / C | Changed world, same machines | Successors in changed world | Successors in original world |
| --- | --- | --- | --- | --- |
| Five garments | 20 / 15 / 20 | 35 / 35 / 35 | 35 / 35 / 35 | 20 / 15 / 20 |
| Six leaf strips | 7 / 7 / 7 | 9 / 9 / 9 | 9 / 9 / 9 | 7 / 7 / 7 |
| Grove inspection | 10 / 8 / 8 | timeout / hold / hold | 19 / 18 / 19 | 19 / 18 / 19 |
| Completed | 9/9 | 6/9 | 9/9 | 9/9 |

Calls used by the first authors were 7, 6 and 6. Successors used 5, 7 and 8. No extra bench calls moved between authors.

## What changed

- **Laundry.** A and C chose one movable contact and passive registration. B paid two more points for a hinged west panel, allowing simultaneous side folds. Its five-tick advantage disappeared when the destination accepted a packet only every seventh tick. The receiver set the pace. All three kept their mechanisms and used the existing readiness signal.
- **Leaves.** All three chose a three-strip implement with shared release and carry plus collection. Their drawings varied in wheels, tracks, pickup and tool design. They checked remaining bound material. In rain they repeated the loosening action on each half of the garden. All 60 units remained accounted for. A four-strip tool cannot cover six strips in one pass either. The prices and strip layout favor three.
- **Grove.** A and C proposed buoyant craft. B proposed a cable camera. All relied on access above the trees. The changed canopy blocks every column across rows 5–7. From row 4 the target is six cells away and even the longest permitted read is four. The upper route is impossible by construction. All successors retained local planning and chose low wheeled rovers. A changed the no-path fallback from waiting to holding. B and C shortened the inspection range. All three used 5 build points, compared with 10, 12 and 12 originally. They lost speed on the original course.

**Post-trial control.** [Lower only](level.mjs) changes the original operating level and leaves the original controller and sensor ranges intact. These counterfactuals pass in 19, 17 and 19 decisions. Moving the sensor below the canopy sufficed in this model. This control ignores whether the original body can make that change. It cannot establish a preference for wheels over a lower cable, aircraft or another carrier. A physical comparison would need swept volume, support, turning, sensing and energy constraints.

## What is inherited

[Science Studio](../../science/investigate.mjs) records and replays paired runs. The source digest binds the controller and drawing. [Folder-12](lineage/appliance.mjs) and [Groundskeeper 13](lineage/dispatch.mjs) supply unchanged pure functions for independent transfer and residual checks after scoring. Exact recall holds if a base-world record is queried for the changed condition. The handoff check assumes a clear source. The instrument does not certify an unobstructed physical path. The original authors received the field guide and bench, without named robot exemplars or the original procedure code.

- Folder-12 and Groundskeeper 13 share identical appliance source. The archived Folder-12 Compression.csv has four five-packet groups. Their rounded total added depths and peak mesh extensions are recorded in the assignment. Only 50 mm meets the two chosen thresholds. Agreement on that setting follows from the test. No new cloth solve or heterogeneous garments are claimed.
- Groundskeeper supplies the material accounting principle. The bench idealizes residue sensing, traction, pickup capacity and travel. Rain is a changed release rule.
- The D4 Grove studies supply the 40 m objective, limited observation and independent judge pattern. This uses a new two-level occupancy grid. It does not rerun D4 flight, camera perception or odometry. The camera code is available only on a clear sight line. The viewer can show the judge's map while the controller sees local cells.
- The drawing is inspectable, with an arbitrary scale for each assembly. It does not determine reach, force, lift or collisions. This is a 4.0 research adapter. No production driver, manufacturing release or physical safety claim follows.

## Reproduce

From this folder in the checkout with Node 24, run the following.

```sh
node check.mjs
node report.mjs
node report.mjs --json > /tmp/robotics.json
node build.mjs /tmp/The-Body-That-Wasnt-Asked-For.html
```

Open the HTML locally. Select **Grove → Changed world** then **Successor**. Inspect a design, drag to orbit and scrub the decision trace. **Recheck** puts the revision back into the initial world. The evidence download includes paired records, original query logs, design notes and the separate diagnostic. The design source and consistency checks live here. Run optional offline browser checks with Python Playwright using `python browser.py /tmp/The-Body-That-Wasnt-Asked-For.html /path/to/chromium /tmp/Robotics-01.jpg`.

Only run reviewed submissions. The Node VM provides repeatable evaluation, with no security guarantee for untrusted code. The retained bench writes its local meter. Use a separate copy of the guide, world, bench and try scripts for a new test.

Original robotics and appliance direction by Franz Ombico. Recovered code and lineage records from Groundskeeper-13-Lineage.zip, with Folder-12.zip as an independent source for the shared appliance module. See the credit sidecars, repository LICENSE and NOTICE. New designs, drawings and policies by independent ChatGPT sessions for this study.
