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
