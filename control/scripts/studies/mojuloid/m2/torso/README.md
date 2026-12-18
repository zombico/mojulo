# Mojuloid M2 · torso packaging and electrical review

Simulation only. Keep the prototype unpowered pending engineering review and independent tests. These are sourcing candidates. The STEP contains packaging solids, a concept weldment, a riser and a **replacement** pelvis carrier. The viewer adds illustrative details, cables and four hip drives for context.

## Physical allocation

| Candidate | Qty | Installed X × Y × Z mm | kg each | Integration |
|---|---:|---|---:|---|
| [LiTech LP13S2P20A20AL003](https://litechpower.com/product/li-ion-48v-10ah-13s2p-battery-pack-lp13s2p20a20al003/) | 1 | 65 × 80 × 309 | 2.35 | 13S2P with BMS, 48.1 V, 10 Ah, 20 A continuous, 30 A brief pulse |
| [Seeed reComputer Robotics J4012 GMSL](https://files.seeedstudio.com/Bazaar/product_pdf/100026552.pdf) | 1 | 66 × 130 × 125 | 1.10 | Reserve the larger extents from table and drawing. Confirm variant, connectors and cooling orientation |
| [MEAN WELL RSD-100C-24](https://www.meanwell.com/Upload/PDF/RSD-100/RSD-100-spec.pdf) | 1 | 36 × 161 × 68 | 0.563 | C input 33.6–62.4 V continuous, 24 V / 4.2 A output |
| [Noctua NF-A4x10 24V PWM](https://www.noctua.at/en/products/nf-a4x10-24v-pwm/specifications) | 2 | 40 × 40 × 12 | 0.015 | Roof exhaust with pad allowance |

Frame mass uses CAD volume and 2700 kg/m³. Allow 650 g for custom distribution and 1.3 kg combined for the riser, retention, harness, covers and mounts. Six proposed 6.6 mm through holes on the carrier flat align with the saddle. The leg study carrier lacks these holes. Its original mass remains in the dynamics, conservatively retaining about 3 g. Verify joint load path, bolt access, material, welds, fatigue, side impacts and fastener preload. No supplier mounting patterns inferred. Confirm pack orientation, retention, shock isolation, lead exit and cable bend radius. The 180 mm pack pigtail needs an accessible mating disconnect and an extension to the distribution board. The straight rear removal sweep assumes harness and restraints removed. Check the actual connector bodies and an articulated interference sweep before manufacture.

## Matched carry experiment

Replace the 14 kg chest inertia with box approximations at component centres, keeping the reference contact proxy, arms and controller. The frame uses its CAD centroid and bounding dimensions. Compare battery centre Z of 261.5 and 321.5 mm at fixed accessory allowance. The raised option shifts torso centre Z from 254.5 to 270.2 mm. Simulated robot mass is 37.26 kg before the 10 kg payload.

| Lateral pulse for 100 ms | Low | Raised |
|---|---|---|
| None | Six steps | Six steps |
| 100 N at 3.12 s | Fall | Recovered |
| 100 N at 3.24 s | Recovered | Recovered |
| 125 N at either time | Fall | Fall |

Both timesteps agreed on these outcomes. Select raised provisionally. The effect depends on gait phase and controller. No general stability advantage established. Repeat with measured mass properties, contact compliance, latency and broader perturbations.

## D4 electrical model

The pack reaches 54.6 V, beyond the J4012's 54 V input limit. Allocate switched traction feeds to the two five-drive chains and a future arm branch. Feed compute and fans separately through the RSD converter. Keep power returns dedicated. Reserve CAN0 and CAN1 for left and right signals, five RobStride 04 nodes each. Qualify pinouts, isolation, transceivers, bus timing, termination and watchdogs. Do not pass drive current through compute connectors.

Use D4 solveBus for 40 W compute (25 W module setting plus 15 W system allowance) and two 1.08 W fans. rcStep integrates the pack at 2 ms with 120 mΩ combined source resistance, 4.7 mF bus capacitance, 45 mΩ traction loops and 60 mΩ converter loop. Use 91% typical conversion efficiency. All impedances, branch screening limits and thermal parameters are assumptions. Each leg drive draws 3 W plus positive shaft W / 0.82 plus 0.025 W/(N·m)² times squared torque. Double that loss coefficient as a sensitivity check. Arms reserve 30 W plus positive shaft W / 0.75. No measured motor map, inverter transients, voltage-dependent torque limits, hardware feedback or state-of-charge prediction. Power results are one-way estimates from motion.

The nominal raised carry takes 0.584 Wh over 10.86 s. At 36 V open circuit the modeled bus reaches 34.88 V. Treat crossing 35.1 V as a conservative warning, not a BMS trip prediction. Do not extrapolate runtime. The shared charge/discharge pack lacks telemetry. Require external monitoring, pack-specific thresholds, precharge, DC fault interruption and branch coordination, independent stop supervision, controlled response to power loss and a verified path for braking with a full or disconnected pack. Negative shaft work is reported separately. No assumption of charge acceptance. Never size a braking circuit from the trace alone.

ThermalStep covers only compute, conversion, fans and branch wiring, with 550 J/K lumped capacity at 25 °C and 40% of two 8.9 m³/h free-air ratings. Validate the actual duct pressure drop, recirculation, blocked fan, battery and drive temperatures under sustained load.

## Reproduce

From m2 using the parent study environments, Node 24 and the legs source.

```sh
/tmp/k1-cad/bin/python pelvis.py
/tmp/k1-cad/bin/python legs/lower.py
/tmp/k1-cad/bin/python legs/fit.py
/tmp/k1-cad/bin/python torso/layout.py
/tmp/k1-sim/bin/python torso/study.py
node torso/power.mjs
python torso/check.py
cd torso/view
npm install
node build.mjs
```

Open out/torso/M2-Torso.html. Power traces sample every 20 ms. Columns give seconds, bus V, average source A, left W, right W, arm W and negative mechanical W magnitude. Summary extrema use all 2 ms steps. Failed runs end at fall detection. The CAD test checks static positive-volume interference against the neutral lower assembly and withdrawal corridor, with no tolerances.
