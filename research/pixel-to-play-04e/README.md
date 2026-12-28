# Pixel to Play 04E · Under the Brim

A Reed portrait study, based on the uploaded 04D viewer. The standalone HTML contains the original and the revised geometry. Eyes uses a 23-degree vertical field of view, Portrait frames the costume and Wipe target shows the separate generated film reference. Drag to orbit or toggle Split. Lantern and Moon use the same new model under opposing directional keys. The older character uses its original shader and grade. The buttons internally named reed/flint now select lighting. This is a combined anatomy and lighting comparison, so the observed change cannot be attributed to anatomy alone.

## What was transferred

Adapted ideas from the earlier control/lib/graph work in polygonizer/head-relational-eye.js, epidermis/dermal-eye.js, epidermis/dermal-brow.js and epidermis/skin-head.js. The live mesh has a curved eye opening between inner and outer corners, upper and lower lid strips, a blink, small gaze shifts, individual brow strokes, shaped cheek and orbit surfaces, local skin grain and damp highlights. The eye is a cap. It does not implement the full relational globe or a full expressions rig. The lower face stays masked. The procedural renderer samples no concept pixels. Shadows under the brim are approximated, and the backdrop is graded by depth. The palette is a step toward live action, with visible stylization, subpixel brow aliasing and rigid hair.

## Cost and checks

Reduced tessellation on trim, tubes, hair and studs to keep 64,930 character triangles and 18 draws, up from 64,758 and 18. No hardware FPS claim. audit.json orders the two lighting versions, then the identical 04D controls. All named joints returned to neutral, with no invalid geometry attributes. Chromium software WebGL required retries. The validation script captures eyes, portrait and angle for each condition and a separate closed-lid pose. plate.sh crops matching live frames. Camera and lighting change the appearance of materials.

Build from this directory on 1228-consolidation with python build.py. Place the film reference at concept.png to include it. The delivered HTML embeds the PNG in the target data URL. Set CHROMIUM to a Chromium binary and use Python Playwright and FFmpeg for python validate.py and bash plate.sh. Use a fresh stills directory when repeating the test.
