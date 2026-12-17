# Svothrir • Jigsaw Sand attack study

Build the First Praetor from one nine-cell reference sheet, a fitted mail body and a set of joint-local armor pieces. The two attacks follow the phase-one move descriptions in `lib/graph/gameworld/praetors.js`. This standalone player has no gameplay hit windows, damage, AI or arena changes.

## Rebuild from control

Use the repository's Node environment with sharp installed. From control run

    mkdir -p /tmp/praetor
    cp scripts/praetor-sand/armor.png /tmp/praetor/
    node scripts/praetor-sand/first.mjs /tmp/praetor
    node scripts/sand-build.mjs /tmp/praetor/first.json /tmp/praetor/Svothrir.html
    node --test scripts/praetor-sand/fit.test.mjs scripts/sand-fit/sheets.test.mjs

Open the exported HTML locally. It embeds the rig and grain buffers. The WebGPU path has a simpler CPU fallback, selectable with `#software`. Use the action menu and Play motion, scrub the five-second clock, or drag to inspect from another angle.

## Phase one

- **Gravefall** loads the hips, raises the weapon, holds the tell, then strikes down. Inspect the overhead silhouette at 1.70 s and ground contact around 2.43 s.
- **Iron Crescent** draws the weapon behind the hip and rotates through a low lateral sweep. Compare the wind-up at 1.53 s and follow-through at 2.50 s.

Each attack ends at guard and stops. The loose chain can settle differently from the starting pose. Replay restarts the solve. The five-second timeline is for inspection. Combat timing remains under the game director.

## What is reusable

- `lib/graph/jigsaw-sand` validates a recipe and compiles fitted silhouettes and packed surfaces into a player. The sheet command (`node scripts/sand-build.mjs sheet /tmp/praetor/first.json`) prints the cell contract for art revisions. The included atlas is a generated reference for this study. Original glove and boot slots remain for sheet compatibility. No image service runs during compilation.
- `harness.mjs` defines joint lengths and swept mail, collar, waist and thigh sections. Plate sizes in `first.mjs` are still authored. The assembly slider separates mounts for review.
- `extremities.mjs` uses hero finger rings and foot profiles. Both glove and steel layers carry three segments per digit. The free-hand curl slider overrides the performance without changing the weapon hand.
- `performance.mjs` owns the stance and attack keys. Each attack interpolates through load, release and recovery with planted ankle targets. The viewer uses a two-link leg solve and a fixed-step chain with coarse body clearance, floor drag and cosmetic sparks. The cloak is rigidly attached. Armor collision, grip contacts and transitions into live combat remain open.
- Select Stick figure or Joint overlay to compare the transforms against the armor. Cyan follows the free side and gold follows the flail. Use Free hand to inspect the taunt.

Keep game-specific pose data with the recipe. For another character, start with its joints, silhouettes and weapon side. The extra inspection controls assume the Svothrir mount names and left-hand weapon. The fitted surfaces are intended for visual review.
