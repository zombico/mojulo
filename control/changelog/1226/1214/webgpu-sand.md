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
