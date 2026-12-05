### Hijack City: the open world disclosed as it is earned, a hero who moves like a person, the cube's own sky and fog

- **`unlocks`, a gameworld word: the open world disclosed as it is earned.** Each beat names the errand that opens it
  and what it opens: a phone app, a job, a shop or a faction (`unlocks: [{ after: 'pickup', open: ['jobsified',
  'respray'], from: 'Vince', says: '…' }]`). As that errand pays, its contact calls with the words, and what it opens
  appears. A gated app is off the phone, a gated job is off its app and cannot be taken, and a gated shop is off the
  map. Anything no beat names is open from the start; a world without `unlocks` plays as it did.
- **The map follows the play where a level has unlocks.** A job's stops are marked while it is taken, and where it is
  taken while it is open and untaken. A faction's contact and its turf are marked once the contact opens (it was marked
  from the first frame, though it could not be joined). The shops show once they are opened.
- **Hijack City opens in beats.** It starts with Vince and TaskFu's fares. After the pick-up comes Jobsified's plain
  rounds, the respray and the gun shop; after hot goods, the forger, the licensed jobs and the emergency calls; after
  the rush, the staffing app, CityLine 311 and the movers. Its map no longer marks every walk-in shop.
- **`foot`, a gameworld word: how the hero goes on foot.** `foot: 'person'` (or its numbers one by one) gives the hero a
  jog on the key, a sprint with Shift on the sprint's own clip, and a walk with Z. It takes a few steps to reach its
  pace and a few to stop, and its turn builds instead of snapping and widens as it speeds up. The platform rule gains
  the opt-in `turnRun`, `turnAccel` and `sprintClip`; a rule without them moves as it did.
- **Hijack City's hero moves like a person.** It jogs at 3.8 m/s where it used to run at 5.5 from the first frame, and
  sprints at 6.5 with Shift. The police catch a jogging hero, and a sprinting one gets away. `hijackCityWorld({ foot:
  false })` is the arcade run.
- **Both arms swing when a person runs.** A piloted hero's jog and sprint used to carry the right arm low at its side, as
  a fighter carries a sheathed blade, with only the left arm swinging. A hero on `foot` now runs on its gait as minted,
  both arms swinging with the stride. The word is the figure's `arms: 'swing'`, which `foot` sets on the hero it pilots.
  A figure without it, and a hero with a blade in hand, run as they did.
- **Hijack City's district takes its cube's own air and sky.** Where no locale, hill city or night names an air, it no
  longer lays a thin haze of its own over the cube's fog. Seen from over the district, that haze had washed the bay into
  a wall of sky: the frame law read 85 % of a vista as sky, against 31 % under the cube's fog. At street level the two
  read alike. A locale's air (Los Angeles's smog, Miami's sea haze, San Francisco's mist) and the night's are kept.
- **`crowd: 'none'`, a district's crowd word: its pavements empty.** No person is rolled and none walks, its cast
  alone on its pavements. Hijack City walks its city's own crowd (busy in the core and the frame, quiet in the
  outskirts); `hijackCityWorld({ crowd: 'none' })` keeps its pavements to its cast.
- **On `foot`, the cast moves as the hero does.** Its people (the dockers, the police, a taken car's drivers) walk under
  their walk's pace and jog over it, each gait on its own measured stride, where they played the library's walk at
  every pace and slid at a chase's speed. Its contacts are drawn whole at the play grade, not sampled to a crowd's.
- **Every web export's title warms its first level.** While the title is up, the play shell fetches the first level's
  page and the files it loads into the browser's cache, so Start plays from the cache instead of beginning a download.
  It was only a staged title's (`front.stage`), so Hijack City downloaded its whole level after Start. The cap
  (`WARM_MAX`, 30 MB) now counts the files as they cross the wire, compressed, where it counted them raw and refused a
  level of 15 MB compressed as 60. A browser that asks to save data warms nothing.
- **An exported game's title opens its first level ahead.** `export_game` asks its shell for `preload`: the first level
  is opened behind the title, hidden, and held there (the shell's `game-hold`, `level-contract.js` `MSG_HOLD`) so it
  downloads and builds its world while the title is up, a tag in the title's corner reading `loading the game · N%`,
  then `ready`. The title's music waits for the level to be shown, so it no longer plays through a long load, and Start
  reveals the level already built and hands it the run's settings, where it began the download after Start. A browser
  that asks to save data, and a staged title (`front.stage`), open nothing ahead; a level that has not shown in 90 s is
  given up and the title plays on.
- **A level no longer holds the page while it opens.** A land's grass, its drifts and its weeds were placed over the
  whole map in one task, about 50 s of it on Hijack City's map in a test browser, so the browser offered to close the
  page ("page unresponsive"), behind the title once it opened the level ahead. The field (`form-grass.js`) now passes
  the grid's cells with no cover near them before casting their dice, the same plants (a paved city has few), and is
  placed in slices of about 40 ms, the page given back between them by a message, which a hidden tab does not slow.
  A level is not called shown (`warmWatch`) while its land is still placing it (`__formReady`, now false until the land
  has drawn), up to a minute (`GAME_WARM.landMost`), so the title's music waits for the grass too. A stage's grass drawn
  as the form render's (`stage-grass.js`) places its field the same way. And where the browser compiles shaders in
  parallel, a game's are built before its first frame, where the first frame built every one at once (`scene-three.js`
  `__mojLoop`): the world steps from the start and only its drawing waits, up to 20 s, and the level is not called
  shown until a frame is drawn. Without parallel compile (a software GL's), the loop starts as it did.
- **Hijack City grows no grass field.** Its parks, medians and lawns are the land's material alone (`hijackCityWorld({
  grass })`, false by default; `true` grows it), read as a city's new word, `grass: false` (`geocity/metro.js`, read by
  `worlds/world-scene.js`, which asks the land read for none). The groundskeeping job's long grass is its own
  (`job-stops.js`) and stays, mown as before.
- **Vince is met across the district.** The hero starts at one end of the district's widest stretch between two shops,
  and Vince stands at the shop farthest from it: about 900 m away, a kilometre's drive, where he stood a short drive
  from the evoked corner. A geocity's `start: 'far'` and an errand's `meet: 'far'` place them; `hijackCityWorld({ vince:
  'near' })` keeps the old layout.
- **The radar and the map find the way.** A played city's map draws the route to where the guide points, along its
  streets (a mana-ui map's new `route` shape kind), on the radar and on the map opened with M. The goal says how far it
  is: on a pill on the radar's bezel and after its name on the map. Past the radar's edge it is held on the rim, pointing
  the way it lies, with north marked on the rim too. You are a larger arrow with a ring pinging out from it. Only the six
  cars nearest you are marked, where every parked car in the city buried the map. The radar is larger and sits clear of
  the health strip, and a zoomed map stops at the city's edge. Markers on any map were measured by the map's own box,
  so on the radar they shrank to specks; they now take the screen's size.
- **The hero's run covers ground.** On foot the hero jogs at 4.8 m/s and sprints at 7.5, from 3.8 and 6.5
  (`HIJACK_FOOT`). Its run and sprint step by the distance their clips actually travel (a platform rule's `gaitFit:
  'run'`, measured off the packed clips by `gaitFit`'s new `sprints` option), so the feet no longer slide ahead of the
  ground. Its arms swing short: a new `arms` motion axis (tight to loose) and the `compact` vibe word on it take an
  athletic jog's arm swing from about 61° to 42°, and its sprint's from 70° to 48°.
- **The hero's trousers are tapered.** It wears streetwear with the card's wide trousers cut tapered and eased
  (`language: { bottom: … }` over the style card); the streetwear card itself is unchanged.
