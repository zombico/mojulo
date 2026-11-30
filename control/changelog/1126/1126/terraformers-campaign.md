### Terraformers: Warlords of Mars is the rail's starter: the Survey, then the Escort

- The Warlords of Mars rail lays its campaign (`gameworld/terraformers.js` `terraformersCampaign`, offered by
  `warlords-of-mars.js` `warlordsOfMarsStart`, the producer's pitch and the sentence door alike): Terraformers: Warlords
  of Mars, Chapter 1 the Survey on a belt asteroid, Chapter 2 the Escort on the crag, the second linked from the first,
  in the game's own look (the Field theme). A fresh game minted on the rail had laid the first starter's operations on
  Mars (Landfall at Tharsis and the Hellas road); those are kept, each a field with its garage and rewards, on their own
  starter (`warlordsOperationsStart`).
- The rail's row says it (`gameworld/rails.js`): its name the game's, its first level the Survey, `terraformers` among its
  words.
- Captain Quattro's portrait travels with the campaign (`gameworld/terraformers-portraits.js`): a still, a few
  kilobytes.
- The Escort shuts its candles down for the fight: as the first wave drops, Captain Quattro has them doused for their
  safety (a plume's `douse:<who>`, `scene/channels/plume.js`: drawn back into its bell, its light and burn going with
  it; `ignite` lights it again), and the outro relights them. Its candle shots frame the candles from high in a corner,
  pulling out, where a level wide on their pads showed only their legs.
- A shot stands further off on its `far` (`playscape/ui/scenes.js`, `rules-basic.js` shot), and a corner stands high by
  an angle at any distance, where its few metres over a look point a hundred off were level. The Escort's opening pulls
  back: the Iron Rose framed from two and a half times as far, the candles from high and further out.
- The patrol ship roams (`frame-goal.js` a ship's `roam`, `rules-frame.js` frame-ship): a slow loop of that many metres
  round where it came, turned along it, its parts riding with it; its pods down, it settles where it sinks. The Escort's
  carries three guns.
- A patrol ship whose guns no task downs is beaten by its pods (`frame-goal.js` `whole`, `rules-frame.js` frame-ship):
  its bar its pods' alone, its guns armoured turrets till then; the last pod down, it is beaten whole, its guns with
  it, and sinks to be seen going down. The Escort's ship falls with its engines, its guns' task gone.
- The Escort's candle shots are held where a pull would end, standing off the pilot's line: no shot opens on a frame's
  legs.
- A briefing tells only what is known (`campaign/operation-brief.js` a briefing's `known` and `goals`): the groups it
  knows of are the only ones stood on the holo table and in its roster, its objectives in its own words; absent, a
  briefing is as it was. The Escort's is three steps: the candles, the patrol ship on the Iron Rose's six (the rest not
  made out yet), and the post.
- The full game opens on its front (`terraformers.js` TERRAFORMERS_FRONT, the light shell's title): its title and a
  start menu, nothing of a level loaded until start is picked, then the shell's loading screen and the chapters in
  order; its levels entry plays one alone, as each level's own page does. A level hosted in its game shows its
  chapter's card as it begins (`game-screens.js` `__mojChapterCard`, `game.js`), its opening being the shell's.
- A display entering letter by letter keeps each word whole (`mana-ui/kernel.js`, `css.js` `.mana-word`): a title
  that wraps breaks between its words, never inside one.
- The frames' score gains four tracks (`gameworld/frame-score.js` FRAME_TRACKS): Basalt and Overdrive, the field's
  second pair (Regolith's and Hardpoint's siblings), the Holo Table for the briefing and Bay Nine for the hangar. An
  operation names its loops (`score: { explore?, combat? }`, frame-goal.js), the Escort Basalt and Overdrive; a frame
  level with a briefing carries the Holo Table as a piece, played while its table is up and given back at the launch
  (`briefing-page.js`, the page's music by name, `scene/channels/audio.js`); a frame game's screens play Bay Nine
  (`runner.js`, its menu cue minted from the composition, `design-game.js`).
