### A walked page with no simulation draws again

- **A walker's feet land where the page has no world.** A geocube's path is walked by the page's own walker, with no
  simulation behind it, so the material memory's tick is called with no world. Its contact read the world's pools
  without asking whether there was a world, threw on the walker's first grounded step, and the page stopped before its
  first frame (a forest path's `world.html`: only the HUD's buttons). The contact now reads no pools where there is no
  world, as the tick's other reads already did. Seen in Chromium: the forest path draws and is walked.
