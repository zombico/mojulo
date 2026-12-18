# Independent-feed mould primitive

Simulation and design recommendations only. Independently review the tooling and physically test materials, process and prototypes before use. The output has no operating pressure, temperature or production rating.

From a checkout run `node scripts/mcp-stdio.mjs script mould plan.json result` in control. The packaged command is `mojulo script mould plan.json result`. Install the optional manifold-3d dependency. Paths on the command line resolve from the invoking directory, and STL sources resolve from the plan file. Use a fresh output directory. A successful build can still return status `review`.

## Example plan

Use a centred, closed rectangular pad STL measuring 14 × 8 × 4 mm as pad.stl.

```json
{
  "version": 1, "units": "mm",
  "parts": [{"id":"pad", "source":"pad.stl"}],
  "instances": [{"id":"a","part":"pad"}, {"id":"b","part":"pad"}],
  "layouts": {
    "mould": {
      "stock":[70,50,12],
      "keys":[[26,18,2,-1,3],[-26,-18,2,-1,3]],
      "radialGap":0.2, "endGap":0.25,
      "liftSamples":[0,0.1,0.5,1,2,4],
      "placements":[{"id":"a","at":[-15,0,0],"yaw":90},{"id":"b","at":[15,0,0],"yaw":-90}],
      "ports":[{"part":"pad","feed":[4,0,1,1],"vents":[[-3,0,0.5,1]]}]
    }
  }
}
```

## Boundaries

- Each part is a single outward closed connected surface. Optional sha256 pins file bytes, not human approval. Instances name occurrences of a definition. The bill of materials is derived once from instances. A layout needs one placement for each instance ID, regardless of ordering.
- Only layouts.mould is interpreted here. Each placement rotates about local Z by yaw degrees and then translates by [x,y,z] in mm. Source vertices and other layouts stay unchanged. This primitive accepts explicit positions. It does not pack them.
- Stock is [width,depth,thickness per half] around the origin. Each master must straddle Z zero. Keys are [x,y,radius,startZ,endZ] in tool space. Gaps are radial and axial. Supply an increasing sample sequence starting at zero. Each plate opens along its own Z direction.
- One independent top feed per cavity. Feed and vent arrays contain [x,y,radius,startZ] in part space and follow the placement. Set a placement's ports to a full {feed,vents} override. Ports must begin in the upper half and intersect the intended cavity. Confirm actual fluid paths, seal lands and tool wall thickness separately.
- The output contains lower.stl, upper.stl, master.stl (trimmed layout), casting.stl (flush stems), report.json and READ-FIRST.txt. The report records source hashes, placement, port ownership, quantities, interference samples and warnings. Negative findings remain visible in the report. No shared runner, automatic parting, shrink compensation, continuous sweep proof or process simulation is implied.
- For in-memory use, call compileMould(wasm.Manifold, design, bodies) with a Map of part IDs to local Manifold solids. It returns tool, entries and report. Source paths and hashes are CLI concerns. Use a disposable worker or batch process for the WASM kernel. The CLI exits after each build.
