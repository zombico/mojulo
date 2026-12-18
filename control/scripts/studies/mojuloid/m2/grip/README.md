# M2 wrist and gripper bench

This simulation starts with a tray on a table. Two arms descend, close around tabs, lift 84 mm, translate 125 mm, lower, release and retract. The load is a free rigid body with two integral tabs. No attachment to either arm is allowed. The only equality constraints couple the opposed fingers within each gripper. This fixed-base study does not transfer the captive-pin walk's 19 kg result to a friction grasp.

## Sourcing and packaging

- Two [RobStride 05](https://torquemicro.com/products/robstride-05-motor) wrist pitch units. Reserve Ø46 × 44 mm and 191 g each. Screen against 1.6 Nm rated and 5.5 Nm peak. Nominal 48 V. Verify full pack range, CAN timing, mounting, cable clearance and output bearing reactions.
- Two [DH-Robotics PGC-140-50](https://www.dh-robotics.com/wp-content/uploads/2022/01/PGC-Series.pdf) parallel grippers. Each weighs 1 kg with 50 mm stroke, 40–140 N per jaw, 24 V, 0.4 A rated and 1 A peak. Reserve Ø75 × 138.5 mm. The supplier recommends 3 kg per gripper. Two devices do not establish a combined rating. The 6 kg experiment assumes even sharing with no payload reserve, and 10 kg deliberately exceeds the recommendation. Verify the exact revision and RS485 control semantics.
- Each tool adds 140 g of bracket and hardware allowance and 110 g of moving finger allowance. The concept carrier alone is about 98 g at 2700 kg/m³. Replacing each earlier 200 g pin allowance increases modeled mass by 2.482 kg total, to approximately 41.50 kg before payload.
- The STEP contains the left wrist and one 30 × 46 mm tab at closure. It uses a proposed Ø50 mm pitch circle with four 6.5 mm through holes on the tool face. The 1 mm seat, output plate, finger extensions and flange are packaging concepts. The prior forearm eye needs a housing attachment redesign. Verify screw retention, thread or nut provision, bending, contact pressure limits and the full motion envelope. No vendor STEP validation for these new parts.

## Method

From the original M2 rig and link masses, solve planar inverse kinematics for shoulder, elbow and wrist pitch. Prescribe the three pitch angles on each side. A large numerical armature stiffens tracking within each step. Remove that added inertia when estimating required torque using the mass matrix, bias and constraint reactions. The jaws and tray integrate freely with gravity, table contact and elliptic friction. The torso and arm links do not participate in collision detection. The wrist stays vertical. Only jaw pads and gripper envelopes interact with the load.

The closing approach targets 40 mm/s per pad. Once all four pads register contact, an integral controller adjusts the common effort using mean simulated normal force. Release on detected table support during placement, timeout or more than 8 mm lost lift. A failed grasp continues the scripted empty-hand motion. Table reaction and tray pose are simulator observations. Real sensing, individual force limits, delay, fault handling and stopping require independent design. The simulated force loop is not a tested vendor command interface. Mean pressure assumes full 900 mm² pads. Friction coefficients are hypotheses. The higher-force trial is a separate command, not automatic friction identification.

| Tray | μ | Target per jaw | Bench result |
|---|---:|---:|---|
| 3 kg | 0.45 | 40 N | Transfer |
| 6 kg | 0.45 | 80 N | Transfer |
| 6 kg | 0.12 | 40 N | Failed lift |
| 6 kg | 0.12 | 135 N | Transfer, near maximum command |
| 10 kg | 0.45 | 100 N | Transfer outside supplier guidance |

Both 1 ms and 0.5 ms runs agree on transfer outcomes. Slip measures vertical tracking error during the horizontal stroke. Failed-lift error is not sliding distance. The failed low-friction run produces timestep-sensitive contact impulses including an 18 Nm wrist spike at 0.5 ms, above the wrist limit. Reject that trajectory. Success alone cannot verify actuator or thermal margins.

## Electrical scope

D4 solveBus estimates the existing 24 V RSD rail with 40 W compute, 2.16 W fans and two grippers at nominal-equivalent constant power. Reserve peak consumption during close and release. D4 rcStep estimates 48.1 V input for the six pitch axes plus the converter using the torso resistance, capacitance and efficiency assumptions. Exclude legs, balance and regeneration. Keep the arm loss model and assume 2 W per wrist plus positive shaft power divided by 0.75 and 0.6 W/(Nm)² torque loss. Treat these coefficients as placeholders. The gripper current budget is independent of force setting pending measurements. No sustained thermal rating, physical safety or hardware release is implied.

## Reproduction

From m2 after the arms and torso CAD stages, with the same two Python environments and Node 24.

```sh
/tmp/k1-cad/bin/python grip/tool.py
OPENBLAS_NUM_THREADS=1 /tmp/k1-sim/bin/python grip/contact.py
node grip/power.mjs
/tmp/k1-sim/bin/python grip/check.py
cd torso/view
npm install
node build-grip.mjs
```

Open out/grip/M2-Grip.html. The 20 ms frames store time, three pitch angles, four slide positions, load position and quaternion (wxyz), four normal forces, support force and effort state. The viewer replays the 1 ms simulation. The peak wrist metric includes both timesteps. Raw binary files store six torques then six velocities per tick as little-endian float64.
