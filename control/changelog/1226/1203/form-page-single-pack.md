### A gen-7 page ships one map, not two

- **Found.** A gen-7 page (the form render) shipped the painted gen-6 map it draws over: its ground, sand, rocks,
  cliffs, trees and bushes, and its far ring, a quarter of the coast road's page, hidden at run time once the form's own
  land and plants were up. Until then the painted trees showed, and switched out as the page finished loading.
- **Fixed for every form page.** What a massif's page already did (its land "lean") is now every form land's: the painted
  groups the form draws in its place, its far ring and the stamped plants among the repeats are not sent at all, dropped
  after the bake so what stays is lit as it was; the payload keeps them for what reads faces on the server (the engine
  handoff, the seabed, measures). The world waits for the form land, the page's only ground, as a massif's did. The coast
  road's page: 37.9 MB to 28.4 MB (packed, 22.4 to 20.4), and no flash of the painted trees.
- **The ground found as before.** The walker stood on the hidden painted ground; it now stands on the form land, which is
  the same surface (within 5 mm at a hundred points over the coast road). The free walk joins the form land's meshes once
  they are up (it cast at the painted ones only, so on a massif's page it fell through), and the hover bot's ground
  finds the form land (`form:land`): on a gen-7 map it had found holes everywhere.
- The `lean` word on a form land is gone: nothing reads it.
- **Gates.**
  - **Machine:** a form page sends none of its hidden groups, its far ring or its stamped plants, and the rest as it
    was; a paint page sends every group; the free walk casts at the form land on a form page only; the gen-7 glyph map's
    page in the e2e tier sends none of its hides while its payload keeps them. Every byte pin holds (no pinned fixture
    has a form land). Measured on the coast road in headless Chrome: no errors, the land up 2 s sooner, the hero where it
    stood.
  - **Eyes:** not yet: load the coast road and see no painted trees before the form's.
