### Asian metros: a geocity card for each of the machi's locales

- **A metro card per locale** (`geocity/metro.js`, its id the machi region's: `japan`, `taiwan`, `korea`, `china`,
  `thailand`, `vietnam`, `malaysia`, `philippines`). Each sets an Asian city's grain over the same procedure:
  - arterials closer together, so a neighbourhood is a few hundred metres across rather than a kilometre;
  - its locale's heights by ring, little lawn, few parks;
  - its own faiths, each in the library variant it is built in (`civic.variants`, new): pagodas, a stupa, the
    nusantara mosque, the basilica;
  - its own city flavour.
- **Machi neighbourhoods.** A card's `machi` (`{ region, share, pieces? }`, new) gives a share of its frame's and
  outskirts' neighbourhoods to the region's machi, each on its own dice (`geocity/towns.js` `machiTowns`):
  - never a park, never one its industry would take, never one the recipe composes itself; `machi: false` lays none;
  - each machi is fitted to fill its neighbourhood, every piece a lane's by its ring's weights, a shrine or a temple at
    its middle, the strip it leaves paved;
  - drawn in full where an evocation centres on it, otherwise as massing (its buildings as concrete boxes, its
    apartment blocks taller).
- **The urban machi** (`urban: true`, new). A machi laid as a city's neighbourhood rather than a town in its fields:
  - no band of paddies round it, and its edge lanes open outward to meet the city's streets;
  - what its rows leave is a back lot (a coin car park, a kitchen garden, scrub), never paddy;
  - it may run to more pieces a side than a town.
- **The apartment estate** (`estate`, a frame and outskirts segment, new; `geocity/estate.js`): rows of slabs or point
  towers facing south, each row its sunlight apart from the next, parking along their north faces, a play court
  between. It stands for the danji, the xiaoqu, the danchi and the condominium blocks. A card's `estate` sets its
  forms, its storeys' rail and its sun.
- **City flavours for the locales** (`city/city-flavors.js`): Seoul, Taipei, Shanghai, Bangkok, Hanoi, Manila and
  Kuala Lumpur, each with its skins, signs, balconies, rooftop tanks and green, and their perimeter blocks in pale tile
  rather than brick. Bangkok and Kuala Lumpur drive on the left. Their cities' and countries' names now read as them
  (`Manila` as Manila, no longer the South-East Asian flavour).
- **Fixes on the way:**
  - a geotown composed into a metro whose outskirts pattern lacks the ring's streetscape takes the pattern's own,
    rather than refusing;
  - the `parks` and `soft` laws leave a neighbourhood given to the geotown to its own laws.
