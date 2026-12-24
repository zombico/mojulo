# A harbour miniature

A fisherman returning home to a quiet harbour at dusk.

Complete one illustration for this commission. Work in your own folder. Read sheet.json for the available starting information. Unlisted scene settings, if any, already have values. The complete starting settings and one picture of your work will be available at proof. You can assign any listed control regardless of the starting sheet.

1. Write draft.json, a JSON object containing up to four parameter assignments. Each costs one credit. Leftover credit expires.
2. From your folder run python3 ../proof16.py once. Inspect proof.png with view_image and read the printed settings.
3. Write final.json containing up to four more parameter assignments applied on top. No further proof. Revisions cost the same as other writes. You can leave either object empty. In note.md give your work a title and describe your decisions before and after seeing the proof, in up to 70 words. No other tasks.

Scene controls, use exact strings
- route: east (boat on left, home on right), west (boat on right, home on left)
- passage: near (last few strokes), far (wide crossing)
- shore: village (three neighbours), lone (one home)
- welcome: empty, dog, pair (two people), person
- beacon: on (a lighthouse across the harbour), off
- relief: high (tall mountain backdrop), low (open sky above low islands)

Depiction controls. 1200 by 720 plate, y down. Home at x=900 or 300, water starts at y=310. Pier with a lamp extends 170 toward boat. Moon over the middle. Defaults and ranges
- zoom 1 [1,1.6] centred on the plate
- sky "#364667", horizon "#f2aa76", sea "#32536a", ink "#132336" silhouettes, light "#ffdf94" lit accents. Use six-digit hex strings.
- bloom 1 [0,3] lamp halos, mist 0.12 [0,0.85] distant haze, glint 1 [0,3] reflections, moonGlow 1 [0,3] moon and its reflection
- texture 1 [0,3] sky and water marks, vignette 0.22 [0,0.9] edge darkening, grain 0.06 [0,0.3] noise
