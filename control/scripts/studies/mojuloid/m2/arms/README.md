# M2 arms · two-handed carry

Engineering simulation only. These results do not establish a safe working load.

## Hardware and interfaces

Use four [RobStride 04](https://torquemicro.com/collections/robstride-motor/products/robstride-04-motor) modules with the existing [M2 interface record](../../rs04.json). Use its supplier STEP URL and required SHA-256. Each 48 V candidate contributes 1.42 kg. The same housing and output patterns serve hips, legs and arms. There is one shoulder pitch and one elbow pitch per side. This preserves the original planar carry task. There is no powered wrist, shoulder roll, grasp or pickup simulation.

Each side adds a 248 g shoulder bracket, 260 g upper link and 206 g forearm at 2700 kg/m³. Allocate 120 g for harness and hardware and 200 g for the captive interface per side. Replace the two 3 kg arm placeholders. Shoulder motor housings are fixed to the torso and elbow motor housings travel on the upper arms. The 39.01 kg estimate retains the earlier head and torso assumptions.

M2-Arms.step places the arms in the hanging position in pelvis coordinates. M2-Carry.step includes the torso, a load fixture and handle pins at nominal carry angles. Both use motor envelopes. The fixture is a load boundary whose total mass including pins is the requested payload. The 16 mm pin envelopes and 16.4 mm eyes illustrate engagement. Pin capture, bearing fits, contact stresses, welds, shoulder flange joint to the deck edge, cable routing and fatigue remain open. The bracket only touches the deck in CAD. Check its load path before any build. Static supplier checks cover the eight motor-to-link seats. Nominal interference checks use proxies. Neither verifies a full swept volume or tool access.

## Comparison

The raised-pack reference and OEM designs share the same six-step plan, gait controller, arm collision capsules and ideal site constraints. Retain the reference 40/32 Nm shoulder/elbow control limits. Use 120 Nm peak control limits on new axes and screen all selected motors separately for 40 Nm RMS, 120 Nm peak and 167 rpm. RMS is a duty proxy. Validate with measured torque-speed and thermal maps. The screen also requires six alternating footfalls, no fall, no unintended contact, no clipping, over 0.65 m travel, under 1 mm handle error, final base speed below 0.03 m/s and no nominal bus flags.

Run 6, 10, 14, 16–20, 22 and 24 kg at 2 ms, repeating 10 and 16–20 kg at 1 ms. Highest passing sampled payloads are 18 kg reference and 19 kg OEM. At 19 kg the reference clips shoulder commands and exceeds the hip screen. At 20 kg the new left hip reaches 40.14 Nm RMS at 2 ms and 40.15 at 1 ms. Both robots stay upright after a 100 N lateral pulse for 100 ms at 3.24 s carrying 10 kg. The OEM robot records an extra left contact and both miss the strict settling threshold at 2 ms.

## Power

Reuse the [torso model](../torso/README.md) with one additional arm branch on the existing distribution allocation. The original flat 30 W plus positive work / 0.75 is retained for historical comparison. For matched estimates apply the leg drive model to all four arm axes in both traces. Each draws 3 W plus positive shaft power / 0.82 plus 0.025 times torque squared in SI units. The normalized reference changes only the electrical estimator. The leg torque traces still respond to each arm design. Double the torque-loss coefficient on all modeled drives for sensitivity. Negative work remains a separate braking obligation.

At 10 kg average source power is 193.4 W using the old allowance, 210.1 W with matched losses on the reference and 210.2 W on OEM arms. At 19 kg OEM demand is 339 W nominal and 584 W in the higher-loss case. Peak source current then approaches 20 A. A separate 36 V start violates the bus floor. Establish an operating reserve, validate branch protection and regenerative absorption, and test bus scheduling for fourteen drives before powered trials. The model does not feed voltage sag back into gait or simulate BMS disconnection.

## Reproduction

Use the parent torso setup from m2 through torso/layout.py, including legs/fit.py. The original torso sweep is optional.

```sh
/tmp/k1-cad/bin/python arms/layout.py /path/to/ROBSTRIDE_04_Motor.stp
/tmp/k1-cad/bin/python arms/fixture.py
OPENBLAS_NUM_THREADS=1 /tmp/k1-sim/bin/python arms/sweep.py
node arms/power.mjs
python arms/check.py
cd torso/view
npm install
node build-arms.mjs
```

Open out/arms/M2-Arms.html. Scrub the current trace for a torso-relative joint replay. The crate follows the mean handle position and stays level. The viewer adds illustrative details. Results include per-axis duty and a CSV summary. Each binary trace stores little-endian float64 torque then velocity vectors in the JSON axis order per tick. Use --resume only for interrupted runs with unchanged inputs.
