### Philosopher's Stone HD: a high-fidelity match-3 rail

The Philosopher's Stone match-3 is lifted from its pixel page onto a World page: the same reducer is the referee, and
each reagent is a faceted mineral under the live crystal shader, on a lit slab. It has a rail of its own among the game
types, at a pixel size (the cabinet and its saga) and a quick size (the board in full light). Light past white, juice, the
laboratory room and the saga's map on the World page are still to come; entries land here as they are built.

- **Four minerals join the crystal library** (`polygonizer/crystal-optics.js`): citrine (quartz, iron-yellow), emerald
  and aquamarine (beryl, the new hexagonal `6/mmm` point group in `rock-minerals.js`), and cinnabar (trigonal, index
  near 3). Each has its own dispersion, its absorption bands for o and e, and its natural habit (beryl's six-sided
  prism, cinnabar's rhomb).
- **Match-3 sets** (`match3/sets.js`): `alchemy` (the default; the old game's six reagents read as minerals) and
  `jeweller`, or a set written out stone by stone (`{ gem, cut?, pose?, glow? }`). Each reagent keeps its own habit
  under `cut: 'natural'`, so shape alone tells the stones apart.
- **The board on a World page** (`match3/match3-stage.js`, `match3.client.js`, the `match3` scene channel). A stage
  manifest carries `match3: { mode, level?, saga?, reach?, seed?, set, kit }`.
  - Modes: a saga level (its goal in its moves, up to three stars), the timed trial to a level, or free play.
  - Each stone kind is one instanced mesh under the crystal patch, which is now shared (`cryPatchSource` in
    `scene/channels/crystal.js`; the crystal channel's bytes are unchanged).
  - Beats are drawn as the core plays them: a swap, its pops, the falls and a reshuffle. Line and area specials glow
    and carry their marks.
  - Played by tap and drag, the arrows, Space and Enter, under a score, moves and stars HUD.
  - Hosted in the play shell like any arena: ready, init, and an outcome envelope that names the contract version.
  - A stone rests at its own turn and turns only while it moves (a quarter turn a swap, a little a cell it falls); the
    camera and the pick hold still, so a board at rest draws the same frame after frame.
  - The beats keep the pixel cabinet's tuning (`pixelizer/philosophers-stone-shell.js`): a 200 ms swap slide and a beat
    after it, a 300 ms pop, and every fall in the same 380 ms on its curve, landing with a little bounce. The board's
    clock is the page's frame clock read in milliseconds, a frame's step held to a tenth of a second, so a beat and
    the trial's fire run in real seconds at any frame rate (pinned by a live test that stamps each frame a sixtieth
    of a second). Only a stone that moves is animated: a swapped one turns about its c axis (a half turn) and tumbles
    across its path, upright again as it lands; a falling one drops square and, once down, rocks on its seat, each rock
    smaller, and settles. The rest of the board holds still.
  - `menu: true` (standalone): a title menu of the three modes, the saga, free play and the Alchemist's Trial as the
    pixel cabinet plays it (against the clock until the fire goes out; the fire burns as a gauge under the goal and, as
    the cabinet's clock does, is unlit until the player's first touch and held while a chain plays; its flame burns in the
    cabinet's three stages, hale above half, waning to a quarter, dying below it). Each run a move dissolves
    feeds the fire, a second for the first and more down a chain, never past the level's cap (a rule the cabinet does
    not have: there only crossing the target relights it). A menu button and Esc return to it. The board's
    data carries every reagent's stone, so a saga level of six reagents after one of five (and free play) draws them all.
  - The stones are lit as in a jeweller's light box: the crystal patch takes an optional `up` that turns its studio's
    softbox (`cryPatchSource({ up })`, absent not a byte), and the board faces it behind and above the slab, so a stone
    seen face on looks through itself into the light. Citrine and sapphire carry a little glow in both sets.
  - Standalone, it plays the pixel cabinet's own sound (the theme and the foley, the beats kernel inlined), begun on the
    first press; a sound button and M mute it. Hosted, the shell owns the sound.
- **A quick goal, `match3`** (`design_game({ quick: { goal: 'match3', mode?, level?, saga?, reach?, set?, kit? } })`): one
  level, the slab as a stage, played in the shell. Its card is `gameworld-quick-match3`. A saga's level is the saga
  map's own, so it matches the pixel cabinet's.
- **The Philosopher's Stone rail** (`gameworld/rails.js`) takes the match-3 genre, the `match3` quick goal and the two
  pixel games (`philosophers-stone`, `stone-saga`) from the Puzzle rail, which keeps the boulders and the falling blocks.
  A `match3-board` routing card and a routing fixture row send a lit 3D match-3 ask to the quick goal; `arcade-board`
  and the match-3 hand-off now name it too.
- **The same stones on every CPU.** A crystal's cut, its colour and a stone's pose take their sines, cosines, arctangents
  and exponentials from `util/dmath.js` (`polygonizer/crystal-optics.js`, `match3/match3-stage.js`), where V8's Math
  rounds otherwise on arm64: the board's bytes on macOS are Linux's. On x64 dmath is V8's Math bit for bit, so no pin
  moved.
