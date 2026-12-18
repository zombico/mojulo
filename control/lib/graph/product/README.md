# Product graph and electrical studies

From control, run `node scripts/studies/product/d4.mjs > d4.json` and
`npx vitest run lib/graph/product`. The D4 Pro is a design study. No supplier
parts have been selected. Independently verify specifications, wiring,
protection, thermal behaviour and measured response before physical use.

## Identity

The partsIndex contract uses mm and stable occurrence IDs. A part is a make
or buy proposal with an evidence basis. An instance names its mechanical
parent. The root has none. Part dimensions come from the craft shelf in
metres. The adapter converts dimensions to mm and mass to g. The shelf frame
includes visual details whose mass allocation is unknown, so the casing
mass remains open. A partial mass sum cannot establish total mass or balance.
This graph has no placement or printable meshes yet.

## Electrical boundary

A source occurrence feeds a star of parallel branches. Each loop resistance
includes supply and return. The controller branch folds its regulator into
efficiency and input limits. Each ESC channel accounts for its motor demand
once at the ESC output. These are hypothetical loads, unrelated to thrust
curves or the shelf power field. Each stage supplies watts for every load.

At each iteration the solver takes the higher-voltage root of
V² − Vbus V + R Pinput = 0, sums the branch currents and updates the bus from
open-circuit voltage minus internal drop. Unresolved demand suppresses the
energy total. Review flags indicate a violated assumption. In that case energy
is conditional on maintained demand. It does not predict device shutdown.
This is a steady DC feasibility check. Time only weights energy. No transient
stability, battery depletion, switching, thermal feedback or flight model.

## Magnetic state

coilStep carries current between constant-voltage intervals in a closed series
RL circuit. The stored energy is L I² / 2. Source work minus stored energy
change is resistive heat. loopProbe adapts Field Observatory midpoint integration
to circular filaments in free space. It sums signed fields before computing
local energy density B² / (2 μ₀). Local density is in J/m³, not total joules.
Neither function infers a motor winding or inductance from external geometry.

## Candidate integration

Run `node scripts/studies/product/integration.mjs > integration.json` from control.
Catalog URLs and observed tolerances are in candidates.js. The battery and
module use XT60, but mating, polarity, distribution, protection and harness
clearance require review. The PM02 has no built-in branch distribution.
Controller output demand is checked at nominal regulator voltage. A missing
controller minimum input is unresolved. Assumed main-bus limits on its
branch are separate from the controller's regulated input.

The transient study uses one ideal shunt capacitor, a linear open-circuit
voltage curve, charge counting and a single pack thermal mass with linear
cooling. Only internal resistance heats this mass. Currents are held constant
at the interval mean voltage with finer steps after each demand change.
Flags compare mean branch inputs to assumed limits. This does not simulate
PWM, startup, ESR, temperature feedback, protection or shutdown. A review
case continues the hypothetical demand. Do not use it as an operating limit.

The layout search checks axis-aligned boxes with a sampled, piecewise-linear
approximation to the craft shelf shell. The allowance expands the boxes
along each axis for the shell check and sets a pairwise separation threshold.
It is not a wall thickness or a certified fit. Stacked proposals use a fixed
board orientation. Only the three candidate volumes are included.

### Enclosure and exploded view

From control with manifold-3d installed, give the exporter a fresh directory.

```sh
node scripts/studies/product/enclosure.mjs /tmp/d4-study
cd scripts/studies/product/view
npm install
node build.mjs /tmp/d4-study D4-Enclosure.html
```

Open the offline HTML in a WebGPU browser. Append `?gl` to request WebGL 2.
Service plays the lid, loaded carrier and battery removal sequence.
Tooling displays each shell between its core and cavity.

`solveEnclosure` searches section heights against padded module boxes.
The shell follows the craft shelf station profile with a neutral seam and
a brushed crown. Post positions and carrier dimensions assume the D4 stack.
Check the returned collisions and service report before using a result.
Use a short-lived WASM process for export and release returned solids.
D4 Pro enclosure fit study | mm, Z up, seam at Z=0

Open D4-Enclosure.html offline. Select Service and press Play to see the
removal order. The airframe and board details are illustrations. Only the
three casing parts are fabrication candidates. Electrical values are
precomputed scenario estimates, independent of the geometry.

upper.stl, lower.stl and bridge.stl share assembly coordinates. The two
3MF layouts contain these same three parts on 220 x 220 mm beds. Shells
are seam down, bridge feet down. Check overhangs, supports, bridging,
bed clips and brim space in your slicer. Only 5 mm nominal end margins.
No slicing, printer profile, toolpaths or physical fit tests included.

The 2.2 mm inset is along section axes and varies in normal thickness.
0.7 mm clearance applies to component boxes against the empty interior.
The pads and runners intentionally touch components. The 3.3 mm bores
are alignment studies. Fastening, board and battery restraint, real plug
positions, wire bend radii, cooling and airframe mounts remain unresolved.
The 90 mm vertical battery sweep assumes the lid, bridge and electronics
have been removed and cables disconnected. Check actual components.

study-*.stl are exploratory tooling halves, lower master rotated 180 degrees
around X. Six axial separation samples only. No draft analysis, shrinkage,
tool tolerances, gates, ejection, heat, pressure or flow validation.
See report.json for results and assembly.json for viewer inputs.
Simulation only. Independently test before use. No flight or production approval.

## Operating studies

The design-product catalyst first scopes a brief with Fabricator. A separate
read-only operate request executes one reference scenario. The equivalent
source commands run from control.

```sh
node scripts/studies/product/oem.mjs --brief cordless-drill assembly power
node scripts/studies/product/oem.mjs --operate cordless-drill '{"wood":"oak","gear":2}'
node scripts/studies/product/oem.mjs --operate rice-cooker '{"keepWarm":false}'
node scripts/studies/product/oem.mjs --operate drone
```

In MCP pass `{"operate":{"product":"cordless-drill","settings":{"gear":2}}}`
to fabricate_solid. Unknown settings fail. Drill and cooker inputs are
documented in the fabricate vocabulary. The D4 returns fixed electrical
stages only. The R3 couples fit to a thermal cycle and reports vent drop.
The D18 connects a rotary load to a power graph. Each has its own outputs.

Reuse partsIndex for occurrence IDs and studyProduct for powered assemblies.
Use rotaryDrive for a geared shaft and thermalStep for a single thermal mass
under constant losses to ambient. The drill and D4 battery share that step.
The R3 retains its coupled two-temperature solver and the D4 retains its
enclosure and tooling geometry. No automatic fabrication or validation follows.
See scripts/studies/product/D18.md and R3.md for model scope and viewer builds.
