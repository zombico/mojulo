# Mojulo A3 · articulated sorter

In the accompanying viewer, open Mojulo-A3.html locally. The machine plays all three deliveries. Drag to
orbit, scroll to zoom and jump to a block number. Pause and switch +550 g
to compare arm configurations at the same point. The shoulder display shows
absolute commanded torque sampled at 50 Hz. The motor screen uses peaks at
1 kHz. The print plate belongs to the earlier unpowered gripper fixture.

## Scope

The A3 uses the M40 input job, twin rack drive, pad model, bin geometry and
external item feed. It replaces the gantry with three revolute joints in one
vertical plane. A shoulder and elbow locate the wrist. The third axis keeps
the fingers vertical. The planner knows block sizes and positions in advance.
There is no camera, automatic feeder or machine controller.

The kinematic model uses a shoulder at (-215,145) mm in X and Z, links of
185 and 175 mm, and 70 mm between wrist and gripper reference point. Solver
angles are radians about negative Y. The offline MuJoCo study runs torque
control with bias compensation and simplified link masses, contact shapes
and joint inertia. Only the input feeder resets block poses. Grip, transport,
release, gravity and settling use contact physics. The balanced run adds a
550 g block 85 mm behind the shoulder and 50 g of supporting material.

The simulator rejects detected robot collisions with itself or fixed geometry,
torque saturation, missing two-pad contact before release, loss of transfer
clearance, failed containment or settling, and home error above 1 mm per axis.
Contact filters omit some pairs including adjacent bodies. Clearances between
the detailed models, motor housings, belt or gear internals and cables have
not been validated. The balancing weight is a proposal.

## Interpreting screen.json

The screen uses Fabricator's generic NEMA holding torque estimates, half
holding torque as the usable proxy, a factor of two and 80 percent transmission
efficiency for geared options. It prefers the lowest passing ratio. RPM is
estimated at maximum joint speed, which may occur at a different time from
peak torque. Candidate motors and gearboxes are not included in a mass or
inertia feedback loop. No torque-speed curve, duty cycle, gearbox rating,
mount, backlash or bench test is available. Do not treat the screen as a
buying recommendation or the replay as a validated physical machine.

## Reproduce

Use the same job as the Cartesian sorter. Run
`mojulo script arm-sort job.json new-plan.json`. The optional arm object
accepts links, origin, tool and limits as used in articulated.js. Changing
dimensions requires updating mass assumptions and reviewing mounts.

For offline simulation copy the plan as plan.json beside pick.xml from the
Cartesian study. Run scripts/studies/articulated/simulate.py from that
directory with the Cartesian Python requirements, first with no options and
then with --balanced. Run the adjacent screen.mjs with Node in the same
working directory. The rendered study and its assets are separate from the
planning CLI.

### Reproduce both studies from source

From the control directory, in an isolated Python 3.12 environment, run

    python -m pip install -r scripts/studies/cartesian/requirements-sim.txt
    python scripts/studies/check-sorters.py

The check uses the included M40 pick.xml fixture and job.json, builds both plans
with Node, and removes generated files on exit. It exercises all six Cartesian
arrival orders, a frictionless negative control and both arm configurations.
These checks cover the supplied simulation assumptions only.
