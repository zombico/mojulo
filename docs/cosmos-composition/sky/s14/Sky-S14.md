# Sky S14 · Quay exchange

The original packing house gives up its walls, west rack, worktop and gabled roof. A covered market occupies the same 8 × 6 m parcel. It keeps the 2 m crossing from quay to street. The 12 crates, four trays and 36 fruit travel as 16 loads. Each tray carries its nine fruit. The yellow A17 reference remains at UV (0.55, 0.37) on the same crate face.

## Try it

Open Sky-S14.html offline in a WebGL2 browser. Keys 1–4 compare the warehouse, ground cut, gallery cut and full hall. Select Stair foot. Hold W to climb until you stop. Turn right by dragging. Back up with S before turning to test the return. The upstairs shortcut starts on the upper landing. Drag the allocation slider to zero and use Find A17. The original crate will now be on the upper rack. Walk through starts at the original quay approach.

The physical export always uses complete geometry for the selected building. The view cuts are inspection aids. Transfer log describes the transformation from the original house to the selected hall allocation, including moves, parent surfaces and floor accounting.

## What can travel to another project?

| General test | Quay application | What may vary |
|---|---|---|
| A floor has an extent, a level and an upward side. Each opening is debited once. | The 48 m² gallery loses 1.20 × 3.45 m to stairs. | Shape, storeys and construction style |
| Check the union of exclusive claims within each parent. | No pier, rack or stair encroaches on the protected crossing. | Which uses are exclusive |
| A connector has two usable ends and a continuous sequence of supported positions. | Stair foot, 15 risers and a landing lead to the upper worktable. | Stair shape, ramp or lift, user dimensions |
| Check travel again after furnishing. | Search from the quay and upper landing to each loading position. | What the occupants need to reach |
| A supported object needs a compatible region and contact elevation. | A crate fits inside its shelf boundary. A tray and its fruit move as a group. | Shape, orientation, allowable overhang |
| Every surviving object has exactly one destination. | All 1,488 cargo patch keys survive. The new boards receive new keys. | Retention, replacement and remapping policy |

### The important distinction

A room can have enough unclaimed area for a stair and still lack room to step off it. The model tests available landing depth independently. The selected 3 m rise uses 15 steps at 0.20 m with 0.23 m going. A 1.20 m wide opening leaves a nominal 1 m clear flight. With the perimeter rail allowance the landing is 1.155 m deep. Asking for 3.4 m at the same limits requires 17 steps, leaving 0.925 m. The planner rejects this straight flight because the chosen minimum landing is one clear flight width. A different connector or parcel could work.

At the default six-six split, each level has a 4.0152 m² rack top. Six crates occupy 2.94 m². The upper bench adds 2.656 m² and four trays take 1 m². The deck and work surfaces have separate ledgers. A clear area is not automatically available for furniture.

## Mojulo sources

- lib/graph/sketch-vocab/house-livability.md inspired the occupant, route and furnished walkthrough checks. Kitchen, bathroom and bedroom requirements apply to homes.
- lib/graph/polygonizer/floorplan-principles.js separates shared checks from preferences and program-specific concerns. Aligned portals here support freight flow.
- lib/graph/construction/circulation.js supplies the metric DESIGN_RULES snapshot in rules.json. A 0.9 m passage and 0.8 m stair are profile values. The 2 m passage and 1 m flight are project choices.
- lib/graph/polygonizer/floorplan-structure.js informs the distinction between planar allocation, physical thickness and actual openings.

The study uses a local layout implementation and the extracted profile. It does not run the full residential assessment or certify building compliance.

## Replay

Run python compile.py then node verify.mjs with Node 24. Run python check.py with Python Playwright and CHROMIUM_PATH set to a Chromium browser. The viewer includes the Three.js modules and their local import mapping. The MIT license is included.

Import floorPlate, checkClaims, stairPlan, layout, walk and budget from physical.mjs. Rectangles use [west, north, width, depth] in metres. floorPlate([0,0,10,8], [{id:'stair',rect:[1,1,1,5]}]) returns 75 m² and non-overlapping panels. layout(6) is the default. Use its model field for sky.physical/1 and its assignments for the identity map. Each assignment gives the original load, translation, new supporting face and standing position. All transforms are translations.

The tests cover rectangular voids and claims, 13 inventory splits, geometry and surface identity, 10 cm plan connectivity at each storey, sampled ascent and descent and browser controls. Sampled minimum clearance was 2.431 m on the crossing and 2.785 m along the stair centreline at the default split. The checks do not model load capacity, lifting paths, hand reach, full-body dynamics, weather history or building regulations. The layout is a designed hall with automatic allocation within its supplied supports. This is one architectural transformation.
