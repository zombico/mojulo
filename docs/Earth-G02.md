# Earth G02 · A flood through Sky S02C

Open River-Study.html offline. Replay the 120-second experiment or switch histories. The two clay stills are fixed WebGPU views of the primary endpoint. The maps are analytical plots with fixed colour limits. River-WebGPU.html and River-Clay.html let you walk the final states at unit gain. Select a trial, then press 1 or 3 for the registered views. The water plane is restored to Sky's reference datum for comparison. The physical solver still has residual motion at 120 s.

## Results

All litres are solid-volume equivalents in an accelerated model. Compare signs and relative effects. No limestone calibration is available.

|Condition|Removed L|Settled L|Suspended L|Exported L|Peak loss mm|New reversed edges|
|---|---:|---:|---:|---:|---:|---:|
|Raised still water|0|0|0|0|0|0|
|Same flood with wear disabled|0|0|0|0|0|0|
|Flood|186.75|16.45|6.16|164.14|37.58|4|
|Reverse|254.54|15.47|6.30|232.77|75.64|1|
|Granite resistance|29.67|1.73|0.67|27.26|12.45|1|
|Settling disabled|198.27|0|20.99|177.28|37.58|4|

Rupa alone transports water and stores moisture. Both zero results follow from the rules. The new work and sediment terms allow material removal and deposition. No extra shape, mask, lighting change, shader gain or artistic placement targeted the sites.

In the primary run 229 of 7,220 west-bank samples receded, 80 above the original waterline. Four previously non-overhanging vertical edges acquired an upper projection at z = −1.2, 65, 65.2 and 65.4 m. The last three are neighbouring slices of one feature. The largest projection was 5.95 mm at y = 0.805 m. This is incipient undercutting in a mesh. No fracture growth, detachment of a slab, cave or arch formation was simulated. The bed rose by at most 0.737 mm. At 82 seconds 6.85 L had settled. By 120 seconds 16.45 L had settled, even as new removal slowed. No visible gravel bar formed.

The loss centroid weighted by removed volume moved from 7.57 to 60.28 m when flow reversed. The corresponding pair was 1.72 and 58.74 m on a grid shifted laterally by 0.5 m. This supports a directional effect. About two thirds of primary loss sits within five metres of either end. Moving the boundaries 8 m outward on both sides while retaining the nominal gradient and the same measured bank yielded 144.09 L and the same four new slope reversals. The extended run includes a longer settling reach. Halving dt changed loss to 186.65 L. A half-cell lateral shift changed it to 343.28 L and relocated the largest reversal. The exact sites and quantities are resolution dependent. Test fractional bank coverage and mesh convergence before adding collapse.

## Responsibility and replay

Sky supplies the seed, existing landform and fabric, camera and traversal contract. Earth derives a 1 m plan grid from the zero-stage bank intersections and opposite wall samples. Positive z points upstream. Sky has no surveyed riverbed. A flat initial floor at −2 m follows the edge mesh termination. The simplified channel omits in-channel objects and lateral flooding. Each bank section reads its nearest station's first wet cell. Bank retreat updates triangles and collisions at replay, while the coarse channel footprint stays fixed. The deposit raises the solver bed immediately. Each bed cell is represented by a level quad in rendering and collision. No volumetric packing or remobilization is assumed.

The existing Rupa advanceLiquid kernel runs at 0.04 s. Boundary elevations rise linearly from zero to 2.6 and 0.6 m over 15 s, hold to 60 s and return to zero by 80 s. Reverse exchanges ends. Still water imposes 1.6 m peak everywhere. Water storage reuses mountRetention as a diagnostic coupon per sample with G01 capacity, uptake and drying. The reservoir supplies this film independently of the river volume balance. The G01 cyclic damage term is off to isolate hydraulic work.

New assumptions in river.mjs are shared across sites. Accumulate 0.005 × water density × speed³ × saturation × dt at submerged exposed samples. Divide work above G01's fabric-dependent resistance by material toughness to obtain horizontal retreat in metres. Rupa sandstone is the limestone proxy. Integrate retreat with the incident triangles' projected yz areas divided among vertices. A new reversal requires upper x ≤ lower x before and upper x > lower x after. The comparison excludes pre-existing undercuts.

Transport released volume with Rupa face fluxes at donor concentration. Boundary withdrawals export suspended load. Each cell settles a fraction 1 − exp(−dt × 0.05 / (depth × (1 + speed²))) in SI numerical units, using a 1 m/s reference speed. This empirical closure slows settling in fast water. Even a thin deposit shields samples at the original bed elevation, so disabling settling can change erosion. The sediment balance includes all outlets. The primary residual stayed below 1e−11 m³ at recorded checkpoints.

All six clay and three WebGPU route checks passed with no blocked or missing coordinates. Each checks 1,401 centreline samples, two 140 m traversals, nine lateral probes, original landmarks, camera anchors and deposited cell heights in the triangle index. The walking shelf did not move. Minimum lateral margin was 0.53478 m. These are final-state camera tests. They do not establish safety or traversal during inundation.

## Reproduction

The ZIP is ready to run. Alternatively apply Earth-G02.patch to Mojulo 1f1eeb6, then run python control/scripts/earth-g02/prepare.py with the frozen outer Sky ZIP and a new output directory. Work in that directory. Node 24, Python 3, Playwright, Pillow and Chromium were used. Set CHROMIUM_PATH if necessary. Use a trusted isolated environment for the browser checks, which disable sandboxing.

```sh
node river.mjs
node river.mjs buffer
node river.mjs shift
node river.mjs shiftReverse
sha256sum -c EXPECTED
node build.mjs
python test.py --gpu
python test.py
python live.py
python review.py
python check.py
```

records/face.json lists original xyz, G01 sample index i, vertical slot j, projected area and grid cell. The main trial files give aligned arrays of loss, resistance B, work W, first crossing step (zero means none), wet seconds and retained depth. Subtract loss from x. Grid index k = (z + 4) × 42 + x + 11. Deposit and load are in m³ per cell. records/summary.json contains trial balances, traces and domain. records/snap.json contains the primary two-second snapshots. Buffer and shift files contain separate sensitivity results. The supplied HTML viewers use the G01 standalone WebGPU translation and Sky clay reference. North Reach remains separate.
