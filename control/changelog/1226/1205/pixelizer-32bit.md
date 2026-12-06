### The pixelizer paints at 32bit: 61 colors per raster

The `32bit` register (61 colors plus transparent per sprite or tile) was already a budget in the cutscene resolver, the
sprite-sheet baker and quantizer; the pixel-map core itself knew only `8bit` (3) and `16bit` (15), so a 32bit sheet
could be baked but not placed in a tile map, a game skin or a screen.

- **One register table and one cell alphabet.** `pixelizer.js` now carries the same table as `cutscene.js` and reads
  cell chars through the alphabet the quantizer writes: `1`-`9`, `a`-`z`, `A`-`Z` name palette entries 1 to 61. Sprites
  and tile banks share the budget, and validation names `8bit/16bit/32bit`.
- **Nothing already drawn moves.** The alphabet's first 15 chars are the hex digits the lower tiers always read, so
  every 8bit and 16bit screen paints the same bytes, and a 16bit screen relabelled 32bit paints the same bytes too.
  An uppercase `A`-`F` in a lower tier, which hex read as 10-15, now names 36-41 and is refused as over budget, as the
  cutscene resolver already did; nothing shipped used it.
