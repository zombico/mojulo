### Galaxy Boy & Astro Girl: the game, its character select and its first level

- The Galaxy Boy rail's co-star pick is a CHARACTER SELECT: "Choose your hero" (who goes into the level), asked as the
  game starts and before each level after, Galaxy Boy (the arm cannon) or Astro Girl (the saber)
  (`platformer-game.js` `setup.picks`).
- Fixed: a saber drawn only to cut stayed out at rest on a STORED hero (a game's adopted hero or co-star, a figure by
  `heroRef`): its held corners are marked from the stored recipe's bare twin as an inline hero's are (`world-scene.js`
  `heldM`), so Astro Girl's saber shows only through a cut in the game too.
- The CHARACTER SELECT shows the heroes: Galaxy Boy's picture on the left, Astro Girl's on the right (a pick option's
  `art`, game/turn.js: a sketch's ref drawn as its portrait, or an image's address; `art: 'hero'` and `'costar'` name the
  world's own, the runner giving them the refs they stand as, setup.js `setupArt`). Options that each have a picture are
  laid side by side as faces (mana-ui's pick screen; its `portrait` takes a `src`); export_game bakes each sketch's still
  to `assets/portraits/<ref>.png` (`pickArt`), the served game shows the server's still.
- Then THE POWER: "Choose your power", Regular or Full Power (where either hero has a full power form). Full Power stands
  the picked hero in its full power form (`hero-full`, `costar-full`, side-map/level.js): its look the full form's
  (`herobotSpec(id, { full: true })`, her red galaxy), its play every power the game would hand out (Galaxy Gear's parts
  it wears; a saber's every Star Saber ability). The page takes the FORM of the pilot another pick names
  (`<pilot>-<pick>` where the level stands one).
- The first level is called DEMO LEVEL on its screens (the rail's side map's name).
- NO STOMP on the side map: its foes are never stomped. Landing on one hurts as running into one does, and every one of
  them hurts to touch (a turret too); the hit KNOCKS the hero back along the lane and lifts it (`SIDE_KNOCK`; a pilot's
  own `stomp.knock` and `stomp.hop`, worlds/controllable/foe.js, else the default's). The metroidvania boxes keep theirs.
- Its foes carry no target rim: the cel bodies' own light alone.
- The DASH'S DUST on the ground, never over the body: its puffs at the floor a little behind the body from the eye, so the
  body is drawn over them, hanging low (rising little, swelling less).
- The Galaxy Boy rail's side-scroller level is scored DRIVE, the club's acid techno (127 BPM or so), where its place alone
  asked for lo-fi (`music.cues['level:<id>']`); its fights still rave and its boss peak.
- The LEVEL'S SOUND starts on a host that delegates no autoplay (a claude.ai artifact's frame, a phone's browser): the
  level unlocks it on a press anywhere on its page (a touch pad's over the world too, scene/channels/audio.js), and the play
  shell, whose page the player's keys and taps land on, calls the level's `__mojAudioUnlock` inside its own gesture, sound on.
- Fixed: a level played in the play shell had no keys until it was clicked (a hero picked on the keys walked nowhere, and
  the level heard no key press to start its sound by). The shell gives the level's frame the focus as it is shown and as
  its pause closes, takes it back for the pause's menu, and keeps it for its own screens (`play-shell.js` focusLevel).
- THE GAME'S SOUND IN ONE CONTEXT, the play shell's: started and resumed inside the player's own presses, which land on the
  shell's page, where a host's frame (a claude.ai artifact's) lets sound start only in one. The screens' score and the
  stingers play in it as buffers, not audio elements; a level of the shell's own page plays through it too, its engines out
  through its own channel (`__mojAudio.bus()`), cut as the level ends (scene/channels/audio.js `__beatsShared`); a page
  alone keeps a context of its own.
  The context is kept awake: a host may start it suspended, or suspend it, outside any press; sound on, the shell wakes
  it on the second (a resume outside a press sticks once the page has been pressed) and as the page is shown again.
- A LEVEL OF ANOTHER ORIGIN (a host whose page is sandboxed apart from its frames, a shared claude.ai artifact's) has its
  sound and its keys too: the shell loads the level's page into its frame as its document (srcdoc, its address its
  `<base>`), the level its own page where the host allows it; and where even that is another origin, the player's first
  press during the level gives the level the keys inside that gesture (a host refuses a focus given outside one), so its
  own presses start its own sound. Locally under a sandbox with no same origin: the level's score running after the
  first key, the hero moving.
