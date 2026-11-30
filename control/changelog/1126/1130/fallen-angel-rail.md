### Fallen Angel opens in a bar: its rail's starter is a campaign

- The Fallen Angel rail lays a campaign (`gameworld/fallen-angel.js` `fallenAngelCampaign`, called by `pitch-start.js`), as
  Warlords of Mars lays Terraformers: first the Devil's Neon, then the citadel, linked, the game started in the bar. The
  bar is a tavern on the city-night cube, its rooms on the everyday bay. Its opening is one story moment written as a
  screenplay. Lucien walks in and a patron turns to him at each step. He asks the bartender after a missing girl, Grace,
  and they trade a few lines. A big man gets in his face while another comes up behind, changes into a monster and is
  thrown into the front wall. The others change around him, and Lucien answers them. The brawl, the first fight, begins
  where they stand. The rail row's first level says so, and so does the stylish card.
- A fight a scene opens (`goal.tasks[].after: '<scene id>'`, `tasks.js`): the fight begins when that scene ends, not when
  the hero walks into its ring, and its first wave is woken where it stands, so foes a scene turned people into are not
  moved. The wave gauntlet's arena takes `enter: { on: '<bus event>' }` for it (`game/wave-gauntlet.js`).
- A building's places (`levels.js` `buildingSpots`) name the way-in room by its own name (a tavern's `taproom`). Each
  named room also offers its sides, as its front faces (`taproom-back`, `-front`, `-left`, `-right`, `SIDE_IN` off the
  wall), and a story moment stands the people it puts on one in a row along that wall, facing into the room
  (`story.js`). A bartender can stand behind the bar.
- A screenplay's cross up to another actor ("Hero crosses to Barkeep.") lowered to a page's beats
  (`playscape/ui/scene-script.js` `lowerScript`) stops a pair short of them, as the actor walks it. Before, it threw on
  any cross to a person instead of a place.
