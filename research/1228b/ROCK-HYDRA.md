# Rock Hydra · Claim Authority

Open **Inspect Rock Hydra** on the title screen. Drag to orbit, use the wheel or the zoom buttons, or select a machine for a closer look. **Run cycle** starts the mechanism. Scrub the time bar to inspect a frame. Choose **Menu** to return. The flight shows the Gnat from 29.6 seconds and the Rhino from 46.4 seconds. Both encounters also occur in **Pilot the mission**.

## From a survey instrument to a faction

A rival surveying company has to find ore, lay claim to it and protect expensive equipment from impact. Start with the instrument that does the work. Protect a low sensor block between two removable power cells. Give each cell a gasket, hard ceramic sleeve, nested octagonal end cap and exposed copper heat exchanger. Put three jaws of a coring chuck on the casing as a foundry stamp. A pilot can see the two dark openings and the amber lens long before the stamp is legible.

The earlier Gnat faction study offered three looks. This interpretation follows Claim Authority and the RH-07 survey study. The ivory and oxblood finish is a local art decision for this level. It leaves the 3.3 campaign library and its cobalt option intact. The concept painting established proportions. All visible machinery is modelled with code in [hydra.js](src/hydra.js), with [shared machining tools](src/hardware.js) and the [same sunlight and surface finish](src/light.js) as the pilot.

| Question posed by the painting | Construction in the level |
| --- | --- |
| What can a mechanic exchange? | A single cassette profile scales to 0.706 on the Gnat and 1.0 on the Rhino. Both have the same panel breaks, latch rails and recessed end rings. |
| What can be stripped away? | Gnat RH 07–09 suspend the sensor and a pair of deck boxes on open trusses. Four violet jets sit below the cells. |
| What has to carry recoil? | Rhino RH 12 seats its cells on a transverse axle. A collar shields the sensor, one arm carries a rotary breaker and the other has a gripper. The wider feet stay pinned while the mortar recoils. |
| What should be visible in motion? | Amber turns to red on acquisition. The violet pair brightens as the firing time approaches. On the heavy, two cheek plates part and expose hot horizontal vanes. |
| What survives a tight rendering budget? | The main forms, sensing lamps and moving armour stay in the base mesh. The surface planner spends optional pages on wear, then bolts, stencils and smaller fittings. |

## Playing the encounter

The live Rhino takes full cutter damage from 2.25 seconds to just before 5.58 seconds in each 6.3-second cycle. The mortar fires just after 4.04 seconds. Watch the orange vanes, keep firing and boost sideways out of the impact ring. The mechanical travel leads and trails the open interval slightly. The game's original damage test decides hits. Each Gnat uses its own scheduled shot time for the violet warning. It can still be prevented from firing by loss of line of sight.

Inspection synchronizes both machines on the Rhino clock so you can compare the poses. The inspection and the short camera study stage the pair together for scale. In the mission the patrol and heavy arrive in successive encounters. The level keeps the original targeting, shots, mission rules, recipe and Visit format. The new mechanisms change the visuals. There is no inventory or equipment swapping system.

## Rebuild and verify

In the repository root with Node 24, run the following. The second test uses Python Playwright and a Chromium binary.

```sh
node research/1228b/studio.mjs new ../my-hydra
node docs/4.0/check.mjs --1228b
CHROMIUM=/path/to/chromium python3 -B research/1228b/browser.py
```

The browser checks the mounted parts across repeated seeks, the firing state, Gnat detail at zero and 26 pages, offline Visit handoffs in two combats, victory, loss and retry. The stance check covers the terrain samples and joint lengths. These checks establish deterministic behavior. Judging the silhouette and cue timing remains a human playtest.

## Record the comparison

Use the dependencies listed in [Footfall](FOOTFALL.md) and fresh output directories. Use the Footfall page for the control and the page generated above for the revision. Both receive [the same camera study](hydra-reel.js). It opens with a staged portrait, moves through the Gnat acquisition and the brace, then follows the counterattack. The cut revisits part of the brace in close-up. The existing Survey music and sound bank accompany both.

```sh
cd research/1228b
export BROWSER=/path/to/chromium
python3 -B footfall.py /path/to/footfall.html /tmp/old-take 1024 hydra
python3 -B footfall.py /path/to/revision.html /tmp/new-take 1536 hydra
bash footfall-export.sh /tmp/old-take /tmp/new-take /tmp/films hydra
```

The two comparison views are both displayed at 1024 × 480. The new take is downsampled from 1536 × 720. Use the same width for both takes to compare pixel-level detail. The films are offline renders at 24 frames per second. They do not measure real-time throughput.
