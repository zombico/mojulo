# Mojuloid M2 | Loaded lower assembly

Open M2-Legs.html locally. Drag to orbit, scroll to zoom, and select Carry or
Push to play or scrub a simulated walk. Sole separates the right tread,
load discs and sensor envelopes. The replay shows the lower assembly only.
The upper body and pinned load participate in the simulation.

## Decisions

Keep the M2 carrier and two hip yokes. Replace both trial tabs with slotted
thigh plates. K1's rear and output patterns now connect each thigh to the
knee and each knee to the shin. The knee centre is 383.19 mm below the
hip in the neutral CAD pose. The ankle is another 408.20 mm down. A transverse
pitch stage carries a longitudinal roll motor centred 105 mm forward of
the ankle. Its output drives the foot plate. Raising ankle height from 65
to 108 mm accommodates the drive and tread package. The robot is taller
than the reference in this pose.

Use six additional [RobStride 04 candidates](https://torquemicro.com/collections/robstride-motor/products/robstride-04-motor)
alongside the four M2 hip units. The [03](https://torquemicro.com/products/robstride-03-motor)
offers 60 N·m peak. Ankle pitch reached 79.7 N·m in the later push run at
2 ms. The 04 shares K1's interface, with 40 N·m rated and 120 N·m peak.
Roll has lower demand and is a candidate for future downsizing. Neither
peak torque nor RMS alone verifies operation. The simulation retains original
controller caps, not measured motor performance, losses or thermal dynamics.
Check load curves, power, inertia, backlash and braking before selection.

The BOM covers the legs only. In the parent BOM remove the two tab rows,
retain the four hip drives and reuse their output screws. Measured CAD volumes
use assumed densities of 2700 kg/m³ for aluminium and 1100 kg/m³ for tread.
Each side includes 320 g for hardware, cables, sensing and supports, subject
to revision. The dynamic model uses approximate box and cylinder inertia
at assigned centres. Estimated robot mass is 42.25 kg, plus a 10 kg load.
This reduction from the M2 reference comes from replacing proxy masses.
The single-sided load path has no structural qualification.

## Foot contact

Four [FUTEK FSH03928](https://www.futek.com/store/oem-sensors-and-instruments/load-button/miniature-load-button-llb250/fsh03928)
envelopes per foot use a 12.7 mm diameter and 3.91 mm height. The candidate
range is 250 lbf, about 1112 N. Each pocket opens to a proposed lateral cable
channel. The 6 mm tread seats eight discs across the pair. Reserve six
fastener positions per foot. The clearance holes do not resolve the screw
retention, elastomer tear-out or independent sensor preload.

The rigid simulation contact box spans the carrier and tread thickness.
Each normal contact force is counted in one quadrant of its local sole.
Zone order per foot is heel −Y, heel +Y, forefoot −Y, forefoot +Y.
These are floor loads. They cannot establish force on a particular button.
The peak zone load across the six trials was about 812 N, above the
[445 N standard A201 range](https://www.tekscan.com/products-solutions/force-sensors/flexiforce-a201-sensor).
The larger range merits testing. Resolve load bypass through the tread,
off-axis protection, cable exit, ADC, calibration, drift and mechanical stops.
No physical sensor output or sensor-feedback controller is claimed.

## Results

At both 1 and 2 ms the nominal trial completed six alternating contacts and
moved the payload approximately 0.736 m. A 125 N lateral pulse for 100 ms at
3.24 s left the model upright with an extra right-foot reload. Payload travel
was 0.637–0.640 m. Moving onset to 3.12 s caused a fall at 5.10–5.12 s.
Do not count displacement during a fall as successful carry. These cases are
tuning references. Replay files are sampled every 20 ms from the 2 ms runs.
Each duty array in results.json lists peak N·m, RMS N·m and seconds above
40 N·m. Zone maxima use the full integration rate.

The 39-solid STEP contains 13 designed parts, ten local motor envelopes,
eight button envelopes and eight discs. Fasteners and wiring are omitted.
Static checks use a separate, hash-pinned vendor STEP, which stays outside
the repo. The 22 selected motor-to-part checks recorded less than 0.001 mm³
of overlap each at neutral. Contacting faces can have zero overlap.

The motion check sampled 220 poses across Carry and Push at 100 ms spacing
plus each last frame. It checked link and tread meshes and approximate motor
cylinders. Same-side mounting pairs are excluded explicitly in motion.py.
It excludes the carrier and hip yokes, cables, screw heads, buttons and upper
body. It does not test continuous motion, falls, tolerance stacks or strength.
MuJoCo uses simplified contact proxies and filters adjacent pivot contacts.

## Before hardware

Review the ankle bridge and thin side plates for bending, torsion, cyclic
fatigue and impact. Obtain bearing radial, axial and moment ratings. Check
outboard support and fastener access, cutting radii, pin fits, strain relief,
service paths and cable flex. Verify actual floor reactions on an instrumented
fixture. The CAD and studies are for engineering review only.

## Reproduction

Run from control/scripts/studies/mojuloid/m2 with the environments documented
in the K1 and M2 READMEs. The parent pelvis script produces the required
carrier, yoke and mass files. Supply the STEP revision in ../rs04.json.
The CAD environment needs CadQuery 2.7.0, trimesh 5.2.5 and python-fcl 0.7.0.11.
Node dependencies are isolated to the offline viewer.

```sh
/tmp/k1-cad/bin/python pelvis.py
/tmp/k1-cad/bin/python legs/lower.py
/tmp/k1-cad/bin/python legs/fit.py /path/to/ROBSTRIDE_04_Motor.stp
/tmp/k1-sim/bin/python legs/sim.py
/tmp/k1-cad/bin/python legs/motion.py
python legs/validate.py
cd legs/view
npm install
node build.mjs
```

Outputs go to m2/out/legs. Omitting the STEP argument builds the combined
assembly without verification. A fresh validation needs the vendor check.
