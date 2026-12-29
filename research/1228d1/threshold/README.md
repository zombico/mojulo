# Threshold

Mojulo 1228d × Virtual GPU · Five settings from one dungeon

Open Threshold.html locally in a desktop browser with WebGL 2. No server, installed libraries, downloads or external assets are needed to play. The observation hall aboard Aphelion Station opens first. Use ? for help, a restart or Lite mode. Lite mode lowers the resolution cap and turns off the mirrored scene.

## Take the crossing

Activate the three floating links in order. Use WASD and drag to look, or use the arrows to move and turn. Shift runs. Press E near a link. M cycles map sizes and visibility, H hides the interface, and T starts or ends a brief tour across the first hall. On touch screens, use the left stick, drag elsewhere to look, and tap the action prompt. Use the numbered keys or the top row to change settings mid-walk. The current view, position and objectives carry over. If a new prop occupies the current position, the game searches for nearby clear ground within the room.

| Key | Place | What to compare from the start |
| --- | --- | --- |
| 1 | The Sunken Choir | Warm braziers around a cool rose window. Its coloured pattern repeats on the nave floor. |
| 2 | Northwatch Base | Low consoles, sandbags and banked displays below warm service lights. |
| 3 | East Freight | Stacked cargo breaks the low light coming through a gridded loading bay. |
| 4 | Helix Institute | A suspended ring frames a row of capsule columns between articulated arms. |
| 5 | Aphelion Station | A dark frame holds the bright limb of a planet above the console line. |

Try standing under the chandelier and switching between 1 and 5. Then turn right and look through the door. The change of scale from the hall to the passage is a feature of the old dungeon plan.

## What survived

The included gothic-stone.json comes from Mojulo-dungeon-starter-recipes.zip. The six room rectangles, heights, five connections and seed come from that recipe. The build uses the shared wall midpoints, two metre portals, 3.4 metre lintels and the original start at (6, 1.75). The renderer and gameplay are standalone. No repository, existing engine or source recipe was modified. The route and set dressing are authored for this plan. This is a playable lighting study, with no combat or inventory system.

## Reuse the work

- world.js derives openings and emits meshes, signs, light sources, obstacle bounds and a floor contact texture. A route clearance check keeps major fixtures out of the path. Use the shorter span when fitting vaults. Arches, rails, consoles and the station window have actual depth. Round parts use interpolated radial normals. Shader detail supplies the planet, stone joints, surface variation and rose glazing.
- render.js contains WebGL 2 programs, a mirrored floor pass, camera projection and a mip-based glow pass. Light is authored per room. Reflection uses a mirrored view clipped at the floor. Contact darkening, bright shafts of colour and window projections are approximations. There is no ray tracing or full dynamic shadow solver.
- game.js owns movement, portal clearance, interactions, switching, the map and tour. Collision is two-dimensional and uses conservative rectangles for major fixtures. Movement is restricted to the floor.
- head.html contains the responsive interface and the insertion point for the recipe. Run python3 pack.py in this folder to regenerate the HTML. Optional query parameters are ?world=station, ?world=dungeon, ?world=lab, ?world=warehouse or ?world=base.

## Checks and capture

Use Python with Playwright and a Chromium installation. snap.py supports an existing /tmp/chromium binary or the Playwright-installed Chromium. The harness holds the animation clock and calls the actual movement, interaction and draw functions. Run python3 test.py for the six-room route, tour and map. Run python3 controls.py for keyboard controls, progress and return state. tests.log contains the observed results. Each row gives the setting, simulated movement steps, number of rooms visited, activations, full-scene triangle count and any error. Equal steps compare traversal only. Rendering cost varies between settings. The tests used SwiftShader and do not measure hardware frame rate. Physical touch devices were not tested.

Run bash board.sh for matched views using ImageMagick and DejaVu fonts. Run bash film.sh for a silent, accelerated 15-second camera path using FFmpeg with drawtext and libx264. Frames use the WebGL colour buffer at 768 × 432 and the encode scales them to 1152 × 648 above a title strip. The captures show the first hall. Later clearance refinements in the cross passages are included in the playable build.
