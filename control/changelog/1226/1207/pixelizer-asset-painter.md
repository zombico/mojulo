### The pixelizer asset painter: pixel assets painted cell by cell, worn by pixelizer games

Sprites, tiles and their animation frames, painted cell by cell by the person in the dashboard or by the agent in
words, and placed into the tiles a pixelizer game wears. No renders are involved, so this is the frame path an agent
can take on its own: keyframe animation and sprite sheets paint through an image worker, and a baked sheet now comes
here to be repaired. [docs/pixelizer-asset-painter.md](../../../../docs/pixelizer-asset-painter.md).

- **A pixel asset is its own recipe** (`kind: 'pixelizer-asset'`, `pixelizer/asset-painter.js`): one register, one
  size (to 64×64), one palette shared by every frame, named frames of cells, and clips that play them. The cells are
  paint-by-numbers rows (`.` empty, `1` the first colour, through the register's budget), so the same asset reads the
  same to a person and an agent. Paint ops (set, fill, line, rect, rows, mirror, shift, swap, palette, frames, clips)
  are pure: the same asset and ops give the same cells and the same SVG bytes. It is an illustration; its face is its
  sprite sheet, and `/api/sketches/<ref>/svg?loupe=<frame>` draws one frame as the paint-by-numbers loupe (big cells,
  each with its number, the grid and the legend).
- **Clips are the pixelizer's own animation**: a clip resolves to a pixel-map whose one placement steps its sprite
  track, so it plays as a game plays it.
- **Pixelizer games wear art in slots** (`pixelizer/game-art.js`): a slot is one tile of the game's skin (brickster's
  blocks, wall and ghost; the match-3's gems, lines, Athanors and the Stone), fixed in size, coloured within the game's
  register. A game's `art` is laid over its tile bank in the served shell and the export; a game without art emits
  exactly the bytes it did.
- **Animated tiles**: a clip placed in a slot plays in the game. The slot carries its frames and fps, and only then
  does the shell add a clock that steps the tile and redraws what wears it (brickster's canvas, the match-3's cells);
  still art adds no clock.
- **`pixelizer_asset_painter`**, a new listed tool in the game pack: create (blank, from rows, from a game's tile,
  from a baked sprite sheet, a copy), paint (ops), read (the rows with rulers and the URLs that draw them), slots (a
  game's tiles) and place (a frame or a clip into a slot, copied with where it came from; `clear` gives the tile
  back; `sync: true` re-copies a repainted asset into every slot it was placed in). Every
  paint and place keeps the overwritten recipe as a revision. A routing card (`pixel-asset-painter`), a GAME row in the
  routing index, and the pixel-art and keyframe-animation cards point the no-worker path here. The Claude plugin's
  subagents leave it out until the release that raises the plugin's version (`NEW_SINCE_RELEASE` in
  `scripts/plugin-agents.mjs`, emptied at that release): the released server they call does not list it yet. The tools/list payload
  pin and the studio orientation ceiling grow for it.
- **The painter in the dashboard** (`/pixelizer-asset-painter`): a zoomed box where every cell is a thing to click,
  numbers on the cells, number keys for colours, pencil, eraser, fill and pick, flips and nudges, undo, frames with an
  onion skin and playback, text mode for the rows (to hand to an agent or take from one), Place a frame or a clip
  into a game's tile, Sync to games, and the sheet as an exact-pixel PNG with its layout JSON
  (`/api/sketches/<ref>/png`, `?layout=1`). The home's Media mode has a Pixels door, and the UI map names the page. It opens from a pixel asset's or a pixelizer game's sketch page. It is the one dashboard page beside settings
  and the pose lab that writes, named in the view-only test's exemptions; it writes through the same handler as the
  tool.
