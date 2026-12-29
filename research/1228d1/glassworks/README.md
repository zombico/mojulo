# The Breathing Vault

1228d1 × Phenomena · Glassworks 02

Open Breathing-Vault.html in a WebGL 2 browser. The opening frame is paused 1.64 seconds after the rupture. Replay includes a brief bright flash. All graphics run locally. The film is silent.

## Try the experiment

1. Click Compare on the opening frame. The left half preserves the sealed room. The right half follows the selected schedule. Drag the divider. The first comparison jumps to 5.6 seconds. Scrub back to 3.4 seconds and check the match.
2. Compare East at 4.5 and 6.5 seconds. Then try Both. Choose Plinth and turn on Light only with I. Under Controls, toggle Smoke attenuates skylight while paused. Observe the change on the metal face beneath the skylight. Light only hides the primary fire, visible smoke, fragments and trails while preserving shadowing and contact cues.
3. Try Look up or Upper gallery. The shutter bars turn from amber to cyan on opening. Under Controls, change the opening time, crosswind or vessel. The damper setting determines a complete replay from ignition. No state from the previous run leaks into a rewind.
4. Drag to orbit. Scroll to zoom. H hides the controls. Keys 1–5 select final treatments. Key 6 displays an estimate of projected heat and opacity with edges. Under Controls, the trace slider selects any of the 160 fragments. East screen and First water jump just after the contact to show the response.

## The light test

The table compares a sealed run with shutters opening at 3.5 seconds, crosswind 0.12 and seed 1228. Direct transmission is the mean of the simulated downward light field sampled below the central pane footprint. The model does not predict real photometry or ventilation performance.

| Time | Sealed | East | Both |
|---|---:|---:|---:|
| 3.4 s | 27.4% | 27.4% | 27.4% |
| 4.5 s | 23.2% | 15.7% | 65.8% |
| 6.5 s | 32.8% | 60.5% | 97.9% |

Smoke crosses the light path on its way to the east outlet. At first, opening that outlet reduces transmission. By 6.5 seconds the order reverses. A second measurement samples the central rectangle of the 768 × 432 Plinth view with visible smoke hidden. At 4.5 seconds its mean display luma falls from 98.9 to 73.4 with the east shutter open. At 6.5 seconds it rises from 108.0 to 133.1. Turning off smoke attenuation makes the readings match for each timestamp. Luma here is a weighted display RGB value on a 0–255 scale.

## How the medium works

- medium.mjs follows 4,096 equal-weight parcels in the central bay at 10 steps per second. The authored velocity field includes rising, curling, lateral deflection, a ceiling layer and flow into each open duct. Render time interpolates adjacent states. Accounting includes pending, hall, ducts and each outlet. A sample exits only at the top of its duct.
- hood.js and the transport share the hood height, side limits and vent geometry. The renderer keeps both shutters in the scene buffer. Opening a shutter changes which ranges are drawn and refreshes the receiver views and fixed shadows.
- Each query deposits particles on a 48 × 32 × 48 lattice. Filtered density and accumulated vertical transmission share a two-channel 144 KiB texture. The same field shades the illuminated floor and supplies attenuation along the viewing rays. Fine turbulence is visual. Rendering quality changes the sampling effort without changing the parcel paths.
- Four cached trajectories support replay. Camera and style changes reuse the air texture at fixed time. Compare draws two synchronized views and copies the sealed frame to the left overlay. Its counters cover the selected draw only. Dragging the divider clips the reference without re-rendering.
- The air currents and extraction are prescribed, with simplified boundaries. This is a game effect with no pressure solve, calibrated fluid physics or feedback into the fracture simulation. The central collection region uses idealized side barriers. Volume filtering softens its edges. The shutter transition is instantaneous. The direct light probe measures the pane footprint without weighting for the grille. The software browser checks establish repeatability and visual response. No hardware frame rate is claimed.

## Inherited Glassworks fracture study

| Vessel | East screen | First water | Trigger piece | Contacts |
|---|---:|---:|---:|---:|
| Glass | 500 ms | 524 ms | 154 | 439 |
| Timber | 677 ms | 550 ms | 154 | 405 |
| Brass | 833 ms | 524 ms | 5 | 400 |
| Stone | 907 ms | 524 ms | 5 | 330 |

The blue response occurs at the first contact above the threshold on the east screen. Glass reaches it 24 ms before the first splash. Stone reaches it 383 ms after the splash. The ordering is a consequence of this authored scene. These times do not predict real material behaviour.

Graphic and Anime separate the action with line and value. Gen VII and Modern AA remain closer to Film because they share all the upstream lighting and motion. Five independent shader contributions used the same brief, inputs, length limit and sampling restrictions. Their final sources are in looks with a declaration-order fix in the ink treatment. The display styles are artistic interpretations. There was no blind viewer test, native hardware timing comparison or attempt at exact console emulation.

## Fracture and rendering

- scatter.mjs cuts 16 panels into eight planar Voronoi cells each, adds 32 brass rim pieces and computes world-space flight segments. Material settings shape the cuts and launch speeds. Each body has a stable ID. Contacts call the existing Rupa contact response. Seeded decorative streaks and droplets have no authority over the contacts.
- act.js samples the trajectories at arbitrary times. Swapping a vessel recompiles the event. Pausing, rewinding, changing camera or changing treatment never integrates extra motion.
- shader.js integrates a procedural emission and absorption field up to opaque scene depth. A displaced lookup into the static hall approximates a single layer of glass. Reflections use a second camera at half resolution in each dimension. One fixed and one moving shadow cube govern direct illumination from the center.
- render.js separates hall, fragment, mark, illumination and display work. Light, atmosphere and view changes invalidate the relevant buffers. Trace geometry is included in the display. The forced path rebuilds both shadow cubes, both surface passes and both lighting passes before the final display.
- The legacy space-blast change assigns the initial seeded rotation plus spin at elapsed lobe age. The historical increment per draw drifted with frame rate and repeated draws while paused.

The flight solver tests centers against simplified receivers for up to six contacts. It omits shard-to-shard collisions, structural feedback and fluid dynamics. Glass has no recursive transmission. Shadows treat the glass as opaque. Water contacts terminate flight. The room is a standalone WebGL 2 research scene. The runtime patch addresses the legacy spin clock only.

## Reproduce

Use Node 22.12 or newer. From the repository or extracted source root run

    node research/1228d1/glassworks/check.mjs
    node research/1228d1/glassworks/build.mjs Breathing-Vault.html

For the optional browser checks and captures work in research/1228d1/glassworks. Install Python Playwright and its Chromium. film.py uses FFmpeg with drawtext and DejaVu Sans Mono and plate.py uses ImageMagick with DejaVu Sans Mono.

    node build.mjs
    python3 test.py
    python3 film.py
    python3 plate.py

test.py compares RGBA values against full redraws for the initial six displays. It checks budget redraw hashes, layer restoration, room light response, camera changes, material selection and event jumps. It uses software Chromium for repeatability. Other drivers can yield different image hashes. Browser and capture scripts generate local outputs in the current directory.
