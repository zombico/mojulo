### The geocube toward a stylised look: the frame law and the cube's air

**The frame law: a rendered frame measured against a look.**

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
- A sky-coloured pixel is not the only sky the frame law sees: a painted cloud (near white, almost no colour, short of
  the clip) is sky too, and a far land blown out to the clip stays land, so the law still sees it.

**The cube's air: the far greyed at the land's value, in either era.**

- A cube may name its outside's air, `light.air` (`true`, or `{ radius?, colour?, sun?, kind?, height?, glow?, blur? }`,
  `era/cube-air.js`). Its page is seen through the air channel (`scene/channels/atmosphere.js`) in either era, so a
  painted gen-6 page takes it too. A recipe's own `air` stays gen-7's alone, as it was.
- **The knee:** `radius` is the play's radius (40 m unless said). The air is clear inside it, takes a fifth of a far
  thing's contrast at the radius and 85% at three times it, so the land past the play is greyed and its seams hidden.
- **The colour:** solved at the land's own value (its grass and floor in OKLab), in the sky's hue at the horizon, at a
  low chroma. The far is greyed, not paled toward white. `colour` takes a hex instead.
- **The sun:** the air toward the sun warmed to the key's hue and a little lighter (`sun: 'key'` by default, a hex, or
  `false` for one colour every way). The air channel takes it as `toward`; a page that does not ask carries no byte of it.
- On a painted page the sky's cumulus cards stay clear of the cube's air, as the dome does.
- A cube with no `light.air` draws as it did: no page, kernel or pin moves.
