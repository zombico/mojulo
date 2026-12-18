# Mojuloid K1 | Knee interface review

Keep the original walking study as a load reference. Change the knee package
to accommodate a purchased actuator. K1 is a pair of interface coupons for
one knee. The tabs deliberately end before the links. These files are for
fit review only. No hardware, structural joint, payload or gait is qualified.

## Start with load, then source

The MuJoCo model has a free base, 44 kg assigned to body segments, a 10 kg
pinned crate, 14 limited axes and six planned steps. The 2 ms sampling run
uses actual simulated actuator output after clipping. Nominal peak knee torque
is 52.56 N·m. With a 125 N lateral pulse for 100 ms at 3.24 s, the right knee
reaches 65.50 N·m and spends 1.282 s in total above 40 N·m. The same pulse at
3.12 s produces a fall at 6.274 s. Keep that row as failure evidence. Its
100 N·m peak is the controller cap. It does not bound unconstrained demand.

The [RobStride 04 manual](https://www.robstride.com/assets/product_manual_robStride04-37549d59.pdf)
lists 48 V, 40 N·m rated, 120 N·m peak, 167 rpm at rated load and 1420 ±20 g.
The overload curve uses specific speed and thermal conditions. Verify duty,
cooling, shock, braking, backlash and combined bearing loads with the supplier.
The [supplier listing](https://torquemicro.com/collections/robstride-motor/products/robstride-04-motor)
and manual disagree on minimum voltage. Resolve the exact revision before
electrical design. See rs04.json for source links, the STEP digest and the
coordinate convention encoded as angles about +Z from +X. See bom.csv for
the orderable candidates and open items. No price or stock guarantee.

A 120 mm housing needs 17 mm more radius than the original 43 mm shin
capsule. The 124 mm plate needs 19 mm more. These are concentric envelope
comparisons. The simulation capsule is a proxy. The actuator and two plates
alone total about 1.59 kg at 2.7 g/cm³ assumed plate density. Reallocate the
original segment masses and inertias around the joint before rerunning the
gait. Do not simply add the modules to the 44 kg model.

## Check two mating surfaces

1. Inspect the housing ring on the rear face. Clock the 22 mm opening to the
   cable outlet. Compare the closed control with the slotted ring against
   the same supplier revision. Confirm clearance for connector insertion,
   strain relief, driver access and removal before surrounding it with links.
2. Check the output coupon against nine M5 holes and three protruding pins.
   The raised central land keeps the tab off the fixed housing. The pin holes
   are deliberately loose. A precision locating and torque-transfer scheme
   remains open. The motor face is offset from the proposed link planes.
3. The ten M4 and nine M5 candidates have nominal penetrations of 4 mm
   without washers. Reserve to drawing depth is 2 and 2.5 mm respectively.
   A positive reserve does not establish adequate engagement. Assumed 7 and
   8.5 mm head diameters leave just 0.817 mm between the closest output heads.
   Check counterbores, seating, preload, material, tolerances and tool access.
4. Require load-path, fatigue and bearing review before extending either tab.
   Compare single-sided support with a supported clevis. Check the moving
   sweep, cable bend, collision and fall loads before a physical test plan.

The result covers a nominal static comparison only. With
the referenced STEP, 19 bolt centres and three pin centres match within
0.01 mm. Summed per-body overlap volumes were 219.4958 mm³ for the closed
control and below 0.001 mm³ each for the relieved ring and output coupon.
Coincident surfaces have zero volume. No positive running clearance follows.
The viewer uses simplified motor and screw shapes, the exported coupon meshes
and the recorded results. It does not execute the solid checks.

## Reproduce

From this directory use Python 3.12. Install the optional simulation and CAD
dependencies in separate environments. Node is sufficient for the recorded
duty screen. The CAD step takes a local supplier file obtained via the STEP
link in rs04.json. The supplied CAD stays outside the repository.

```sh
node screen.mjs
python -m venv /tmp/k1-sim
/tmp/k1-sim/bin/pip install -r requirements-sim.txt
/tmp/k1-sim/bin/python duty.py
python -m venv /tmp/k1-cad
/tmp/k1-cad/bin/pip install cadquery==2.7.0
/tmp/k1-cad/bin/python adapters.py /path/to/ROBSTRIDE_04_Motor.stp
cd view
npm install
node build.mjs
```

Omit the STEP argument for geometry export alone. Open out/Mojuloid-K1.html.
The CSV covers three original trajectories. The screen operates on both knees.
The hip roll axes exceed 40 N·m RMS even in the no-push run. Investigate pelvis
width and load transfer before selecting a hip module.
