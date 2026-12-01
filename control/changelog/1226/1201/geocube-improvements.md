### The frame law: a rendered frame measured against a look

- `era/frame-law.js` measures one rendered frame the way a person reads a look: its values (black point, median,
  highlights, clipping), its colour (mean chroma, the shade's hue and chroma), its sky (share and the colour at the top),
  its depth from the frame's rows (the far band's value and chroma against the near band's), and where its detail sits
  (a Laplacian of lightness by fifth, read at a common width).
- `frameLaw(readings, { look, shot })` holds the readings to a look's bands, for the shot the frame was taken with
  (`chase`, `vista`, `low`, `close`). The `stylised-day` look's bands were measured off five reference frames of a
  current-generation mascot platformer. A law that does not apply to the shot is left out.
- It advises and stamps, a machine gate: `pass` or `warn` with what was seen, never a refusal. It is the eyes gate's
  measure, not its verdict.
- `node scripts/frame-law.mjs <image[:shot]>…` runs it on PNG, WebP or JPEG files (`--look`, `--shot`, `--json`).
- Nothing draws differently: no page, kernel or pin moves.
