# The machi: towns from Asian principles

The geotown lays a North American neighbourhood: its blocks are two rows of plots back to back, each plot a front yard,
a house, side yards and a back yard, its streets kerbed with verges and walks. Tuning its patterns cannot leave that
paradigm (a Japanese tuning of `tropical` still reads Mediterranean: tile hips over lawns and pools). The machi is a
second plan for the same geocube show, laid from the principles East and South-East Asian towns share. A geotown spec
that names `plan: 'machi'` is laid by [geotown/machi/](../control/lib/graph/geotown/machi/); without the key the geotown
is untouched.

```json
{ "kind": "geocube", "cube": "valley-morning", "show": "geotown",
  "geotown": { "plan": "machi", "layout": ["FFHFF", "FTTTF", "RTFTS", "FTTTF", "FFHFF"], "cell": 72 } }
```

## Pieces that connect

A machi is composed of pieces, a cell each, as a geotown neighbourhood is composed of its segments. `layout` is rows of
letters, the first the north row (default `['TTS']`, a post town's street closed by its shrine):

| letter | piece | what it holds |
|---|---|---|
| `T` | `shukuba` | townhouses built to the lane both sides; a free-standing house where the street ends |
| `M` | `modern` | a contemporary street: shop buildings, an apartment block, a mansion block, coin car parks, a convenience store where it ends |
| `H` | `houses` | free-standing houses along an asphalt lane, each garden to its south |
| `S` | `shrine` | its torii where its lane meets it, its approach, lanterns, hall and grove |
| `R` | `road` | a road through the paddies, no lots |
| `F` | `fields` | paddies, no lane |

- **Joins are emergent.**
  - Every two neighbouring pieces that carry a lane join, and a piece's lane takes its joins' shape: a straight, a bend,
    a tee or a crossing.
  - A piece with one join runs straight through, and one with none runs west to east.
  - A shrine joins one neighbour only: a townhouse piece first, then houses, then a road; ties break by side, west
    first.
  - Lanes are one width for the town, centred in their cells, so a lane always meets its neighbour's at their shared
    edge.
- **Rows turn corners.**
  - Every side of a lane that faces open ground is a row of lots, its depth the region's, and colinear sides merge.
  - At an inner corner the east–west row keeps the corner and the north–south row starts past its depth.
  - What the rows leave is paddy.
- **Ports.**
  - A lane that leaves the layout runs on through the band of fields to the frame's edge. There it is a port
    (`geotown.ports`: its side, rank, width, its two edges `from` and `to`, and its ground `z`), as a geotown's
    perimeter streets are.
  - A geocity's streets, or another machi, join it there.
- **Geocity.** A geocity lays a machi in a neighbourhood: `geotowns: { D3: { plan: 'machi', layout? } }`.
  - Without a layout one is fitted: a row of townhouse pieces across the neighbourhood's middle, closed by a shrine
    where three or more fit.
  - Its lanes lie on the metro's streets' ground, so they meet the metro's streets at one height.
  - Its laws are read beside the metro's `geotowns` law. A machi is laid in a neighbourhood, never in one block.
- **Urban.** `urban: true` lays a machi as a city's neighbourhood rather than a town in its fields:
  - no band of paddies round it: its frame is its pieces, and every lane piece on the layout's edge opens outward, a
    port on the frame's edge to meet the city's streets;
  - what its rows leave inside a block is a back lot (`paddies` of kind `carpark`, `garden` or `scrub`: a coin car park
    and its cars, a kitchen garden and its tree, a patch waiting for its next building), never paddy;
  - it may run to more pieces a side than a town (`LAYOUT.urban`).

## Asian metros

The geocity has a metro card for each region, its id the region's (`metro: 'korea'`; geocity/metro.js `METROS`, after the
older cards):

- **Machi neighbourhoods.** A card's `machi` (`{ region, share: { <ring>: 0–1 }, pieces? }`) gives a share of its
  frame's and outskirts' neighbourhoods to an urban machi, each on its own dice (geocity/towns.js `machiTowns`):
  - never a park, never a neighbourhood its industry would take, never one the recipe composes itself;
  - fitted to its neighbourhood: its cells about the region's least, every piece a lane's by its ring's weights (the
    frame mostly contemporary streets, the outskirts the old street and its houses among them), a shrine or a temple
    at its middle where three across and along fit, the strip it leaves paved;
  - drawn in full only where an evocation centres on it (`evoke: 'neighbourhood', at: '<its id>'`), else as massing:
    its lots' buildings as concrete boxes, its apartment blocks taller.
  - A recipe's `machi: false` lays none.
- **Estates.** The `estate` segment (frame and outskirts; geocity/estate.js): rows of slabs or point towers facing
  south, each row its sunlight apart from the next (the gap a share of their height), parking along their north faces,
  a play court between: the Korean danji, the Chinese xiaoqu, the Japanese danchi, the condominium and the flats of
  Bangkok, Kuala Lumpur and Manila. A card's `estate` sets its forms, its storeys' rail and its sun.
- **Faiths.** Each card weighs its own faiths and names the library variants they are built in (`civic.variants`):
  pagodas over East Asia's and Vietnam's temples, a stupa over Thailand's, the nusantara mosque in Malaysia, the
  basilica in the Philippines.
- **City flavours.** Each card's towers and walls are its locale's flavour (city/city-flavors.js): Tokyo's, and Seoul,
  Taipei, Shanghai, Bangkok, Hanoi, Manila and Kuala Lumpur, new; their perimeter blocks in pale tile, not brick;
  Bangkok and Kuala Lumpur drive on the left, as Tokyo does.

### A tier-one Chinese city

`metro: 'shenzhen'` is a city forty years from fishing villages to supertalls. It lays no machi; its low grain is the
villages the city swallowed. Its pieces are opt-in settings any card may name (geocity/metro.js):

- **Urban villages.** The `village` segment (frame and outskirts; geocity/village.js), a chengzhongcun:
  - the villagers' houses are built plot by plot to six or ten storeys, a hand's reach apart (the handshake buildings);
  - lanes cross the houses every few plots, and the houses on the village's edge keep shops at their foot;
  - a square sits at the middle where the block is big enough, with the ancestral hall on its north side.
  - A card's `village` sets the plot, the gap, the lanes and the storeys.
- **The estate's rim.** `estate.rim` (`{ storeys, depth }`) puts a strip of shops along the sides an estate fronts its
  arterials and collectors on (the compound's 底商), with its rows set back behind it.
- **Frontage.** `frontage` (`{ frame?, outskirts? }`, weights) is what a ring's blocks on an arterial become, in place
  of the frame's perimeter midrise and the outskirts' edge and main street. Shenzhen's are estates and villages.
- **Supertalls.** `supertall` (`{ from, tiers, step, spire }`): a tower of `from` storeys or more tapers in tiers, each
  stepped in from the one under it, and wears a spire. Near, it stands as the setback shape.
- **Skybridges.** `skybridge` (`{ share, gap, levels, storeys, width }`): a share of the two-tower blocks stand their
  towers side by side, drawn together to their gap, and bridged at a few heights, as Tencent's towers are.
- Its own flavour (`shenzhen`) has blue-green and silver curtain walls over pale stone, and towers that taper in
  setbacks. Its boulevards are six lanes with a planted median (a Shennan).

### Jakarta

`metro: 'indonesia'` is a Jakarta. Its towers stand along its golden triangle on flat ground by the Java Sea, with its
low grain in two kinds:

- **Kampung kota.** The same `village` segment, set small: one- to three-storey houses on six- to nine-metre plots,
  gangs between them a shoulder wide, a prayer house on the little square at the middle. They fill the frame between
  the towers and most of the outskirts.
- **Machi.** A share of its neighbourhoods are Javanese towns (`machi.region: 'indonesia'`).
- **Frontage.** Its arterials are lined with shop streets, kampung and apartment compounds.
- **Flavour.** Its own flavour (`jakarta`) puts glass and pale stone on the towers, and painted plaster under
  terracotta on the kampung houses. It drives on the left.

### Mumbai

`metro: 'india'` is a Mumbai. Its towers stand at the end of its peninsula between the sea and its harbour; its frame
is chawls (the `midrise` and `slab` segments: galleried blocks of four and five storeys) and its main streets, with:

- **The informal settlement.** The `village` segment set smallest: one- to four-storey houses on plots a room wide,
  lanes a shoulder wide, a temple on the little square. They press among the chawls and fill most of the outskirts.
- **Machi.** A share of its neighbourhoods are Indian towns (`machi.region: 'india'`).
- **Faiths.** Its temples are the library's `nagara` (a variant built only where a card or a site names it), its
  mosques the Persian, its churches the basilica.
- **Flavour.** Its own flavour (`mumbai`) puts glass on its towers over the buff stone of its Art Deco and Gothic, and
  monsoon-stained plaster on its chawls. It drives on the left.

### Casablanca

`metro: 'morocco'` is a Casablanca. The Atlantic is its north; its port and its centre of white Art Deco and Mauresque
blocks stand round it, with a few glass towers, and its frame is mid-rise blocks and main streets, with:

- **The old medina.** The `village` segment: riads of two and three storeys on plots a few metres wide, derbs a
  shoulder wide, a mosque on the little square.
- **Machi.** A share of its neighbourhoods are Moroccan towns (`machi.region: 'morocco'`).
- **Faiths.** Its mosques are the library's `maghrebi` (a variant built only where a card or a site names it), a few
  churches the basilica; it names no temple.
- **Flavour.** Its own flavour (`casablanca`) is the white city: white and cream stone with iron balconies and
  green-tiled trims, glass on its few towers.

### Cairo

`metro: 'egypt'` is a Cairo. The Nile is its west; towers stand along its corniche with the khedival downtown of stone
blocks behind them. Its frame is mid-rise blocks and main streets, and its outskirts the informal city's blocks, with:

- **The old city.** The `village` segment: houses of three to five storeys on plots a few metres wide along lanes.
- **Machi.** A share of its neighbourhoods are Egyptian towns (`machi.region: 'egypt'`), half of its outskirts.
- **Faiths.** Its mosques are mostly the library's `mamluk` (a variant built only where a card or a site names it),
  some Ottoman; a few churches the basilica; it names no temple.
- **Flavour.** Its own flavour (`cairo`): buff and sand stone under the dust with balconies and shutters, the glass of
  its corniche towers, bare red brick.
- **Landmarks.** The Cairo Tower. The pyramids at Giza are off its edge, and a card's landmarks stand in its core, so it
  names none of them (a recipe can still ask for `great-pyramid`).

### Landmarks

`landmarks` (opt-in, any card) names the landmark library's own (city/plan/landmarks.js `LANDMARK_IDS`) for a metro to
stand. Each takes the core square nearest the seat that seats it largest, in place of its kiosk and planting, built
by the library at its real size. One that no square holds at its real size is given a site of its own instead, in the
core neighbourhood nearest the seat that does hold it. Its streets are laid round the site as they are round a park,
and the readout's `landmarks` gives each one's block and its scale.

- Jakarta stands Monas, the national monument: its white obelisk on its square cup, under the gold flame.
- Kuala Lumpur stands the Petronas Towers on a site of their own.
- Manila stands the Rizal Monument on its square.
- Mumbai stands the Gateway of India on a site of its own: its basalt arch between its wings, turrets at its corners.
- Casablanca stands the Hassan II Mosque on a site of its own: its long hall under green tile behind two tiers of
  arches, its square minaret at its corner with its green zellij panels, its lantern and its golden balls.
- Cairo stands the Cairo Tower on a site of its own: its shaft wrapped in its concrete lattice, the lotus crown turned out
  round its deck, its mast.

## Regions: a piece a role, a region its vocabulary

A layout's letters are roles; a region says what fills them (`REGIONS[region].pieces`): its old street's lot type and
the type where a street ends, what a lot is rebuilt as on the `modern` share, its modern street's mix, its houses, its
sacred place (`SACRED`). The same layout in another region keeps its pieces, joins and ports and changes what stands on
them.

| region | old street (`T`) | rebuilt / modern (`M`) | houses (`H`) | sacred (`S`) |
|---|---|---|---|---|
| `japan` | `machiya` townhouses, `ie` at the ends | `tenpo`, `parking`; `apato`, `mansion`, `konbini` | `ie` | `jinja`: torii, approach, lanterns, hall, conifer grove |
| `taiwan` | `qilou` arcade shophouses, `toutiancuo` at the ends | `toutiancuo`, `parking`; `mansion`, `konbini` | `bieshu` | `miao`: plaza, swallowtail-ridged hall, incense burner, lions, banyans |
| `korea` | `hanok` round their courts, `villa` at the ends | `villa`, `parking`; `sangga`, `villa`, `mansion`, `konbini` | `dandok` | `sachal`: one-pillar gate, stone pagoda, dancheong hall |
| `china` | `siheyuan` courtyard houses, `zijian` at the ends | `zijian`, `parking`; `zijian`, `mansion`, `konbini` | `nongfang` | `si`: gate hall, incense burner, glazed hall with ridge beasts |
| `thailand` | `ruanthaew` teak row shophouses, `tukthaew` at the ends | `tukthaew`, `vacant`; `tukthaew`, `vacant`, `parking`, `mansion`, `konbini` | `ruanyok` on stilts | `wat`: gate, tiered hall with chofa, golden chedi |
| `vietnam` | `nhaco` ochre old tube houses, `nhaong` at the ends | `nhaong`, `vacant`; `nhaong`, `vacant`, `mansion` | `nhavuon` | `chua`: three-door gate, tiered tower, hall with hooked corners |
| `malaysia` | `straits` shophouses over their five-foot way, `shoplot` at the ends | `shoplot`, `parking`; `shoplot`, `parking`, `mansion`, `konbini` | `teres` link houses | `masjid`: forecourt, portico of pointed arches, green dome, minaret |
| `philippines` | `bahaynabato` stone-and-timber houses, `pinoy` at the ends | `pinoy`, `vacant`; `pinoy`, `vacant`, `mansion`, `konbini` | `bungalow` | `iglesia`: town plaza, stone front, bell tower, monument |
| `indonesia` | `kampung` houses along their gangs, `ruko` at the ends | `ruko`, `kampung`, `parking`; `ruko`, `kampung`, `parking`, `mansion`, `konbini` | `rumah` walled houses | `tajug`: forecourt and pool, serambi with its bedug, three-tiered roof, brick tower |
| `india` | `haveli` over their otlas along their gullies, `dukaan` at the ends | `dukaan`, `haveli`, `parking`; `dukaan`, `haveli`, `parking`, `mansion` | `kothi` walled bungalows | `mandir`: torana, stepped kund, pillared mandapa, curving shikhara |
| `morocco` | `riad` blank to their derbs, `hanout` at the ends | `hanout`, `riad`, `immeuble`, `parking`; `immeuble`, `hanout`, `parking`, `mansion` | `dar` walled houses | `jamaa`: sahn and fountain, arcades, green-tiled naves, square minaret |
| `egypt` | `bayt` with their ablaq and mashrabiyas, `hanout` at the ends | `imara`, `bayt`, `hanout`, `parking`; `imara`, `hanout`, `parking`, `mansion` | `imara` blocks, `dar` at the ends | `mamluk`: ablaq front, portal, tomb dome, minaret of tiers |

- **Taiwan** (`region: 'taiwan'`, `modern` 0.45):
  - **Old street.** Its covered walk (the tingzaijiao) runs under the shophouses' fronts between their piers, a step
    over the lane, which is paved in red-grey brick.
  - **Qilou:** two or three tall storeys of red brick or washed stucco, white cornices and pilasters, tall windows
    under keystones, an ornamented parapet stepping up to a pediment.
  - **Toutiancuo:** three to five tiled storeys over their arcades, windows caged in iron grilles, air conditioners on
    their fronts, great signboards and blade signs, sheet-metal rooms with blue or green roofs, steel water tanks.
  - **Bieshu:** behind a paved yard, a steel gate and a low wall.
  - **Scooters** crowd the arcades and the villas' yards: one tinted template, stamped.
  - **Temple:** its hall sits on a granite platform behind red columns, under a skirt of eaves and a curved roof
    (`curvedRoof`, its ridge and eaves lifted at their ends, its swallowtails forking up) crowded with painted figures.
    Banyans stand at its plaza's edges.
- **Korea** (`region: 'korea'`, `modern` 0.4, hills of 8 m by default):
  - **Hanok.** Its old alleys, paved in granite, are walled by the hanok's wings: a granite base, white plaster between
    timber posts, small high windows, and a timber gate in the front wing.
  - **Inside the hanok:** a madang court with latticed doors onto it, a curved roof of dark tile on every wing
    (`curvedRoof` with a gentle rise and no tails), and a terraced garden behind.
  - **Villa blocks:** four or five storeys, the ground storey open on columns over the residents' cars. Brick storeys
    with glassed balconies, green-painted flat roofs, a water tank, and a red cross on a few.
  - **Shop buildings** (`sangga`): a signboard across every storey and lettering in their windows.
  - **Walled houses** (`dandok`): two brick storeys behind a yard, a brick wall and a steel gate, a skirt of dark tile
    round a green roof.
  - **The temple:** its one-pillar gate (iljumun), a three-tier stone pagoda on its path, and a hall on a granite
    platform. Its columns and brackets are painted in dancheong, under a skirt of eaves and a curved gable (a
    hip-and-gable read), with pines round its edges.
- **China** (`region: 'china'`, `modern` 0.5):
  - **Hutong lanes:** paved in grey brick and walled by courtyard houses (`siheyuan`). Each has a blank grey-brick wall
    and a red gate under its own little roof between stone drums.
  - **Inside the courtyard house:** four wings round a court, red columns and latticed windows onto it, grey tile with
    a gentle curve. The main hall is the taller wing on the court's north side, at the lot's front or back by which
    way the lot runs.
  - **Self-built houses** (`zijian`) of three to five storeys: white ceramic tile and blue-tinted glass, a shop behind
    a roller shutter under a red signboard, steel-railed balconies, the stair's box on the roof. Each has a paved apron
    on the lane crowded with e-bikes.
  - **Splitting:** a rebuilt lot wider than its rebuilt type's rail splits into as few of it as the rail holds. A wide
    courtyard lot becomes two or three narrow houses.
  - **Walled rural houses** (`nongfang`): behind a tiled wall and a grand gate under a curved roof.
  - **The temple** (`si`): a red gate hall with an arched doorway, an incense burner between cypresses, and a hall on a
    white stone platform under a glazed hip-and-gable roof with beasts at its ridge's ends. Poplar windbreaks stand at
    the fields' edges.

## Developing towns (Thailand, Vietnam)

The region's row carries a developing town's street, so the same pieces read as a town still building itself:

- **Street flags:**
  - `lines: false`: its streets drawn as its lanes are, drains sunk, no painted edges, no concrete curb;
  - `mirrors: false`;
  - `wireBundle` and `wireSag`: a tangle of wires hung lower and looser from pole to pole;
  - `stalls`: a cart, a parasol and plastic stools on that share of aprons;
  - `unfinished`: that share of its concrete houses with a bare top storey and rebar standing out of the roof;
  - `tuktuks`: Thailand's; `tricycles` and `jeepneys`: the Philippines' (which also use the flags above). Each is the
    vehicle registry's own build (the cycle shelf's `tukTuk` and `tricycleTaxi`, the city trucks' `jeepney`), one model a
    town (`geotown/cars.js` `carModel`), its paint tinted a vehicle; the scooters' row parts round a tuk-tuk or a
    tricycle.
- **Its lanes' surfaces:** patched asphalt (`surfaces`).
- **A vacant lot** (`vacant`) in its rebuilt share and its mix: scrub, rubble, a corrugated shack on some.
- **Motorbikes** crowd every apron (`scooters`).
- **Thailand:**
  - **Old street:** teak row shophouses (`ruanthaew`) behind folding plank doors under corrugated roofs.
  - **Rebuilt and new lots:** concrete shophouses (`tukthaew`) behind folding steel gates and tarp awnings, with water
    tanks.
  - **House lanes:** houses on stilts (`ruanyok`).
  - **Sacred piece:** a wat. Its ordination hall's gable faces the path, its roofs are tiered red over green, gold
    chofa finials hook up off the gables, and a golden chedi stands beside it.
- **Vietnam:**
  - **Old street:** ochre tube houses (`nhaco`) under curved terracotta with silk lanterns.
  - **Rebuilt and new lots:** narrow tube houses (`nhaong`) of four to six storeys: balconies with their plants, green
    shutters, blank side walls (an ad painted on some), a roofed pavilion on some roofs.
  - **House lanes:** garden houses (`nhavuon`) with their porches.
  - **Sacred piece:** a pagoda (`chua`): a three-door gate with its middle bay raised, a tiered tower, and a hall under
    curved tile with its corners hooked up.

## India

- **India** (`region: 'india'`, a developing town: `lines: false`, wires in bundles, stalls and autos on the aprons,
  `unfinished` rebar on some roofs):
  - **Old street:** havelis (`haveli`) of two or three storeys over a sandstone otla, the plinth along the gully nothing
    stands on: plastered fronts between trim bands, a shop recess under its sign or a carved arched door, a chhajja
    (a sloped stone eave on brackets) over each storey, a jharokha (a projecting balcony window under its little roof)
    between arched grilled windows, merlons along the roof, a chhatri or a black water tank on top. Their rows keep
    narrow gullies back to the fields (`roji`).
  - **Rebuilt and new lots:** dukaans (`dukaan`) of three or four storeys: a rolling shutter up over the shop or down,
    a signboard and a tarpaulin, chhajjas, grilled windows, air conditioners, balconies; rebar on the unfinished share,
    a black tank on the rest.
  - **House lanes:** kothis (`kothi`), bungalows of one or two storeys behind a boundary wall with its piers and iron
    gate: a porch on columns, a balcony over it, windows under chhajjas, a flat roof with its tank.
  - **Street life:** autos (`tuktuks`, the registry's tuk-tuk in green and yellow) on the aprons, scooters, and cows
    (`beasts: { key: 'ox' }`, the historic miniatures' pale ox) standing in the lanes.
  - **Sacred piece:** a Hindu temple (`mandir`) on its jagati behind a torana: a stepped kund on its plaza, a mandapa
    of pillars under stepped courses, the sanctum's curving shikhara with four smaller towers round it, the ribbed
    amalaka and gold kalasha on its crown, a saffron flag; banyans round it.

## North Africa

- **Morocco** (`region: 'morocco'`, a medina: no wires overhead, `unfinished` rebar on some newer blocks, its fields dry):
  - **Old street:** riads (`riad`) of two or three storeys built to the lane, blank but for one carved door in a
    horseshoe arch in its stone frame under a pent of green tile, and a few small windows high behind iron; a darker
    wash at the wall's foot; a roof terrace behind its parapet, open over its court, a timber screen or a satellite
    dish on some. Their rows keep derbs a shoulder wide (`roji`).
  - **Souk shops** (`hanout`, where a street ends and on the rebuilt share): a cell every three metres on its raised
    stone sill, its shutters folded back on its goods (stacked and hung by its door) or shut, a reed shade on its posts
    out over the lane (`shades`, the region's share).
  - **Rebuilt and new lots:** blocks of flats (`immeuble`) of four and five storeys: shops behind rolling shutters under
    their signs, windows between painted shutters, balconies, satellite dishes on the roof, rebar on the unfinished
    share.
  - **House lanes:** walled houses (`dar`) behind a wall washed their colour, an iron gate under a pent of green tile,
    bougainvillea over the wall.
  - **Street life:** donkeys standing in the lanes (`beasts: { key: 'donkey' }`, the historic miniatures'), scooters,
    and petit taxis (`taxis`, the registry's supermini in its town's livery) waiting at the gutters of its streets,
    never in the old town's lanes; date palms, dry fields and groves round it.
  - **Sacred piece:** a mosque of the Maghreb (`jamaa`): its sahn walled behind a gate in a horseshoe arch under green
    tile, arcades down its sides, a fountain at its middle; its prayer hall behind, its horseshoe doors onto the court,
    its naves under parallel green-tiled ridges with their gables to the court; its square minaret at the sahn's corner,
    carved panels of lattice over a band of tile, merlons, its lantern under a little green dome and three golden balls.
- **Egypt** (`region: 'egypt'`, the old city of a Cairo and the informal city round it: wires in loose bundles, half its
  blocks `unfinished`, its fields the Nile's green):
  - **Old street:** houses (`bayt`) of three or four storeys built to the lane, their ground storey of ablaq (courses of
    pale and red stone) with a door in a pointed arch and a shop's opening on some; plaster washed sand or ochre over it,
    a mashrabiya of turned timber out over the lane on its corbels on each storey, small shuttered windows; a terrace
    roof, a wind catcher (a malqaf) on some, a satellite dish on others. Their rows keep lanes a shoulder wide (`roji`).
  - **Souk shops** (`hanout`) where a street ends, under reed shades on a share.
  - **Rebuilt lots and house lanes:** blocks of the informal city (`imara`) of five to nine storeys on their aprons: a
    concrete frame (its columns and slabs grey) with red brick laid bare between them (rendered sand on a share), small
    dark windows, balconies on some storeys, shops behind rolling shutters; satellite dishes on every roof, a dovecote
    on some, and on the unfinished share its columns standing on past its roof with their rebar. Walled houses (`dar`)
    end its house lanes.
  - **Street life:** tuk-tuks in red on the blocks' aprons (the registry's), donkeys in its lanes, scooters, and
    microbuses (`microbuses`: the city trucks' one-box microvan, the angkot's body, in white) at its streets' gutters,
    never in its lanes; date palms round it.
  - **Sacred piece:** a Mamluk mosque (`mamluk`): its front of ablaq with cresting along its top, its tall portal recessed
    under its pointed hood, its windows paired in pointed arches; its founder's tomb at its front corner under a carved
    stone dome on its drum; its minaret of tiers at its other corner (square, octagonal, round, a balcony between each,
    a pavilion of columns under its bulb); a sabil on its forecourt.

## South-East Asia (Malaysia, the Philippines, Indonesia)

- **Malaysia** (`region: 'malaysia'`, `modern` 0.45):
  - **Old street:** Straits shophouses (`straits`): two storeys over their five-foot way between plastered piers, a
    pastel front between white pilasters, tall windows between louvred timber shutters, the frieze's vents under the
    cornice, a clay-tile roof along the street.
  - **Rebuilt and new lots:** concrete shoplots (`shoplot`) of two to four storeys over their covered walk, a great
    signboard across the first storey, banded windows, air conditioners, a tank on some roofs.
  - **House lanes:** terrace link houses (`teres`): two storeys behind a car porch, grilled doors and windows, a low wall
    and steel gate, clay tile running along the row.
  - **Lanes:** deep open monsoon drains (`lane.gutter` 0.55 m, `drop` 0.6 m); the modern streets keep their lines.
  - **Sacred piece:** a mosque (`masjid`) behind its paved forecourt and ablution fountain: a portico of pointed arches,
    white walls, a great dome over its drum and little domes at its corners (`domeAt`), a minaret at its corner with
    its balcony and its cap. Coconut groves round the town.
- **The Philippines** (`region: 'philippines'`, `modern` 0.5), a developing town (`lines: false`, wires in tangles,
  stalls, `unfinished`):
  - **Old street:** stone-and-timber houses (`bahaynabato`): a stone lower storey with its great door and grilled
    windows, a timber upper storey overhanging the lane on brackets, sliding capiz windows over ventanillas, a hipped
    clay-tile roof (`hipRoof`).
  - **Rebuilt and new lots:** hollow-block row houses (`pinoy`) on their aprons: painted bright, bare block at their
    sides, windows behind grilles, a sari-sari store's grilled window and counter on some, tarpaulin banners, corrugated
    roofs in red, green or blue; vacant lots among them.
  - **House lanes:** concrete bungalows (`bungalow`) behind a painted wall and a steel gate, under a hipped corrugated
    roof.
  - **Street life:** tricycles on the aprons (`tricycles`) and jeepneys parked along the lanes on the side they drive
    (`jeepneys`), the registry's tricycle taxi and jeepney, each one tinted model.
  - **Sacred piece:** a Spanish-colonial church (`iglesia`) on the town's plaza: its stone front stepping up between
    pilasters to a pediment and a cross, an arched door and choir window, the nave on its buttresses under corrugated
    sheet, a bell tower of tiers beside it, a monument and acacias on the plaza.
- **Indonesia** (`region: 'indonesia'`, `modern` 0.45), a Javanese town (`lines: false`, wires in bundles, warung carts
  on the aprons):
  - **Old street:** kampung houses (`kampung`) on their aprons: one or two storeys of painted plaster, a teras under a
    lean-to of genteng on two posts, a low wall along the gang lined with potted plants, grilled windows, a terracotta
    roof with its ridge along the lane or its gable to it.
  - **Gangs:** the kampung row is cut by narrow alleys back to the fields. A lot type's `roji` keeps them in its rows,
    as the townhouse's do; a row of a type without it is uncut.
  - **Rebuilt and new lots:** ruko (`ruko`) of three or four storeys behind their parking aprons: a folding steel gate,
    folded back on some over the dark shop, a signboard across the first storey, grilled upper windows, an air
    conditioner and a balcony on some, a flat roof with its plastic water tank, or a gable of genteng.
  - **House lanes:** walled houses of a perumahan (`rumah`): a teras on two columns on the side the car leaves clear, a
    hip roof of genteng, a tall fence of steel bars on a low wall and a sliding gate across the carport.
  - **Street life:** motorbikes on every apron and angkot parked along the lanes on the left, as they drive
    (`angkots`), the registry's angkot, each one tinted its route's colour.
  - **Sacred piece:** a Javanese mosque (`tajug`): a square prayer hall under three pyramidal tiers of shingle, each
    tier's clerestory rising out of the one below with its vents, a mustaka at the crown; a serambi of timber columns
    under its own hipped roof before it, its bedug drum hung in a corner; a brick tower like Kudus's under its own little
    pyramid; a pool on the forecourt; banyans round it.

## Contemporary

A machi is a town as it stands now, not a museum.

- **Modern infill.** `modern` (0 to 1; the region's, Japan's 0.25) is the share of a townhouse piece's lots rebuilt as
  contemporary ones, each by its own dice, so the lots it leaves are the preserved district's own.
  - A **shop building** (`tenpo`): two to four storeys built to the lane. Its shopfront is glazed behind a roller
    shutter's box under a sign band, some carry a blade sign, its storeys are tile-clad with aluminium windows and some
    with a balcony and its air conditioner, and its flat roof stands behind a parapet. It keeps the street's wall.
  - A **coin car park** where the lot is wide enough: stall lines, wheel stops, a pay machine, its `P` sign and a
    vending machine. It is a gap in the wall.
  - `modern: 0` is a preserved district (a Tsumago). Past about half, the car parks open the street enough for
    `built-up` to advise.
- **A modern street** (`M`). An asphalt lane between white edge lines and concrete gutters, its rows drawn from the
  region's mix:
  - shop buildings;
  - an apartment block (`apato`): two storeys of siding, its doors along an open gallery up an outside stair;
  - a mansion block (four to six storeys, balconies behind frosted panels, its residents' parking behind);
  - coin car parks;
  - where the street ends, a convenience store (`konbini`) with its car park, vending machines and pole sign, its
    colours its own and no brand.
- **Street furniture.** The house lanes are asphalt too. Curve mirrors stand on a contemporary junction's inner
  corners, none in a preserved district.

## Materials and light

- **Materials.** Every surface the builders speak is a dressed tile laid over the face's own paint (`textureLit`), its
  tile light and neutral so each building keeps its colour:
  - board-formed concrete with its tie holes and its weathering on the bare walls;
  - a weathered render on the painted fronts, the ochre walls and the temple walls;
  - small square tiles on Taiwan's and China's tiled fronts and on the arcade piers;
  - lap siding, corrugated sheet on roofs and walls, and concrete block;
  - coursed stone on platforms and bases, and rubble on the stone faces under the lots;
  - boards on the gates and doors, and gravel and moss in the gardens;
  - the roofs' tiles, the timber, the plaster, the lanes, the paving, the brick and the asphalt, as before.
- **Light, painted render** (gen-6):
  - Every face turned down (a soffit, an arcade's ceiling, the shade under a villa, a slab's underside) keeps `UNDER`
    of its light, the sky shut off it. Every box standing off the ground has its underside.
  - Every corner is tested against the buildings toward the sun (`era/sun.js` `makeSunShadow`). One the sun cannot
    reach keeps only the ambient share of what its turn gave it, so a face already turned from the sun is never shaded
    twice.
  - The ground the shadows fall on is laid in cells for them: the lots' in 2.5 m cells, a precinct's in 4 m, a lane's
    middle in three strips.
  - None of it at night.
- **Light, form render** (gen-7, the page's `formBuildings`): the town is baked whole, as the geotown bakes its own: its
  sun and its shadows (`form/sun-light.js` `sunLitFaces`), its glass glazed (`form/town-gloss.js`), what glows (signs,
  lanterns, a lit vending front) kept as drawn.

## Principles

Each is a layer of the design or a law (`machi/laws.js`, advice that never refuses).

1. **The building holds its lot.** Open ground lies inside it (a pocket court, a garden behind the back wing) or to its
   sun, never as a yard between the house and the lane, never a lawn behind it. Law `open-within`.
2. **Frontage is dear, depth cheap.** A townhouse's lot on the trading street is 4.5 to 7.5 m wide and 20 m and more
   deep. Law `frontage`.
3. **The lane is shared.** No kerb and no walk: a stone gutter at each edge, the houses built to it. Law `lane-shared`.
4. **The edge is a wall.** The building's own face to the lane; an earthen wall or a bamboo fence at its back; a block
   wall round a free-standing house. Law `built-up` (the townhouses hold their rows, the ends' houses apart).
5. **The sun orients a free-standing house.** Its garden lies to its south whichever way its lane runs: behind it, before
   it, or to its side with the body turned narrow to the north. Law `sun-side`.
6. **The sacred is woven in.** A shrine closes a lane. Law `sacred-in-reach`.
7. **The town meets its fields abruptly.** Paddies, each level within its bunds and terraced on the land, from the last
   lot's back wall; a bamboo grove at the band's far corners. Laws `field-edge` and `clear`.
8. **The roofscape is the identity.** Grey tile, a pent roof (hisashi) between the storeys run on from house to house,
   dark timber; plaster on the storehouses and a share of the upper fronts only (the region's `plaster`).
9. **No lawn anywhere.** The soft ground is courts, gardens, a precinct, paddies, bunds and groves. Law `no-lawn`.
10. **One town.** Its pieces are joined, every shrine reached. Law `joined`.

## Code

- `machi/plan.js` holds the rows:
  - **Pieces** (`BLOCKS`, with `PIECE_LETTERS`).
  - **Lots** (`LOTS`): `machiya` (townhouse) and `ie` (free-standing house).
  - **Surfaces** (`SURFACES`): every square metre of the ledger is one of these.
  - **Regions** (`REGIONS`): each region's section, rails, paints, plaster share, trees and fleet. Today `japan`.
- `machi/design.js` lays the map:
  - the layout, its joins and the lanes' rects;
  - the rows round the corners and their lots, each with its own plan;
  - the shrines in their own frames;
  - the paddies, the band, the ports, the levels (`geotownLand`, shared with the geotown) and the ledger.
- `machi/laws.js` holds the principles as laws. `machi/rects.js` holds the rect arithmetic.
- `machi/build.js` builds each building in its lot's frame as faces (the contemporary lots: `tenpoOf`, `parkingOf`,
  `apatoOf`, `mansionOf`, `konbiniOf`, with `vendingAt` and `mirrorAt`):
  - roofs: `gableRoof` (kirizuma), `irimoyaRoof` (hip-and-gable), `pentRoof` (hisashi);
  - fronts: `lattice` (koshi), `inuyarai`, `mushiko`, `noren`, `lantern`;
  - buildings: the townhouse, the storehouse, the free-standing house and the shrine's hall;
  - small pieces: `toriiOf` (in its own frame), the stone lantern and the concrete pole;
  - Taiwan's: `qilouOf`, `toutiancuoOf`, `bieshuOf` and `templeOf` (with `curvedRoof`, `skirtRoof` and `beam`);
  - Korea's: `hanokOf`, `villaOf`, `dandokOf`, `sanggaOf` and `sachalOf`;
  - China's: `siheyuanOf`, `zijianOf`, `nongfangOf` and `siOf`;
  - Thailand's and Vietnam's: `oldRowOf` and `tubeOf` (each styled `'thai'` or `'viet'`), `ruanyokOf`, `nhavuonOf`,
    `vacantOf`, `stallAt`, `watOf` and `chuaOf`;
  - Malaysia's and the Philippines': `straitsOf`, `shoplotOf`, `teresOf`, `bahaynabatoOf`, `pinoyOf`, `bungalowOf`,
    `masjidOf` and `iglesiaOf` (with `hipRoof` and `domeAt`);
  - Indonesia's: `kampungOf`, `rukoOf`, `rumahOf` and `tajugOf`;
  - India's: `haveliOf`, `dukaanOf`, `kothiOf` and `mandirOf` (with `chhajjaAt`, `jharokhaAt`, `chhatriAt` and
    `shikharaAt`);
  - Morocco's: `riadOf`, `hanoutOf`, `immeubleOf`, `darOf` and `jamaaOf` (with `horseshoeAt`, `tilePentAt` and
    `dishAt`);
  - Egypt's: `baytOf`, `imaraOf` and `mamlukOf` (with `ablaqAt`, `mashrabiyaAt` and `dovecoteAt`).
- Its vehicles are the vehicle registry's (geotown/cars.js `carModel`): the cycle shelf's scooter (drawn coarse, parked
  by the hundred), tuk-tuk and tricycle taxi, the city trucks' jeepney and angkot (Egypt's microbus is the angkot's body), the family cars' supermini
  as a petit taxi. Its beasts are the historic miniatures' (`beasts`: a region's kind and its share of a lane's spots).
- `machi/scene.js` stands the map on the cube's land and returns the geotown's payload. Its answer's `geotown` carries
  `plan: 'machi'`, the layout, the pieces and their joins, the ports, the counts, the ledger and the laws.

## What is next

- Cities: a river through a metro (Seoul's Han, Bangkok's Chao Phraya), elevated expressways and rail over its
  arterials, the locale's own temple in the city (the machi's sacred buildings) in place of the library's, the local
  fleets (scooters, tuk-tuks, jeepneys) in its traffic.

- Pieces:
  - a residential `machi` superblock: free-standing houses and small apartments on a bent web of roji, block walls,
    curve mirrors, a vending machine, a corner konbini;
  - a covered shotengai.
- Lot types from other regions, as rows:
  - courtyard lots (siheyuan, hanok), with curved eaves lifted from the landmark builders;
  - the Hội An tube house and the canal town.
