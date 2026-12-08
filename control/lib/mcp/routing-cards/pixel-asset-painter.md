---
{
  "id": "pixel-asset-painter",
  "name": "Pixel assets painted cell by cell: sprites, tiles, animation frames for a pixel game",
  "summary": "A pixel sprite, tile or icon and its animation frames, painted cell by cell as paint-by-numbers rows (no renders needed), or repainting the tiles a pixelizer game wears; the person can paint the same asset in the dashboard's painter.",
  "when": "\"draw me a 16x16 pixel sprite\", \"paint a pixel tile\", \"a 4-frame pixel walk cycle\", \"repaint the blocks in my brickster game\", \"my own pixel art in the game\", \"let me paint it myself\", \"paint by numbers\", \"pixel art with no renders\"",
  "entry": "pixelizer_asset_painter",
  "form": "game"
}
---
→ `pixelizer_asset_painter({ op: 'create', size: [16, 16], register, palette, frames: [{ id, cells }] })`: each
row a string, each char a cell (`.` empty, `1` the palette's first colour, then `2`..`9`, `a`-`z`, `A`-`Z` to the
register's budget: 8bit 3, 16bit 15, 32bit 61). Revise with `op: 'paint'` ops (set, fill, line, rect, rows, mirror,
shift, swap, palette, add_frame, clip), never a re-mint; `op: 'read'` shows the rows with rulers. Animation is frames
plus `clips: [{ id, frames, fps }]`. Hand the person `painterUrl`: they paint the same recipe in the dashboard. A
pixelizer game's tiles: `op: 'slots', game` names them, `create from: { game, slot }` starts from one, and
`op: 'place', ref, game, slot, frame` puts the asset in. Sprites face W (E is their mirror). The
rest of the game form: `get_creative_toolset({ form: 'game' })`.
