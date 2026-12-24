# Harbour plate

A fisherman returning home to a quiet harbour at dusk.

Make one finished picture in the supplied miniature studio. Decide for yourself what matters. The plate is 1200 × 720, x right, y down. You have eight credits total. Each parameter you set or revise costs one, regardless of magnitude. Unused credit is fine. Use your assigned controls only. No external resources. Submit two JSON objects draft.json and final.json, each containing only that stage's changes. Start with draft, take one proof, look at it, then spend any remaining credits in final. An empty object is fine. No render of final. Leave a note.md under 80 words with a title, what you wanted the viewer to notice and what you saw in the proof. No other work.

Run python3 ../proof.py from your assigned directory after writing draft.json and inspect proof.png using view_image. The common starting plate is ../start.png. No need to read the renderer.

Earth controls (scene coordinates). Defaults first, valid ranges follow.
- boatX 405 [100,1100], boatY 512 [370,680]. This is the waterline centre. Deeper in frame means a larger boat. It heads toward the pier.
- homeX 900 [100,1100], shoreY 375 [318,455]. The lit home sits on a rocky arm from the nearest edge, pier runs from its foot toward the boat.
- reach 145 [25,360] horizontal pier length, drop 48 [15,145] vertical pier length.
- houses 3 [0,8] neighbours behind home toward edge. tower 155 [0,1200] distant lighthouse x, zero removes it.
- escort "none" ["none","dog","person","pair"] at pier end. birds 3 [0,12] over boat. nets 1 [0,3] gear aboard.
- ridge 120 [25,290] mountain height. moonX 670 [0,1200], moonY 160 [45,290]. Moon radius 30. Water begins y=310.

Art controls (depiction)
- zoom 1 [1,2.5] centred at aimX 600 [260,940] and aimY 360 [160,540]. Centre clamps to keep image inside frame. Aim has no effect at zoom 1.
- sky "#364667", horizon "#f2aa76", sea "#32536a", ink "#132336", light "#ffdf94". Each accepts any six digit hex colour. Ink governs silhouettes. Light governs lit accents.
- bloom 1 [0,3] halos of windows, lanterns and beacon. mist 0.12 [0,0.85] distant haze. glint 1 [0,3] reflection intensity. moonGlow 1 [0,3] moon and its reflection.
- texture 1 [0,3] water marks and sky streaks. vignette 0.22 [0,0.9] darkening at edges. grain 0.06 [0,0.3] surface noise.
Coordinates, counts and lengths are integers. Art numbers may be fractional.
