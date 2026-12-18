# Cartesian workcell

Use `mojulo script cartesian-sort job.json new-plan.json`. It writes a proposal
without running a physics engine or emitting machine commands. Paths resolve
from the calling directory. See scripts/studies/cartesian/job.json for a job.

The plan lists parent-first assembly nodes, the Fabricator twin-rack cuts,
walls, item assignments and waypoints. Joint positions are local displacements
in mm or radians. The renderer applies mount offsets and rotations. Use
`pose(drive,{x,z,left,right})` on measured slide positions. Racks follow
the mean closure. Finger offsets retain the error between measured slides.
The graph describes motion and selected transmission parts. It is not a
complete mounting drawing or bill of materials.

The M40 example uses known item widths, a single externally replenished
pickup and one item per bin. Supply each item's size as width, depth and
height in mm, and mass in grams. Width classes have inclusive upper bounds.
The smallest matching class wins. Overlapping stations, out-of-range
positions, duplicate destinations and unsupported sizes fail before simulation.
The planner screens a restricted example envelope. Nominal fit does not
guarantee pickup or transport.

## Optional offline study

Use the E01_z40_J1e-07 MJCF scene from the robotics pick composer as pick.xml
with plan.json and the Python examples in scripts/studies/cartesian. Install
requirements-sim.txt in an isolated Python environment. Run simulate.py
and then permutations.py. The example adapter expects the original model's
units, joint order, pad names and actuator ordering. Keep the job and scene
paired. A drive change requires a matching dynamics model.

The study checks pad contact before release, clearance above bin rims in
transfer, oriented box containment, settling and carriage return. A low
friction control must fail. Measurements and the display apply to simulation
only. The frame, wiring, cover, print quality and load capacity are unverified.

### Reproduce both studies from source

From the control directory, in an isolated Python 3.12 environment, run

    python -m pip install -r scripts/studies/cartesian/requirements-sim.txt
    python scripts/studies/check-sorters.py

The check uses the included M40 pick.xml fixture and job.json, builds both plans
with Node, and removes generated files on exit. It exercises all six Cartesian
arrival orders, a frictionless negative control and both arm configurations.
These checks cover the supplied simulation assumptions only.
