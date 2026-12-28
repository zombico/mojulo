# Pixel to Play 04A × Humanji × The Swordsman

Can two fresh makers recover a single illustrated stranger as an articulated inhabitant? Both received the same concept generated from an empty Slate shrine render, the same host contract and the same gas ceiling. Slate is shared here to control framing and lighting. Reed and Flint are character implementations. They swap at the same world position. The keeper still patrols the street below.

## Inspect

Open Kurotani-04A.html in a WebGL2 browser. Select Reed or Flint with 1 or 2. Compare concept brings up a draggable divider with a frontal pose. The image is a DOM overlay only. The renderer has no access to the concept as a texture. Front, Portrait, Sword hand and Back are real 3D views. Drag or spin to inspect unseen sides. Stance scrubs between neutral and ready. Joints shows named pivots and hovering names them. This includes accessory groups, so the named count exceeds the number changing locally with stance. Pause freezes animation while allowing inspection. Walk village starts on the street. Use WASD and drag to look. Press 6 to return to the swordsman, H for clean mode.

## Recovery

The target shows one front angle. Both builds recover the broad hat, masked eyes, red scarf, crescent, one shoulder guard, ivory knot and hanging ends, gauntlets, pleats, leg wraps, sandals, suspended ornament and sheathed sword. Geometry behind the subject is inferred. Reed better preserves the shoulder layering, face opening and broad stance. Flint has stronger sweeping cloth shapes, more explicit decorative hem patterns and a larger arm gesture. Neither reproduces all the fabric damage, individual rain drops or fine finger contacts. The rigs use hierarchical meshes and authored animation. Fabric and hands can intersect. No draw, combat, navigation AI for this character, cloth dynamics or grip constraints are implemented.

| Measure | Reed | Flint |
|---|---:|---:|
| Final module bytes | 14,687 | 13,577 |
| Maker-reported shell calls | 6 | 6 |
| Character triangles | 51,838 | 34,430 |
| Character submissions | 18 | 17 |
| Named transforms | 19 | 17 |
| Local transforms changed by stance | 14 | 13 |
| Neutral height, world units | 1.898 | 1.901 |
| Pivots with residual drift | 0 | 0 |

Two fresh GPT-6.3 Astra Medium agents worked independently. Each had up to 10 shell calls, 34,000 UTF-8 bytes, a first implementation and one correction after live front and side inspection. I added shared ceilings of 65,000 character triangles and 45 character draw calls. Time, model tokens, GPU time and host work were not equalized. No post-review art edits were applied to either maker.

The empty view submitted 82,500 triangles and 29 draws. The common contact plane adds two triangles and one draw. Totals at 960 × 540 were 134,340 triangles in 48 scene calls for Reed and 116,932 in 47 for Flint. The animation audit fixes time at two seconds, compares local matrices between stance 0 and 1, then checks the return to 0 with tolerance 1e-6. This is a reversibility check, not a biomechanical test.

landmarks.py documents eleven approximate visual picks on the uncropped target and front captures. For each image subtract the toe midpoint horizontally and hat tip vertically and divide by the height from hat to ground. Take the median 2D Euclidean offset to the concept. The results are approximately 1.9% and 1.7% of figure height. These hand labels are an exploratory proportion check. Small differences are within plausible marking error. They say nothing about texture accuracy, unseen surfaces or animation. The scarf tip is the largest discrepancy for Reed and toe placement for Flint. No percentage of overall concept fidelity is implied.

## Reproduction

From this directory in the checkout, run python build.py. The delivered offline HTML embeds the generated art. For a checkout build, supply concept.png for the art controls or leave it out for the live-only viewer. To recover the exact input from the distributed HTML, decode the base64 PNG following the const target assignment in shell.tpl's generated script. No npm installation is required.

Use Playwright with CHROMIUM set to the browser executable. The scripts were exercised with a local Chromium SwiftShader build. Use a clean output directory or remove previously generated captures when changing code. The scripts resume existing frames. Browser processes were restarted during capture due to software rendering crashes. No physical GPU cadence was established.

```sh
python validate.py
python landmarks.py
bash plate.sh
python record.py
ffmpeg -framerate 24 -i rotation/%03d.jpg -pix_fmt yuv420p -c:v libx264 -crf 16 -movflags +faststart Kurotani-04A.mp4
```

The PNG crops the sides of all three images for a common layout. The six-second 24 fps clip uses a neutral studio background to inspect each live mesh without foreground rain, village geometry or camera drift. It is an offline turntable. Use Stats inside the HTML for current-device measurements.

The front plate preserves the original sequential capture. The common 03C screen-space contact refinement had filled 480 of 2,040 pages on Reed's frame and all 2,040 on Flint's. A separate recapture with reset history failed in Chromium. The validation script resets that postprocess budget per shot on rerun. This is an additional reason to use the plate for shape comparison only. The studio turntable bypasses that effect for both models.
