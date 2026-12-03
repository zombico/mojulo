### A metro's landmarks, and Monas

- **`landmarks`** (`geocity/metro.js`, opt-in on any card): the landmark library's own, each standing on a core square
  in place of its kiosk and planting, built by the library at its real size.
  - Each takes the square nearest the seat that seats it largest.
  - One no square holds at its real size gets a site of its own in the core neighbourhood nearest the seat that does,
    its streets laid round it as round a park (`blocks.js`).
  - The readout's `landmarks` gives each one's block and its scale. The skyline draws them with the tall buildings.
- **Monas** (`landmark: 'monas'`, `landmarks/monas.js`): Jakarta's national monument, 132 m. Its white obelisk stands
  on the cawan, a square cup flaring out above its terrace, and carries the deck's smaller cup under the gold flame of
  independence. One builder for every city, its metro bytes the same everywhere.
- The Asian cards name theirs: Jakarta stands Monas, Kuala Lumpur the Petronas Towers on a site of their own, Manila the
  Rizal Monument. A card without `landmarks` is laid as before.
