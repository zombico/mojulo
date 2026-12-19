# Publications: the books a world keeps, printed and read in play

A **publication** is a book the studio makes for a game and its world: a grimoire, a bestiary, a manual, a notebook, a
comic.
It is one small recipe of data, and the same recipe is read three ways, so the book a player finds in a level is the
book that prints.

Code: [control/lib/graph/publication/](../control/lib/graph/publication/). It stands on the press
([books.md](books.md)) and its drawn plates, and is called by other tools; nothing here is a door of its own.

| Read as | By | What it is |
|---|---|---|
| a printed book | `publicationBook(P)` | the press's page: reads on a screen, prints as a book, PDF through `book-pdf.js` |
| an open book | `readerHtml(P)` | one self-contained page: two pages side by side (one on a narrow screen), turned with the arrows, a click or a swipe |
| a book in a level | `play.library` | a shelf the player opens with L; a book opens as the reader inside the game's page |

## The recipe

`{ kind, title, subtitle?, by?, style?, cover?, reads?, chapters: [{ id?, title?, blocks }] }`. The kind
(`PUBLICATION_KINDS`) says what it is and which book style it wears unless `style` names another; `reads: 'rtl'` turns
its pages right to left (a manga). A block is one key:

| Block | What it sets |
|---|---|
| `{ p, drop? }`, `{ h }` | a paragraph (a drop capital), a heading |
| `{ note, label? }`, `{ margin }` | a boxed note; a remark in the margin's hand |
| `{ facts }`, `{ stat }`, `{ table }` | label and value lines; a thing's numbers between two rules; a two-column table |
| `{ entry: { n, title, blocks } }` | a numbered entry, kept whole across a turn |
| `{ plate, caption?, span? }` | an illustration drawn from forms ([books.md](books.md#drawn-plates)) |
| `{ figure, caption?, span? }` | an SVG another tool made (a lorecube diagram, a map); refused if it carries script, an event handler or a link out |
| `{ specimen: { name, epithet?, plate? \| figure?, traits?, body? } }` | a field guide's entry: its picture, its number and name, its second name, its marks, a description |
| `{ panels, layout? }` | one page of a comic: its panels in a grid (`PANEL_LAYOUTS`: full, halves, thirds, strip, split, grid, splash), each a picture, a caption box and up to three balloons |
| `{ lines }` | ruled lines to write on |

Words are data and are escaped. `readPublication` refuses what is not one by naming what it takes.

## The cover

`cover: true | { props, plate, tagline, archetype, palette }` gives a book a front (`cover.js`): the studio's cover
grammar (where the picture, the title and the lines under it sit) with a drawn plate where a painted illustration
would go, on its kind's cloth. `props` is a still life from the shelf below; `true` takes the book's own first plate.
It is the book's first page in print and in the reader, and what a level's shelf shows; a book without one is a plain
binding in its kind's colour. Its words are set as type, in the book's faces where the page carries them.

## Illustrations that are not authored blind

A plate's forms are written in metres, which is hard to do by eye. The **prop shelf** (`props.js`) holds small things
already built (a still, a vial, a cup, a candle, a book, an orb, a crystal, a sword, a shield, a skull, a toadstool),
and `stillLife(['alembic', 'candle', 'tome'])` stands up to four in a row and returns the plate with its station and
light set. A word may carry a tint: `['crystal', '#a8cbd8']`. A new prop is a row.

## Lore, published

The lorecube's parts become the books a world keeps of them (`from-lore.js`), from the same data its game plays:

- `bestiaryOf(manual, { diagram? })`: a monster manual as a bestiary. A chapter an element, each creature a
  specimen under its element's sign, with what it fears and, once the manual is numbered, its measure.
- `grimoireOf(tree, { diagram? })`: a skill tree as a grimoire. The school, then a chapter a tier, each technique
  with how it is come by and what it costs.

A part at any depth is published: what a later pass will say is left out, never invented. `diagram` is the part's
own drawing, set as a figure. Both come with a cover. A creature is not drawn: its picture is its element's sign.

## In a level

```js
play: {
  library: [
    { id: 'handbook', book: { kind: 'manual', title: 'The Still-Room Handbook', chapters: [ … ] } },
    { id: 'grimoire', book: grimoireOf(tree), found: 'found-grimoire' },
  ],
  cues: [{ id: 'lectern', when: { use: 'lectern' }, then: { emit: 'flag:found-grimoire' } }],
}
```

A book with no `found` is on the shelf from the start; one with a flag joins it when the flag is set, and a word shows
at the top. L opens the shelf and holds the world as a menu does; a cover opens the book; the arrows turn it; Escape
closes the book, then the shelf. The book sits in a frame of its own, so its page reaches nothing of the game's. A
level without a library carries not a byte of this.

## From the shell

```bash
node scripts/publication.mjs <out-dir> [notebook,fieldManual,comic,bestiary,grimoire | recipe.json] [--pdf]
```

Writes each as `<name>.html` (the press), `<name>-reader.html` (the open book) and, with `--pdf`, its print. The
bestiary and the grimoire are made from the lorecube's sample manual and tree.

## What it costs, and what it does not do yet

- A book's plates are drawn when it is first read in a process (a second or two each, an engraving the largest), then
  kept for that process. A level's shelf holds at most eight books and draws its plates at a coarser grain.
- A level's page carries each book's reader whole; a book of engravings adds a megabyte or more to the page, and a
  bestiary, a plate a creature, the most. A cover adds a tenth to a few tenths of one.
- A comic's panels are still lifes or figures another tool made: no characters are drawn, and there is no lettering
  beyond a caption box and round balloons without tails.
- No door mints a publication: a recipe is written into a level's `play.library` or handed to the functions above.
  `design_game`, the bibles and the table RPG's game book do not make one yet.
- A book is found by a flag; there is no item, no place on a shelf in the world, and no page of a book that unlocks.
- Publications are not a department: they join no chapter of the game book yet.

## Parchment

Add `"parchment": true` to a publication or specify the grain seed and the amount of wear.
For a complete example run `node scripts/publication.mjs out tideBook --pdf` from control
(omit the PDF flag to skip Chromium). A minimal recipe follows.

```json
{
  "kind": "notebook",
  "title": "The Drowned Bell",
  "parchment": { "seed": 38, "wear": 0.8 },
  "chapters": [{ "title": "Soundings", "blocks": [
    { "p": "Pay out the lead by hand.", "drop": true },
    { "margin": "Leave room for the return passage." }
  ] }]
}
```

The seed is an unsigned 32-bit integer (default 1). Wear runs from 0 for clean stock to
1 for pronounced stains and dark edges (default 0.55). The option supplies a warm ink
palette over the chosen style’s type and format. Omit it or set it to false for the original style.

The compiler deposits grains and fibres directly in two dimensions and embeds a single
PNG in each output. Facing leaves rotate the same sheet. The grain repeats on later turns.
Text, diagrams and plates remain separate. There is no image worker or runtime canvas.
For browser printing enable background graphics. The PDF command enables them automatically.

## Ink on parchment

Set both properties at the publication root. This example matches the initial settings
in the interactive proof generated by `node scripts/publication-ink.mjs Ink-Study.html`
from control. Change exposure from 0 to 1, then increase sizing. The left sample uses
the mean opacity of the right sample over the same crop. The readouts describe a
uniform deposit across the full page before applying the shapes of the marks.

```json
{
  "parchment": { "seed": 38, "wear": 0.8, "sizing": 0.25 },
  "ink": { "load": 0.85, "binder": 0.35, "exposure": 0.67 }
}
```

| Control | Default | Effect |
| --- | ---: | --- |
| parchment.sizing | 0.25 | Seals the pores without changing the colour of the sheet. |
| ink.load | 0.84 | Sets the initial pigment deposit. Must be above zero. |
| ink.binder | 0.45 | Reduces penetration and protects pigment on the surface. |
| ink.exposure | 0.50 | Increases cumulative fading, especially on exposed edges. |

Controls range from 0 to 1. Use `ink: true` for defaults or omit ink for the original
parchment. Light loads and high exposure can make small text hard to read.

The sand deposits that colour the paper also define local pigment capacity. At each
sample, some pigment enters that capacity and the remainder stays on top. The model
assumes absorbed pigment contributes less to fresh contrast but survives exposure
better. Local variation in retention follows from those assumptions. There is no
separate random field for fading. The coefficients are artistic choices without
physical units. This is a through-depth model with no lateral transport or feathering.

The reader masks the whole typeset layer, including figures, using the rotated grain
on facing leaves. The print edition restores a fraction of the matching paper over
the marks to keep PDF text selectable. Each output adds one embedded PNG for ink.
Only the interactive study recomputes pigment in the browser.

### Wet strokes on a fixed plate

Run `node scripts/publication-capillary.mjs Capillary-Study.html` from control with
sharp and opentype.js installed. Open the result offline. **Uniform flow** replaces
the left control with the same mean transfer rate in every direction. **Show spread**
highlights pigment deposited in cells that had zero original coverage, with fourfold
display contrast. **2× detail** centres the compass and the stems of the lettering.

For a custom plate, register an alpha array to the full paper field, one value
from 0 to 1 per cell in row order. Use the normalised recipes from readParchment
and readInk. The returned opacity array is ready for compositing.

```js
const sheet = paperField(parchment, { fibres: true });
const wet = wickInk(sheet, coverage, ink, { wetness: .8, steps: 32 });
const { opacity } = settleInk(sheet, ink, wet.mass);
```

The solver moves mobile pigment across horizontal and vertical bonds. It uses
the squared axis components of the drawn fibres, local pore capacity, binder
and wetness. Drying immobilises pigment. Absorption and exposure follow transport.
The model conserves mass through the transport phase. The difference between the
two distributions is half the sum of absolute cell differences divided by the
initial load. It measures redistribution without counting a transfer twice.

The demo uses a 400 × 224 crop, single-colour stroke coverage and a fixed
simulation grid. This is an artistic approximation of wicking. Its scale depends
on sample spacing. Live, reflowable publication text still uses vertical transfer
because its final stroke coordinates depend on the reader's layout.

## Paper and drawing media

Generate the interactive paired proof from control with
`node scripts/publication-materials.mjs Paper-and-Pigment.html`. The generator uses
the same optional workers as the capillary study. The exported HTML works offline.
Select the same medium on both sides to isolate the paper, or the same paper to
isolate the medium. Each panel exposes its recipe for the publication root.

```json
{
  "parchment": { "stock": "blue", "seed": 38, "wear": 0.45 },
  "ink": { "medium": "gold", "exposure": 0.35 }
}
```

| Stock | Surface | Suggested medium |
| --- | --- | --- |
| parchment | Warm grain and edge stains | gall |
| laid | Wire and chain lines, stronger sizing | carbon |
| mulberry | Long fibres and open pores | indigo |
| coldpress | Clustered hollows, pronounced tooth | graphite or charcoal |
| kraft | Brown sheet with coarse fibres | vermilion or carbon |
| blue | Dark, densely sized board | chalk or gold |

Stock sets the default sizing. The medium sets load and binder. Explicit values
override these defaults. Omit both names to keep the original material behaviour.
The panel flags low-contrast pairs for visual review. These are artistic presets.

Iron gall, carbon ink and indigo wash use the liquid absorption model. Vermilion
gouache covers hollows. Graphite, charcoal and white chalk catch on high points
and stay dry. Shell gold uses the local surface slope under a fixed light.
The study reports pigment beyond the source, pigment inside the sheet, and the
amount retained after exposure as fractions of the initial load. For surface
media, missing pigment may have failed to adhere. The figures overlap.

Books apply the material colour to type and bake the local pickup and fading
of a full deposit. Lateral flow requires a fixed mark and remains in the studies.
For single-colour SVG figures, add `data-ink="mono"` on the root and mark paper
cutouts with `data-ground=""` on the relevant filled elements. The example dial
uses both. Explicit SVG fill and stroke attributes then follow the named medium.
Keep multicolour illustrations unmarked.

## Paint a plate

A block `{ painting: recipe, caption: 'The crossing' }` accepts a standalone
[Paint 2D session](paint-2d.md). The press and reader share the compiled plate.
The brush state belongs to the drawing and does not carry between independent blocks.
