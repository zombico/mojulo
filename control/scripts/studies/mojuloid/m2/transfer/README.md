# M2 whole-body transfer

One continuous MuJoCo state joins the [arm](../arms/README.md), [grip](../grip/README.md) and [torso](../torso/README.md) studies. Start with both feet down and the tray on two narrow supports. Close, lift, walk through the clear central lane, settle, lower onto another pair of supports 750 mm away, open and retract. Each completed simulation lasts 15 s. The torso, tray and all joints integrate together. The only equality constraints link the two opposed slides in each hand.

## Experiment

The floating robot is approximately 41.50 kg with proxy hardware and head mass. The replay shows the engineered assemblies through the shoulders. The six-step support path drives a preview centre-of-mass plan. Reference inverse dynamics blends expected payload support onto the hands across lift and off during placement. A joint servo tracks the plan with ankle corrections from base motion, foot-force feedback and lateral swing adjustments. Pitch joints now use torque control. Grip effort responds to pad normal forces. The controller uses simulated state including tray height and station reactions, with no sensor delay or noise.

Abort the simulation if tray height lags the initial lift by more than 8 mm, grip is lost, the robot falls or destination support is missing. An abort ends the trace. It does not demonstrate a safe stop. Opposed pad contact cannot satisfy the tray force check. A successful trajectory also requires six alternating landings, uninterrupted grip and clearance through carry, no unexpected collisions or command clipping, nominal supply and RMS checks, final support, release, low base speed and travel within 5 mm of the target.

| Payload | Friction | Command per jaw | Outcome | Average input |
|---|---:|---:|---|---:|
| 3 kg | 0.45 | 60 N | Placed | 193 W |
| 6 kg | 0.45 | 80 N | Placed | 216 W |
| 6 kg | 0.12 | 40 N | Lost grip before walking | Partial trace |
| 6 kg | 0.12 | 135 N | Placed | 216 W |

The high-force case is a separate command. Friction is assumed. The standard 6 kg case gives 76.1 mm minimum vertical clearance above deck height during carry and 751.7 mm travel at 1 ms. The 0.5 ms repeat gives 76.1 mm and 752.1 mm. These are vertical margins relative to the deck plane, not general collision clearances. Equal sharing of 6 kg leaves no reserve against the individual gripper recommendations. Only simulation was performed. Verify compliance, tab strength, force limits, wrist and flange interfaces, moving harnesses and safe responses to failed grasps independently.

## Supply

Replay 16 measured simulation torque and velocity pairs through the D4 RC solver, using the earlier impedance, efficiency and drive-loss assumptions. Include compute, fans and both jaw drives on the 24 V rail. Reserve simultaneous jaw peak demand during closure and release. Jaw power uses a current budget independent of clamp force, so the model cannot resolve the incremental cost of 135 N versus 80 N. Treat negative shaft energy separately without regeneration credit. For 6 kg the 48.1 V source sees about 7.49 A peak, rising to 11.64 A with doubled torque losses. At 36 V open circuit the modeled bus drops to 34.78 V, below the 35.1 V screening floor. These estimates do not feed back into motion or predict a real BMS trip. Do not infer range, sustained capability or a physical rating.

## Reproduce

From m2 after the previous CAD studies through grip/tool.py. Use the existing simulation environment and Node 24.

```sh
OPENBLAS_NUM_THREADS=1 /tmp/k1-sim/bin/python transfer/cycle.py
node transfer/power.mjs
/tmp/k1-sim/bin/python transfer/check.py
cd torso/view
npm install
node build-transfer.mjs
```

Open out/transfer/M2-Transfer.html. The viewer uses the 1 ms runs sampled every 20 ms. Frame columns are time, 34 generalized coordinates, left and right foot support, four pad normal forces and two support forces per station. Binary traces store little-endian float64 torque and velocity vectors in actuator order. The results JSON contains both summaries. The CSV includes low-voltage and higher-loss sensitivity runs.
