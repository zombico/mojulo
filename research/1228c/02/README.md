# Modern Anime 02 × Pixel to Play

A spectator catches Iris's eye at the observatory. She recognizes them, breaks into a laugh and settles. Can one live character carry the expression sheet through a turn and a moving light?

## Study it

Open the standalone viewer in a WebGL 2 browser. Pause, scrub and press B for 01 at the same camera, skeletal time and key. The revision adds a small head performance at the neck. Drag to orbit, scroll to zoom, switch between Portrait and Figure, walk with WASD or arrows, use H to hide controls and R to reset.

1. In Recognition, scrub from 0.8 to 1.6 seconds. The pupils move before the head catches up. Watch the brow arch, then the mouth open. The second long closure belongs to the laugh. Hold Smile or Glance to try the same expression on any of eight clips.
2. Freeze a smile at three quarters. Drag the sun, then turn Fringe off and repeat. It suppresses the projected hair shadows on the hair and face while keeping the same light, form shading and rim. Clay removes painted features and exposes the limits of the sculpt.
3. At dusk, try the Crosswind from the back and side. Try Greeting to see whether the hand, eyes and silhouette read together. This tests the usefulness of the drawing outside the generated views.

## Which information crossed the bridge?

The image model received the earlier illustration and a live render. Its return supplied a six-view aspiration. I interpreted the drawings by hand. The runtime is built from the existing Vesper export, meshes, vector artwork and shader code. It has no dependency on image generation or the reference files.

- The broad lifted forelock, small hook against the cheek, open space around the curls and three graduated diamonds carry identity. Each lock has its own curved spine, tapered section, twist, motion weight and phase. Broken highlights travel across the crown. A shallow ridge and warm rim keep the large masses legible in profile.
- The body remains the historical 146-bone export. The eyes, brows, lashes, mouth and blush are paths on a curved surface. The nose, lips and jaw also have depth. The same six-second performance can run over different clips, with head movement applied around the neck.
- The actual displaced locks render into a 768 × 768 depth map in head coordinates. Nine depth samples give a simplified cast. A constrained projection keeps it short, and the contrast fades before the eyes. A separate two-tone cheek boundary and nose accent follow the key. This deliberately trades some optical accuracy for expression readability.

## Reproduce

Use Node 24 with the repository's control dependencies installed. From the repository root run the following commands. Supply a historical Vesper.html as the optional second build argument to skip recipe generation. The recordings use Python Playwright, Chromium and FFmpeg with drawtext. Set CHROMIUM and FONT for local paths if needed. Record in a clean directory.

```sh
node research/1228c/02/build.mjs Iris-Vesper-02.html
python research/1228c/02/check.py Iris-Vesper-02.html
python research/1228c/02/sheet.py Iris-Vesper-02.html
python research/1228c/02/film.py Iris-Vesper-02.html
sh research/1228c/02/encode.sh
```

The silent film runs at 12 fps. The first six seconds match 01 and 02. Seconds 6–9 freeze time and sweep the light from −95° to +95°. Seconds 9–12 turn around the crosswind. The last three seconds combine the performance with the wave.

## Evidence and limits

The Chromium software WebGL run at 900 × 720 produced images with zero GL errors for all 24 combinations of eight clips and three modes. The controls check covered 1280 × 720 and 390 × 844 viewports. In the full figure idle frame the main pass went from 343,652 submitted triangles to 378,756, both in 11 calls. The terrace renders separately and the new shadow pass adds one hair draw. Hardware frame rate remains unmeasured.

With pose, expression and camera locked, toggling the cast changed 51,728 pixels at −65° and 52,450 at +65°. A fixed 80 × 40 forehead region had 1,899 changed pixels at −65°. Returning from a different expression and 01 to the starting state gave zero changed pixels. The threshold was a sum of absolute RGB differences above 12 on eight-bit channels. These tests establish that the cast affects the frame and the state can be restored. Artistic similarity still needs a human judgment.

The laugh reads most clearly head-on. The far eye and mouth foreshorten more rigidly in profile than the drawing, and the silhouette can show intersections around the pin, curls and sleeves. Hair motion is authored with no collision solve. The key controls character lighting independently of the painted sky. The expression artwork is specific to Iris and includes no speech animation.
