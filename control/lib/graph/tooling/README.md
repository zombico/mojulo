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

## Powder compaction layout

The same parts list can drive a press-and-sinter study. Add `layouts.powder` and run `mojulo script mould plan.json result --layout powder`. A plan with only a powder layout needs no flag. A plan with both builds the mould layout by default. The warning at the top of this page applies in full. The output has no press, load or density rating.

```json
"powder": {
  "die":[70,50,30], "clearance":0.02,
  "powder":{"apparent":3.0, "green":6.9, "pressure":600},
  "sizeChange":{"springback":0.002, "sinter":-0.003},
  "liftSamples":[0,0.1,0.5,2,8],
  "placements":[{"id":"a","at":[-15,0,0]},{"id":"b","at":[15,0,0],"yaw":90}]
}
```

The numbers above are placeholders. Take yours from the powder supplier and the press.

- Each instance is pressed along its own Z in a through bore. Reorient the STL to change the pressing direction. Placements give [x,y,0] and a yaw. The fill sets the height, so Z must be zero.
- die is [width,depth,height] with its top face at Z zero. clearance is the radial gap in mm between a punch and the die wall or a core rod, with a floor of 0.0001 mm. Neighbouring punches stand two clearances apart. Punches and core rods pass the die faces by stickout, 10 mm unless given.
- powder.apparent and powder.green are densities in g/cm³. Their ratio is the compaction ratio. The optional powder.pressure in MPa multiplies the pressed area into a press load. Nothing is looked up.
- sizeChange holds linear fractions. The die is cut for the part divided by (1 + springback) and by (1 + sinter), equally on every axis. Shrinkage is negative.
- The bore is the plan outline of the part. Each through hole becomes a core rod. Each side gets one punch per level. Levels closer than guide.faceStep, a share of the compact height that starts at 0.15, stay on one profiled face. A punch takes every column that rises past the next level, so a chamfer or a root fillet lands on the taller column's punch.
- Each lower punch fills to the compaction ratio times its tallest column. The compact is pressed about the middle of the deepest powder column, as symmetric double action would. Each cavity is set on its own. The eject stroke lifts the compact clear of the die face.
- The die holds any number of cavities. The load centre assumes uniform pressure over the pressed area.

The output contains die.stl, compact.stl, one STL per punch and core rod, report.json and READ-FIRST.txt. The tools are drawn at the press position around the compact, which is the green compact at die size. The report lists each punch with its owner, levels, fill and sampled lifts, each cavity with its fill, entry, eject stroke, powder charge and press load, and the findings. Any finding sets status `review`.

Findings are prompts for review, measured against guide values you can override in `guide`:

- Columns of different height over one lower punch. Density will vary unless the step faces down or powder is transferred.
- Face relief deeper than the face step on one punch, such as a deep chamfer, a dome or a fillet skirt.
- Less than guide.web, 0.5 mm, of compact between the punch faces. This is a feather edge or a thin web.
- Sections narrower than guide.wall, 1.5 mm, in a punch.
- Slenderness over guide.slenderness, 3. This is height times wall perimeter over four times the pressed area, which equals height over diameter for a plain cylinder.
- Side holes, grooves and other features closed to both punches. Their volume is reported for a secondary operation and compact.stl is left solid there.
- A punch trapped by the part at a sampled lift, as an undercut does.

No density distribution, powder flow, tool stress or deflection, die wall or shrink ring sizing, ejection force, lubrication, sintering distortion or tolerance is modelled. Metal injection moulding and isostatic pressing are not covered.

For in-memory use, call compilePowderDie(wasm.Manifold, design, bodies). It returns tool, entries and report, where tool holds die, compact, punches, cores and audit. pressProbe(wasm.Manifold, solid) returns the shape findings for a bare part.
