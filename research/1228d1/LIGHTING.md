# Lighting · What a successor can reproduce

Run `bash research/1228d1/extended.sh` from the repository root for the compact checks. Use a temporary copy of each study for render work. Local scripts write outputs beside their sources. Native tests ran on Linux x86-64 with GCC, OpenMP and Python 3. The Embree studies use libembree4.so.4.

## Workbench and moving light

- **06 · Light before form.** [The renderer](workbench/render.cpp) works on the original brass camera and loft mesh inputs from 07. Copy both the .bin and .keys files from brief to the workbench directory. The .keys files assign the materials. Run the commands below inside workbench for a small five-layer lighting test. The recorded exposure comparisons are in [matched.csv](workbench/matched.csv).
- **07 · Geometry that light demands.** [Apply the three edits](workbench/apply.py) with `python3 apply.py A B C`. Each choice edits both subjects under an explicit triangle budget. Compare the resulting audits with the originals. The [ranking](workbench/ranks.json) is historical.
- **08 · The light that remembers.** [Replay the schedules](daylight/audit.py) with `python3 -B audit.py` inside daylight. Three policies choose among geometric refinements across eleven lighting states in each of two views. The stored response and cost measurements let the check score schedules without the full render archive.
- **09 · Riverlight.** [Rebuild the two Earth fields and wind cache](river/inputs.sh) with `bash inputs.sh` inside river, in a checkout with the 1228b sources. This requires Node 24, NumPy and SciPy. The script checks the three original input hashes. With libwebp.so.7 and FFmpeg installed, run `bash go.sh` then `bash extra.sh` for a full render. Run `python3 audit.py` for the six recorded views. The audit checks activation, change costs and rolling budgets.
- **10–13 · Forest.** [Three search policies](forest/check.cpp) use one captured set of six possible changes at bed 0, stage 0, frame 12. The capture comes from the Virtual GPU 13 harness with its inherited 10–12 trees, schedules and camera paths. The test checks the ordered inspections against that capture, including indices, uniqueness and budget. The [capture source](forest/snapshot.cpp.in) belongs beside select13.h in Virtual-GPU-13.zip. The [aggregate report](forest/report.txt) covers the earlier full study. Only the captured case is replayed here.

```sh
cp brief/*.keys brief/*.bin .
bash cc.sh render
bash cc.sh resolve
./render camera 160 2 1 1 0 smoke.tmp
./resolve smoke.tmp smoke.raw 0 1.11
node preview.mjs smoke
```

## Light that follows an event

| Study | What to preserve |
| --- | --- |
| [Aphelion](relay/README.md) | Keep the source, visible indicator and nearby receiver distinguishable. A signal can change without illuminating anything. |
| [The Door Between Two Lights](door/Results.md) | A lamp outside the frame can still illuminate a sleeve. Repair projected door and body changes. Preserve the last written pose while dormant. |
| [Foundry](phenomena/README.md) | Follow the inherited motion to the material it actually reaches. |
| [Aqueduct](aqueduct/README.md) | Apply the support change before drawing the collapse. Keep the contact and carriage receipts. |
| [Glassworks and The Breathing Vault](glassworks/README.md) | Give the same scatter and smoke state to multiple visual treatments. Measure the receiver with visible effects hidden and attenuation switched independently. |

[Reproduction instructions and saved evidence](landing/README.md) cover all five studies. The shared space-blast sprite rotation now follows elapsed simulation time, including pause and rewind.

## City and interiors

- **Urban 03.** Run `python3 -B check.py` inside [urban](urban/check.py). The four canal states have the same height grid. Switches and boats change the geometry supplied separately to the lighting encoders. This fixture reproduces all 25 packed maps and the five routing choices. It includes the shader variants and [original measurements](urban/report.json). The full teacher images and live WebGPU host are outside the fixture.
- **[West & Pine 01E](west-pine/README.md).** The scene-specific builder restores the mesh and textures from geometry.zip. Seven cameras compare construction, fixtures and distance under controlled light.
- **[Town Harvest](../town-harvest/README.md).** The shared [construction allocator](../../world/render/construction-budget.mjs) uses the existing surface budget, then checks the triangle limit. The portable kit includes five objects at three tiers. The full rebuild generates the comparison viewer.
- **[Roundness](roundness/README.md).** At a fixed 28 sides and 2,336 triangles, smoothing the turned strips reduced the near-view mean squared RGB error from 4.476 to 1.453. Keep the slot and other intended edges sharp. [The law of curvature](curvature.md) explains when to refine the actual silhouette.
- **[Threshold](threshold/README.md).** Switch among the dungeon, base, warehouse, laboratory and orbital station. Watch how the same route reads under different lights. Progress survives a setting change. The comparison changes materials and geometry too.

Recorded image agreement describes these views. It does not establish human preference or a frame rate on a physical GPU.
