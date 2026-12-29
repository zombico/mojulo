# Modern Anime 01 · Iris Vesper at the observatory

This first 1228c study asks how much of a character illustration survives a turn, a greeting and a change of light. The existing [Iris Vesper recipe](../../docs/examples/iris-vesper) supplies the body, garments, proportions and motion. The new renderer is local to the study.

## Run

With Node 24 and the control lockfile dependencies installed, run from the repository root.

```sh
node research/1228c/build.mjs Iris-Vesper-01.html
```

The builder runs the original Vesper generator, including its bow and wave checks. To reuse an existing export, append the path to its Vesper.html as the second argument. Open the resulting standalone HTML in a current WebGL 2 browser.

Pause the greeting and press B to switch between the inherited and revised drawings at exactly the same pose. Drag to orbit and scroll to zoom. Try the clay, full figure and portrait views. Switch from dawn to dusk or scrub the crosswind. WASD and arrows move Iris inside the terrace. H hides the controls. R resets.

## Two trips through the image model

1. The first image was commissioned from the recipe, requesting a front figure and a three-quarter portrait. I inferred a leaf-shaped eye with a raised outer corner, a split asymmetric fringe, distinct negative space between the side curls and a teal diamond repeated across the figure. The nose and jaw need a readable profile even when the camera cannot see the near eye in full. The geometry in portrait.js supports a live canvas drawing for the eyes, brows, mouth and cheek colour. Locks have separate curved spines, lens-shaped sections and an angular highlight.
2. I returned the first live close-up and full figure to the image model alongside the first illustration. The second target showed a ring around the pendant, more space between the curls, a warmer silhouette light, an armillary sphere, columns and an evening sea. I rebuilt these as geometry and shader rules. The necklace rides the neck and the waist jewel follows the pelvis. A bow changes the fall of the longer locks. The generated images remain separate evidence. No illustration pixels are sampled at runtime.

The inherited setting uses the previous exported mesh, colour and clip data inside the same new renderer. Its outlines, camera, background and skinning path differ from the historical viewer. The comparison changes several artistic choices together. The head is specific to Iris. Transfer to other characters remains untested.

## Evidence

The original recipe reported 102,280 triangles before the preview export. The preview bank contains 146 bone records, 11 clips and 126,516 faces, including export layers. The UI offers eight performances. For a repeatable browser check and a silent 12 fps comparison film, set CHROMIUM to the browser executable. Use Python Playwright and FFmpeg with drawtext. Run in a fresh directory because the recorder reuses existing numbered frames.

```sh
python research/1228c/check.py Iris-Vesper-01.html
python research/1228c/film.py Iris-Vesper-01.html
sh research/1228c/encode.sh
```

The 900 × 720 browser sweep sampled eight clips at 1.13 s across three modes. All 24 samples encoded and returned WebGL error code zero. The final full-body pass submits 253,036 triangles in six calls for the inherited figure and 343,652 in eleven for the revision. That includes outline passes, ground shadow and background composite. The separate terrace pass adds two calls. Batching the locks and ornaments reduced the revised main pass from 109 calls to 11. Five JPEG pairs at frames 14, 45, 72, 111 and 139 measured SSIM 0.999928 or higher against the pre-batch film. These numbers do not establish a hardware frame rate or artistic equivalence.

Hair motion uses authored displacement with approximate gravity and wind. It can cross the sleeves during large gestures. The eyes blink and glance, and the smile changes on the greeting. There is no speech rig. The inherited colouring is partly baked, so changing light has less effect on it. Terrace movement is bounded and lacks foot contact correction. The human visual review remains open.
