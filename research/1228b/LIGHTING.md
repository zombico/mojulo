# The Survey · Light on the ridge

The key decision comes just after the crest. Let the player see that the route continues into shadow. In that pass, they have to tell the Rhino's launcher from the cliff, read the impact ring and choose a direction to boost. A dark sky helps give the lit portions of the ground their scale. Keep enough reflected light on the ground to judge a landing even when the light on the frame goes out.

## Compare the same moment

Open the built page and choose **Compare lighting**. Use the arrows to move between the ridge, the relay, the pass, the Rhino and orbit. Click a light or press **1–4**. **L** cycles all four. **Pilot** takes the chosen light into a new flight from the landing. **Menu** or Escape returns home. You can also switch with **L** or the sun button during play, inspection, pause or the film. In the film, Space pauses on an exact instant. The fixed shots come from the directed flight and have no combat state.

| Key | Look | Intended use | Tradeoff |
| --- | --- | --- | --- |
| 1 | Original | Previous Boost build as a reference | The rock already contains the light and shadow. |
| 2 | High Sun, 55° | Open ground, navigation and practice | Short shadows and a pale surface expose the ground. The terrain competes with white markings at distance. |
| 3 | Copper Rim, 30° | Mission 01 default | Crossing the ridge reveals warm faces and a shadow line running into the pass. The launcher's red signal separates best against the cool wall. |
| 4 | Planetshine, 9° | A dark passage or a later withdrawal | Mars, the relay lights and the pilot's beam carry the scene. Tracking a moving target outside the beam takes more attention. |

The angles are authored solar elevations in the local frame. Each option is a separate lighting setup. During ordinary play the sun stays fixed, so moving into shadow follows the shape of the rock. The player can change the choice for this session. A downloaded Visit keeps the mission state and begins in Copper Rim. Lighting has no influence on aim, detection, collisions, generator charge or armour timing.

## Where to work

- [daylight.js](src/daylight.js) holds the sun directions, colours, exposure and strength of the work lamps. Tune these in one place. Azimuth 0 points north along the route and 90 points east.
- [rock.cpp](src/rock.cpp) exports mineral colour without sunlight in `ore.jpg` and two horizontal normal components plus a measure of local shelter in `slope.jpg`, through [terrain.sh](src/terrain.sh). The legacy `land.jpg` supplies the original. The two height fields used for movement are unchanged.
- The new looks project the fixed terrain, debris, towers and pads into one depth texture whenever the sun changes. An overview covers the asteroid and a second region gives the route more detail. Reusing the fine walking surface makes the shadow independent of the current camera's detail budget.
- [render.js](src/render.js) uses that same direction for the surface and the lit face of Mars. [light.js](src/light.js) and [cockpit.js](src/cockpit.js) use it on armour and cab trim. A leg can block direct sun. Contact underfoot remains in shadow without subtracting the sun twice.
- The forward lamp follows the chassis, so looking aside in the cockpit leaves the ground beam pointing forward. The generators, masts and pads add local pools of light. Boost spill follows thrust. The HUD draws after the exterior pass.

This is art direction for a game. The indirect light, metal reflections and distance contrast are deliberately shaped for readability. The work lamps have analytic falloff and can spill through nearby objects. The approach uses a shadow map for direct sun and approximates bounce. The two additional 2048-pixel maps and the 3072 × 2048 render target cost memory. Changing the sun can cause a brief hitch on slower machines. Hardware frame rates and player reaction times need separate testing.

## Verify and render

From this directory with Node 24, run the first three commands for local checks. The browser test uses Python Playwright and Chromium. It compares the cameras, saved mission and instrument text through lighting changes with an airborne drone shot and a Rhino mortar. It also downloads and resumes two live Visits.

```sh
node verify.mjs
node footing-check.mjs
CHROMIUM=/path/to/chromium python3 -B browser.py
```

To reproduce the still and film from a built HTML file, use empty output directories, Python Playwright, NumPy and FFmpeg with libx264 and AAC. The first command produces the board at `board/f0000.jpg`. The movie repeats a directed approach and a piloted cockpit sequence under High Sun, Planetshine and Copper Rim at six-second intervals. The cockpit uses the same 60 Hz inputs on each pass. The mix uses the level's existing soundtrack and effects.

```sh
export BROWSER=/path/to/chromium
export PAGE=/path/to/The-Survey.html
python3 -B footfall.py "$PAGE" board 1088 sunlight-board
python3 -B footfall.py "$PAGE" frames 1088 sunlight
python3 -B footfall-mix.py flight.m4a sunlight
ffmpeg -framerate 24 -i frames/f%04d.jpg -i flight.m4a \
  -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=in:d=0.15,fade=t=out:st=17.68:d=0.32' \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset fast -crf 16 -c:a copy -movflags +faststart Vanguard-Sunlight.mp4
```
