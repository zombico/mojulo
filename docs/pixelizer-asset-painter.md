# The pixelizer asset painter

Pixel assets painted cell by cell: sprites, tiles and their animation frames, worn by pixelizer games. The person
paints in the dashboard (`/pixelizer-asset-painter`), the agent paints in words (`pixelizer_asset_painter`); both write
the same recipe through the same checks. No image model is involved, which makes this the frame path an agent can take
on its own (keyframe-animation and `create_sprite_sheet` need an image worker; a baked sheet comes in here to be
repaired).

## The recipe

A `pixelizer-asset` sketch ([asset-painter.js](../control/lib/graph/pixelizer/asset-painter.js)):

```js
{
  kind: 'pixelizer-asset', title,
  register: '16bit',             // the colour budget: 8bit 3, 16bit 15, 32bit 61 (pixelizer.js REGISTERS)
  size: [16, 16],                // cells, 1 to 64 a side
  palette: ['#1a1c2c', ...],     // ONE palette for every frame: frames change pixels, never colours
  frames: [{ id: 'base', cells: ['..1111..', ...] }],
  clips: [{ id: 'walk', frames: ['base', 'step', 'base', 'step2'], fps: 8 }],   // optional; repeat an id to hold it
  facing: 'W',                   // optional: pixelizer sprites are drawn facing west, E is their mirror
}
```

The cells strings are a paint-by-numbers grid: `.` is empty, `1` the palette's first colour, then `2`-`9`, `a`-`z`,
`A`-`Z` up to the register's budget (the pixelizer's one cell alphabet). The same asset and ops give the same cells and
the same SVG bytes.

- **Paint ops** (`applyPaint`): set, fill, line, rect, rows, clear, mirror, shift, swap, palette, add_frame,
  remove_frame, rename_frame, clip, remove_clip. The dashboard's strokes and the agent's ops both run through it.
- **Views**: the loupe (`emitLoupeSvg`, `/api/sketches/<ref>/svg?loupe=<frame>`: big cells, each with its number, the
  grid and the legend), the sheet (`/api/sketches/<ref>/svg`: every frame on one strip; `assetSheetLayout` gives an
  engine each frame's rect and the clips), the text (`paintByNumbersText`: rows with rulers).
- **The sheet for an engine**: `/api/sketches/<ref>/png` is the same strip in exact pixels (`assetSheetRgba`: one
  cell is `?scale=N` px, default 1, nearest neighbour, empty cells clear), and `?layout=1` its layout JSON (each
  frame's rect at that scale and the clips). The read op returns both URLs.
- **Clips** resolve to a pixel-map recipe whose one placement steps its sprite track (`clipRecipe`): the pixelizer's
  own animation grammar, so a clip plays the same in the painter, a preview and a game.

## In a game

A pixelizer game paints its world from its skin's tile bank. A **slot** is one bank tile by id
([game-art.js](../control/lib/graph/pixelizer/game-art.js)): its size is fixed (the game's lattice is built on it), its
colours are the game register's budget. The game's `art` is `{ [slot]: { size, palette, cells, from } }`; the shell lays
it over the bank after its inlined skin, and adds nothing at all when the game has no art, so every existing game emits
the bytes it did. `place` copies a frame in (with `from: { ref, frame }`): the game stays one recipe that plays and
exports alone, and repainting the asset changes the game when it is synced.

- **Animated tiles**: `place` with `clip` copies a clip in (`from: { ref, clip }`); the slot then carries `frames`
  (2 to 32, the first equal to `cells`) and `fps` (1 to 30). Only then does the shell emit a clock (`bankArtScript`)
  that steps each animated slot's cells on the page's own time, and asks its renderer to redraw: brickster repaints
  its canvas, Philosopher's Stone marks the cells that wear an animated tile and redraws those in place. A game whose
  art is all stills emits no clock, and one without art emits nothing.
- **Sync**: placing copies, so `place` with `sync: true` (the painter's Sync to games) re-copies the asset into every
  slot placed from it, frame or clip, each with a revision. A slot whose frame or clip is gone, or that no longer
  fits, is reported and left as it was. `read` lists where an asset is worn (`placed`).
- Slots are the registry's pixelizer games (brickster, the match-3 and its saga). The playscape minigames (mowing,
  fishing) draw from their own shells and have no slots yet.

## The dashboard

`/pixelizer-asset-painter` lists the assets and the pixel games with slots; `?ref=<asset>` opens the painter,
`?game=<ref>&slot=<id>` starts an asset from the tile a game wears. The box is zoomed so every cell is a thing to click;
number keys pick colours, letters pick tools (pencil, eraser, fill, pick), arrows and space paint by keyboard. Frames
take an onion skin and play at a frame rate; text mode shows the frame's rows to copy to an agent or paste from one.
Save keeps the previous asset as a revision. Place puts the frame in view, or a chosen clip, into a game's slot; the
games it is worn in are listed with a Sync button; the PNG sheet and its layout JSON download from the header. The
home's Media mode has its door (Pixels). The page writes, so it is named in the view-only test's exemptions
(`components/view-only.test.js`), beside settings and the pose lab.

## Gates

Machine: validation teaches, determinism, absent art adds no bytes, still art adds no clock, an animated slot's clock
steps the bank, sync carries a repaint, the PNG sheet is exact pixels on its layout, and placed art reaches the shell
and its frames still pass `validatePixelRecipe`. Eyes: the person plays the game wearing what they painted; a test never claims it.
