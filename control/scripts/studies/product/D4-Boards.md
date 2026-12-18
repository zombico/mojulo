# D4 Pro power board study

Open D4-Boards.html offline. Compare Supply, Return, Loss and Fit. Orbit the
loss view to inspect the back. The dots show conventional current direction.
Timing and colors illustrate the model. Loss colors saturate at 150 mW per
route. Viewer annotations and pad graphics are simplified. Use the KiCad
files for actual artwork. All coordinates in the study are in millimetres.

## Decision

Start detailed engineering with B. Both B and C clear the modelled bodies
and have nearly identical simulated camera margins. C puts the converter
heat on the board and still needs a sensing solution. A misses the current
bay in all 15 tested placements. Rearranging the controller could change that.

- A uses the [PM07](https://holybro.com/products/pixhawk-4-power-module-pm07)
  bounding box only. No internal layout was available. Its copper loss is
  omitted from the simulation. Treat the voltage result as optimistic.
- B routes the output of the separate [PM02 V3](https://holybro.com/products/pm02-v3-12s-power-module)
  to four ESC feeds and a raw camera branch. Controller power and sensing
  remain external. Carrier-B.stl places the PM02 beyond the controller.
- C adds hypothetical regulator terminals and a 5.2 V controller feed.
  The DC/DC volume is a reservation. There is no selected converter,
  input protection, sensing circuit or verified pinout.

D4-B and D4-C are independent, editable two-layer routing studies. Use the
matching carrier in place of the original bridge. The three 2.4 mm bores
are alignment holes. Each J reference corresponds to one single pad in
boards.json, in array order starting at 1. H references are mounting holes.
M1 through M4 represent front left, front right, rear right and rear left ESCs.
CAM is unregulated battery voltage. No camera module is selected. No motor
phase wiring or control signals are included.

## Evidence and open work

KiCad default DRC checks routed geometry and net connectivity within these
files. See B.txt and C.txt for ignored checks. There is no schematic parity
check, verified component footprint library, production stackup or current
qualification. Do not order, energize or fly from these files.

The load sequence starts at 75% assumed charge and uses 60 s idle, 120 s
steady and a 2 s peak. The same 220 µF bus model and assumed efficiencies
are used for comparison. Track resistance adds 1.72e-5 Ω mm times length
divided by width and 0.035 mm thickness to each assumed harness loop.
The model treats each route as independent even where paths share copper.
It excludes contact losses, pad spreading, temperature feedback, switching
noise, EMC and component-level transients. The controller converter uses
90% efficiency and a fixed approximate output current of 5 W / 5.2 V.

Pack peak and camera minimum come from the dynamic profile. Losses use
a DC solve at each stage's ending charge. PCB heat excludes the separate
converter on B. The 20–50 K/W sensitivity is an assumed sustained-load
range, not a prediction of temperature during a two-second peak. The
70.5 mΩ crossing applies only to the simulated profile and 13.5 V screen.

Before prototyping, select the camera power stage, confirm ESC demand and
size protection, connectors, returns and wiring. Resolve strain relief,
board fastening, battery clearance, solder tails, vibration and cooling.
Independently review the schematic, PCB, thermal margins and mechanical
drawings. Validate against measured pack impedance and loads on a bench.

## Reproduction

From control with manifold-3d installed and KiCad CLI 10 available, use a
fresh output folder. The first command provides enclosure geometry.

```sh
node scripts/studies/product/enclosure.mjs /tmp/d4-study
node scripts/studies/product/d4-board.mjs /tmp/d4-study
node scripts/studies/product/check-d4-board.mjs /tmp/d4-study
cd scripts/studies/product/view
npm install
node board-build.mjs /tmp/d4-study D4-Boards.html
```
