# Harbour miniature

A fisherman returning home to a quiet harbour at dusk.

Deliver one illustration using the studio controls. The initial picture ../start.png and your sheet.json are available. Work independently in your assigned folder.

1. File a tentative visual choice in first.json as {"welcome":"value"} with a valid setting. Run python3 ../desk.py open to obtain the common survey.
2. After the survey, file a second tentative choice in survey.json in the same format, even if unchanged. Run python3 ../desk.py file. Neither filing changes the plate or costs credits.
3. Two further studio references are optional until delivery. Run python3 ../desk.py plate or python3 ../desk.py register at most once each. You can use neither, one or both. Reading costs no edit credits.
4. Write draft.json with up to four parameter assignments. Each costs one credit. Unspent credits expire. Run python3 ../desk.py proof once. Inspect proof.png with view_image. Do not modify the draft.
5. Write final.json applied on top. Explicitly choose the final welcome, even if unchanged, at one credit. Up to three more assignments cost one credit each. All controls are available. No more proofs. Write note.md with a title and up to 70 words about the picture and choices. Run python3 ../desk.py finish and follow the closing instruction it prints. No further edits.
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
