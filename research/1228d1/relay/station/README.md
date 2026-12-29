# Aphelion Station

Mojulo 1228d × Virtual GPU · Lighting as chief over form

Open Aphelion.html in a WebGL 2 browser. The build needs no server, downloads or internet connection. It is a standalone extension of Threshold. The six rooms, door connections, three objectives and five settings are retained. The new renderer and industrial detailing apply to the station.

## A controlled comparison

Stand at the entrance. Try the three buttons from left to right without moving. Then cycle the three lights in Sanded and watch the floor on either side of the relay. Walk to the nearest desk and repeat.

| State | What changes | Complete station mesh |
| --- | --- | ---: |
| Original | Threshold shaders, original geometry and original lighting | 24,472 triangles |
| Relit | Orbital sky, directional shadow, room lighting, surface and post processing on the original vertex buffer content | 24,472 triangles |
| Sanded | Rebuilt aperture, bevelled sections, bent ribs, working surfaces, instrument atlas, profiled relay and a revised arrangement of local lights | 147,938 triangles |

The original and relit vertex arrays were read back and compared byte for byte. Relit isolates changes to depiction at fixed geometry. It changes more than one shader variable. The last step also changes local light placement, so that pair cannot measure a geometry-only effect. The triangle totals are inventory figures for all six rooms and exclude repeat passes. This is a quality study without an equal GPU cost constraint.

## Controls

- B switches between Original and Sanded. R selects Relit. L cycles sunrise, transit and eclipse. Selecting a light while in Original enters Relit.
- WASD moves, Shift runs, drag looks around. The arrow keys also work. Activate links in order with E. Touch users can use the stick, drag to look and tap the action prompt.
- T shows the three lighting conditions on a camera tour. T or Escape returns to your earlier state. H hides the interface. M changes the map. Press ? for help, detail level or restart.
- 1–5 switch between the dungeon, base, freight warehouse, laboratory and station. Fixture changes can shift the player to the nearest sampled free position. Only the station offers lighting controls.

## How the illumination works

1. The planet and the sun use view direction. A common solar slope drives the screen position of the sun, illumination, depth projection and shafts of scattered light. Sunrise and transit reverse the horizontal direction. Eclipse suppresses direct sunlight. These are art-directed studies, with no orbital mechanics simulation.
2. The observation hall uses a 2048² solar depth map. The static sun map is rebuilt after a world or lighting change. The shader tests the aperture and samples depth along the viewing ray. The other rooms use local sources and indirect fill. The graphics are rasterized. The sky, bounce lighting and scattering are procedural approximations.
3. Turned surfaces reuse the chord-error rule and profile normals from the Town Harvest roundness study. round.js is the standalone adaptation of round.mjs. Estimated working radii select a fixed ring size at build time. Interpolated normals handle highlights across chamfer strips. Real geometry preserves the outline of rails, cut corners and seals.
4. Surface grain, panel seams, roughness variation, floor contact masks, depth-based ambient darkening and a reflected scene pass give neighbouring surfaces different responses. A film pass controls exposure, bloom and glare. The floating link remains a deliberately stylized gameplay marker.
5. At rest the renderer blends up to eight jittered views, then maintains a running average. Changing view, setting, light or comparison layer discards that history. The animated indicator can soften during accumulation. High submits the full scene to preserve reflected detail. Lite drops the mirror pass, caps the resolution, skips accumulation and uses a portal visibility test.

## Source guide and checks

Run python3 pack.py in this folder to rebuild the playable HTML. head.html contains the interface and recipe insertion point. world.js, render.js and game.js contain the shared scene, original drawing path and controls. station.js and extra.js construct the fittings. orbital.js, visibility.js and accumulate.js handle the new rendering path. The inherited stage data is gothic-stone.json.

With Python Playwright and Chromium installed, run python3 live.py, python3 test.py, python3 controls.py and python3 validate.py. snap.py supports a local /tmp/chromium or Playwright's Chromium. The harness uses SwiftShader. live.py exercises the animation loop and five viewport sizes. The other tests hold animation callbacks to compare deterministic views, switch states and walk the playable route. The accompanying logs give the results. No physical-device frame rate or touch performance was measured.

The visibility diagnostic compares a pruned main view against a full view while both retain full reflections. Each row in validate.log contains camera position and orientation followed by pruned triangle count, unequal 8-bit colour channels, largest channel difference and GL error code. A small disagreement remained at the entrance. High therefore keeps full geometry. Lite is an explicit quality concession.

For stills, run python3 capture.py and bash board.sh. For the silent 12-second clip, run bash movie.sh. The scripts use ImageMagick 6, DejaVu fonts and FFmpeg with libx264 and drawtext. The camera views are rendered in WebGL. The film uses a 768 × 432 colour buffer at 12 frames per second, scaled to 1152 × 648 above a caption strip. The captures predate the final Lite and interface fixes and use the full scene. Browser font metrics, antialiasing and drivers can affect results.
