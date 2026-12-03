### Machi: contemporary East and South-East Asian towns for the geotown (Japan, Taiwan, Korea, China, Thailand, Vietnam, Malaysia, the Philippines), composed of connectable pieces

- A geotown that names `plan: 'machi'` is laid from Asian principles in place of the block patterns' North American plot
  (front yard, house, side yards, back yard; kerbs, verges and lawns). Without the key a geotown is as it was.
- **Composed of pieces.** A machi is built from a `layout` of pieces, a letter a cell, the way a geotown neighbourhood
  is built from its segments:
  - `T`: a post town's townhouses
  - `M`: a contemporary street
  - `H`: free-standing houses
  - `S`: a shrine
  - `R`: a road through the paddies
  - `F`: paddies

  The other settings are `cell` (64 to 160 m) and `region` (today `japan`).
- **Joins.** Every two neighbouring lane pieces join, and a piece's lane takes its joins' shape: a straight, a bend, a
  tee or a crossing. A shrine joins one neighbour.
  - Lanes are one width and centred in their cells, so they always meet at a shared edge.
  - Rows of lots line every lane side and turn corners cleanly. What they leave is terraced paddy.
- **Ports.** A lane that leaves the layout runs to the frame's edge as a port (`geotown.ports`), as a geotown's
  perimeter streets do.
- **Geocity.** A geocity lays a machi in a neighbourhood: `geotowns: { D3: { plan: 'machi', layout? } }`.
  - With no layout given, one is fitted to the neighbourhood.
  - Its lanes lie on the metro's streets' ground.
  - The metro's `geotowns` law reads it. A machi on a single block is refused.
- **Townhouses (machiya):**
  - built to a shared lane with no kerb or walk, only a stone gutter at each edge;
  - dark timber under grey tile, with lattice fronts and a pent roof between the storeys;
  - plaster only on a share of the upper fronts (the region's `plaster`), on the firewall wings and on the
    whitewashed storehouses;
  - some are shops with a noren and sign, and some hang lanterns;
  - behind each house: a pocket court, a back wing, a garden, sometimes a storehouse, then a back wall onto the paddies.
- **Contemporary.** `modern` (0 to 1, Japan's 0.25) rebuilds that share of a townhouse piece's lots, each by its own
  dice; `modern: 0` is a preserved district.
  - **Rebuilt lots:** shop buildings of two to four storeys (glazed shopfronts behind roller shutters, sign bands,
    blade signs, tiled storeys with aluminium windows, balconies and air conditioners), or coin car parks (stall lines,
    pay machine, `P` sign).
  - **The `M` street:** asphalt with white edge lines and concrete gutters, built of shop buildings, apartment blocks
    with open galleries and outside stairs, mansion blocks, coin car parks, and a convenience store with its car park
    where the street ends (its colours its own, no brand). Vending machines stand about.
  - **Elsewhere:** curve mirrors stand on contemporary junctions, and the house lanes are asphalt.
- **Regions.** A layout's letters are roles and the region is the vocabulary: `REGIONS[region].pieces` names what
  fills each piece, and `SACRED` holds its sacred places. Japan's output is unchanged by the move.
- **Taiwan** (`region: 'taiwan'`):
  - **Old street:** arcade shophouses (`qilou`) of red brick or washed stucco with ornamented parapets, the covered
    walk running under their fronts, the lane paved in brick.
  - **Rebuilt and modern lots:** narrow tiled houses (`toutiancuo`) of three to five storeys over their arcades, with
    iron grilles, signboards, rooftop sheet-metal rooms and water tanks.
  - **House lanes:** villas (`bieshu`) behind their gates.
  - **Street life:** scooters crowd the arcades.
  - **Sacred piece:** a folk temple on its plaza, its hall under a new curved roof builder (`curvedRoof`, swallowtails),
    with an incense burner, stone lions, red lanterns and banyans.
- **Korea** (`region: 'korea'`):
  - **Old alleys:** urban hanok round their courtyards, their wings the alley's wall, with curved roofs of dark tile and
    a timber gate.
  - **Rebuilt and new lots:** brick villa blocks over their open parking, with green-painted roofs and a red cross on a
    few, and shop buildings signed on every storey.
  - **House lanes:** walled brick houses.
  - **Sacred piece:** a Buddhist temple: one-pillar gate, stone pagoda, dancheong-painted hall.
  - **Land:** hillier by default.
- **China** (`region: 'china'`):
  - **Hutong lanes:** courtyard houses with blank grey-brick walls, red gates between stone drums, and the main hall on
    the court's north side.
  - **Rebuilt and new lots:** self-built houses of white tile and blue glass with e-bikes on their aprons.
  - **House lanes:** walled rural houses behind grand roofed gates.
  - **Sacred piece:** a temple with a red gate hall, an incense burner and a glazed hall with ridge beasts.
  - **Field edges:** poplar windbreaks.
- **Thailand and Vietnam** (`region: 'thailand'`, `'vietnam'`), developing towns:
  - **Streets:** patched asphalt and open drains, no painted lines, no curve mirrors, wires in tangled bundles.
  - **Aprons:** stalls with carts, parasols and plastic stools, and motorbikes on every one.
  - **Unfinished and vacant:** vacant lots gone to scrub, and a share of the concrete houses unfinished, with rebar out
    of their roofs.
  - **Thailand:** teak row shophouses, concrete shophouses behind folding steel gates and tarp awnings, tuk-tuks,
    houses on stilts, and a wat with tiered red and green roofs, gold finials and a golden chedi.
  - **Vietnam:** ochre old tube houses with silk lanterns, narrow tube houses of four to six storeys with balconies and
    blank side walls, garden houses, and a pagoda with its three-door gate and tiered tower.
- **Malaysia** (`region: 'malaysia'`): pastel Straits shophouses over their five-foot ways (louvred shutters, white
  pilasters, clay tile), concrete shoplots under great signboards, terrace link houses behind their car porches, deep
  monsoon drains, and a mosque with its portico of pointed arches, green dome and minaret.
- **The Philippines** (`region: 'philippines'`), a developing town: stone-and-timber houses with capiz windows
  overhanging the lane, bright hollow-block row houses (grilles, sari-sari stores, tarpaulins, corrugated roofs in red,
  green or blue), bungalows behind their gates, tricycles and jeepneys, and a Spanish-colonial church with its bell
  tower and monument on the town plaza.
- **Materials.** Dressed tiles are laid over each face's own paint: weathered board-formed concrete, weathered render,
  small square tiles, lap siding, corrugated sheet, concrete block, coursed stone, rubble retaining faces, boards on
  gates, gravel in gardens.
- **Light.**
  - **Painted render:** buildings cast sun shadows onto the lanes, the lots and each other, tested a corner at a time on
    ground laid in cells for them. Undersides (soffits, arcades, the shade under villas) keep less light, and floating
    boxes get their undersides.
  - **Form render:** the town bakes its own sun, shadows and glass, as the geotown does.
- **Rebuilt lots:** a lot wider than its rebuilt type's rail splits into as few of it as the rail holds. Japan's,
  Taiwan's and Korea's choices are unchanged.
- **Modern rows:** a remainder no lot can hold within its rail now goes to a type whose rail holds it.
- **Free-standing houses (ie):** a hip-and-gable roof, the garden to the south whichever way the lane runs, and a kei car
  inside the block wall's gate.
- **Around them:**
  - narrow roji back to the fields;
  - shrines with a torii, approach, lanterns, a copper-roofed hall and a grove;
  - bamboo groves;
  - concrete poles whose wires run on across the pieces.
- **Laws.** Its laws are its principles: `open-within`, `sun-side`, `lane-shared`, `no-lawn`, `built-up`, `clear`,
  `field-edge`, `joined` and `sacred-in-reach`, with `closes`, `frontage`, `grade` and `faces`. See `docs/machi.md`.
- **Geocity readout.** For a machi neighbourhood, the readout adds its plan, layout and port count, and the
  `geotowns` law names it. A neighbourhood laid by the geotown reads as before.
