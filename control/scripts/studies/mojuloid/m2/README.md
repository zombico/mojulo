# Mojuloid M2 | Pelvis and hips

Open Mojuloid-M2.html and try Assembly, Exploded and Carry replay. Drag to
orbit. The combined STEP contains the five new parts and four simplified
drive envelopes. The assembly and local joint replay show a concept under
review. No design release or demonstrated hardware performance is implied.

## Buy and make

The proposed bilateral package uses one [RobStride 04](https://torquemicro.com/collections/robstride-motor/products/robstride-04-motor)
per roll and pitch axis. Using the K1 candidate keeps the interface inventory
small. The [manual](https://www.robstride.com/assets/product_manual_robStride04-37549d59.pdf)
gives 1.42 kg nominal, 48 V, 40 N·m rated and 120 N·m peak. Check supplier
revision and conditional overload curve. The listing and manual disagree on
minimum operating voltage. The source URLs, angles and supplier STEP digest
are in rs04.json. No supplier CAD is redistributed. No procurement has occurred.

Dimensions in mm. X forward, Y left, Z up. Two parallel roll axes at Y ±102
pass through the pitch axes. Roll output seats lie at X −115. Each output
turns a yoke carrying an outward facing pitch actuator centered at Y ±70.
The 32 mm inset brings the outer thigh tab back near the original line of
the new roll axis. This is a two-axis study. Yaw, spine and distal connections
are outside scope. The rear plate alone does not support a torso.

The plate, yokes and tabs are proposed machined aluminium parts. CAD volumes
at 2700 kg/m³ give 0.907 kg combined. Add 5.68 kg for four drives and an
assumed 0.65 kg for fasteners, wiring and unallocated support hardware.
This replaces the original 6 kg pelvis, giving 7.237 kg in the package,
45.237 kg for the simulated robot and 55.237 kg with the pinned load.
The original limb masses remain in place. Rebuild the mass budget when
thigh links, bearings, battery and torso are specified.

## Assembly review

1. Check each rear ring against the slotted carrier or yoke. Confirm the
   actual connector and removal envelope before committing to the cable slots.
2. Test roll flange fastening before inserting the pitch motor. The pitch
   housing obstructs straight access to the roll screws. Check service access
   between the two inner rings for the second pitch motor. A short tool,
   removable carrier or split subassembly may be necessary.
3. Review the three loose pin reliefs on each output. Define locating features,
   torque transfer, preload and fail-safe retention with the supplier. Nominal
   4 mm screw projection alone cannot establish engagement or strength.
4. Resolve cutter radii at the yoke returns, edge distances, distortion and
   fatigue. The longer yokes improve clearance but increase the cantilever.
   Obtain permissible combined radial, axial and moment loads before deciding
   on an external support bearing. Review the complete loom through travel.
   No bolt seats, structural joints or manufacturing tolerances are approved.

## Evidence and boundaries

Static comparison uses each placed supplier STEP against each custom part.
All 20 sums of intersection volumes were below 0.001 mm³ at neutral. This
permits coincident surfaces and excludes screws, drive-to-drive contacts,
manufacturing variation, connectors outside CAD and moving clearances.

The coarse sweep tested both sides at 5° increments over ±20° roll and ±50°
pitch, 378 side poses. It screens the tab against the carrier, rear drive
and yoke, the pitch drive against the carrier and rear drive, and the yoke
against the carrier. It also checks the moving geometry stays on its own
side of the sagittal plane. It uses exported meshes and 120 × 56 mm
cylinders, skips mating pairs and omits bolts, controller, harness and
neighbouring bodywork. Minimum sampled non-mating separation was 6.35 mm.
The earlier −87 mm seat entered the rear motor proxy at 45° rearward pitch.
Changing to −115 mm resolved the sampled clash. The grid cannot certify
continuous motion or joint stops. The full simulated limits exceed this grid.

The dynamics study preserves the reference six-step controller, contact
settings and original 95/105 N·m roll/pitch caps. The extra yoke body separates
moving masses. The co-located pelvis and thigh proxy pair is excluded to
preserve the reference parent collision filter. Motor and plate inertia use
simplified cylinders and boxes at nominal mass centres. No drive electronics,
rotor inertia identification, current limit, thermal protection or real grip
is simulated. The viewer replays local hip angles only at 50 Hz.

At 2 ms, the larger of the two roll RMS torques on the unperturbed 10 kg
carry changed from 42.36 to 24.22 N·m. A 100 ms, 125 N lateral push at
3.24 s caused the 204 mm package with original 212 mm stance to fall.
The 180 mm stance recovered. The same push at 3.12 s still caused a fall.
These outcomes repeated at 1 ms. Foot spacing was selected after examining
the push cases. These are tuning trials, not an independent estimate of
reliability. Distance during a fall is not successful payload transport.

## Reproduce from this directory

Use the K1 environments in the parent README. The script replaces the
generated files in out. Omit the STEP argument for geometry generation only.
Use the exact supplier revision in ../rs04.json for static comparison.

```sh
/tmp/k1-cad/bin/python pelvis.py /path/to/ROBSTRIDE_04_Motor.stp
/tmp/k1-cad/bin/python assembly.py
/tmp/k1-cad/bin/pip install trimesh==5.2.5 python-fcl==0.7.0.11
/tmp/k1-cad/bin/python sweep.py
/tmp/k1-sim/bin/python walk.py
python check.py
cd view
npm install
node build.mjs
```
