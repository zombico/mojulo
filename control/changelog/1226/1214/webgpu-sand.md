### WebGPU sand: a tree as grains, scored against its own render

- **Added: `control/scripts/webgpu-geocube/sand.html`, a research page.** It reads one tree from a baked pack and holds
  a fixed pool of grains. Each grain has a seat on the tree's surface (a triangle and a point in it), and its place,
  facing, colour and size all come from the seat. The grains are drawn as oriented soft discs, far ones first, and a
  grain smaller than a pixel is drawn wider and fainter. Between two seatings a grain's place is a pure function of
  the grain and the time, which is the pour.
- **The score.** The same tree is drawn as triangles from cameras standing round it, and a compute pass compares the
  two pictures a tile at a time. The tiles' scores set the next seating: a tile that matches badly is given more of
  the pool, a tile that matches well gives its grains up, and the pool never grows. A seat keeps its grain clear of an
  open edge (a leaf's rim), so the grain does not paint where the tree is not.
- **What was measured (machine gate, the forest pack's oak, four cameras of 512 pixels).** The even seating of 120,000
  grains matches the triangles at about 34 dB. Re-seating by score adds about a tenth of a decibel over eight rounds.
  More grains do not help past this point either: the difference that remains is at edges a pixel wide, where a soft
  disc and a triangle's edge disagree, and moving grains about does not change that. The beech and the maple score 37
  and 36 dB the same way.
- **What it is not.** Nothing here reads a photograph: the picture the sand is held to is mojulo's own render, so the
  right answer is known. No test covers the page. The eyes gate has not run.
- **Added: a constructed human skull and a page that fits sand to a photograph of one**
  (`control/scripts/webgpu-geocube/skull.mjs`, `sand-photo.html`). The skull is a field of named parts (braincase,
  face, cheekbones, sockets and nose cut away, teeth, jaw) surface-netted by the polygonizer; it also says which
  parts are the jaw, how open each point is, where a few named points are, and that left mirrors right. The page cuts
  the subject from a plain backdrop, finds the pose that lands a few hand-marked points, refines place, size and jaw
  by drawing and scoring guesses on the card, then paints each grain: from the photograph where the camera sees it,
  from its mirror twin where the camera sees that, and from the construction otherwise.
- **What was measured (machine gate, one museum photograph, 200,000 grains).** The construction alone matches the
  photograph at about 20 dB; painted from it, about 25 dB, with about a fifth of the subject's area covered by only
  one of the two pictures. About a third of the grains are painted from the photograph, a fifth from their mirror
  twin and the rest guessed. Re-seating by score again adds under a tenth of a decibel. The shape is the limit: the
  construction is generic proportions, and nothing yet bends it toward the photograph's outline.
- **What it is not.** The marks were placed by eye; the photograph is not in the repository; depth is the
  construction's, never measured. The eyes gate has not run.
- **Added: a constructed raccoon, and held-out pictures** (`raccoon.mjs`, `shape-emit.mjs`; `sand-photo.html` now
  takes any shape, a ready cut-out beside the picture, and `?held=` pictures it only lines up with and scores
  against). The raccoon is a blockout field of five named parts, its measures read by eye off one picture.
- **What was measured (machine gate, a generated clay raccoon, the sand painted from its front view only).** Outline
  overlap with the front view 0.74; with a side view and a back view it never saw, 0.74 and 0.80. An earlier
  experiment that carved a solid from eight such views reached 0.93 on the views it carved from. The sand needed one
  view and under a minute; its outline is the blockout's, so it loses wherever the blockout is wrong, the tail most.
