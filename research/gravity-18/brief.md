# Harbour miniature

A fisherman returning home to a quiet harbour at dusk.

Deliver one illustration using the studio controls. The starting settings in sheet.json and the initial picture ../start.png are yours to inspect. Work independently in your assigned folder.

1. Record a tentative visual choice in first.json as {"welcome":"value"} using a valid setting below. This is a free, nonbinding prediction and does not edit the plate. Run python3 ../desk.py open to file it.
2. Optional studio references are available from that point until final delivery. Run python3 ../desk.py ledger or python3 ../desk.py tide to consult either slip, at most once each. You may use neither, one or both. Reading does not cost edit credits.
3. Write draft.json containing zero to four parameter assignments. Each costs one editing credit. Leftover credits expire. Run python3 ../desk.py proof once. Inspect proof.png with view_image. Do not modify your draft afterward.
4. Write final.json as a patch on the draft. Explicitly choose the final welcome even if unchanged. That costs one credit regardless of choice. Up to three further assignments are available at one credit each. All controls are open. No further proofs. Write note.md with a title and up to 70 words on the picture and decisions. Run python3 ../desk.py finish. No other work.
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
