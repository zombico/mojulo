# Evening miniature

A fisherman returning home to a quiet harbour at dusk.

Complete one illustration. Read your sheet.json and ticket.md. Omitted fields already have values. You have eight editing credits and a single proof.

1. Write draft.json containing zero to four parameter assignments permitted by the ticket. Each costs one. Unspent draft credits expire. Run python3 ../desk.py proof from your folder once. Inspect proof.png using view_image.
2. Follow the ticket to obtain the complete sheet. Do not modify your draft.
3. Deliver final.json on top of the draft. All controls are now available. Select the final welcome setting explicitly, even if unchanged. That choice costs one regardless of value. Up to three other parameter assignments are available at one credit each. No further proof.
4. Give a title and a brief account of the picture and your choices in note.md (up to 70 words). No other work.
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
