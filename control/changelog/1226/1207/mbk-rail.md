### Mech Battle Kai: the Mobile Suit Arena made a modern mojulo game

Planned on this branch; nothing is built yet, and each line is rewritten as it lands.

- **The rail's starter.** The `mech-battle-kai` rail gets its own game: mobile-suit matches (solo duel, team battle,
  free for all, practice) on the controllable world's suits, match modes and AI, each map minted once with every mode
  laid over it by `mapRef`.
- **The modern shell.** The arena shell gives way to the play shell on mana-ui: a match is a turn (mode, map, suit and
  difficulty picked, then the load, the fight, pause and the results), with a HUD and a touch pad.
- **Three arenas.** The old game's space station in an asteroid field, and two new ones made from the battlefield land
  built for Mech Battle Kai: proposed, a sandstone gorge and a smelter hall.
- **The suits and the camera kept.** The old game's suits come back as they were, followed by its chase camera at its
  own numbers, with its lock-on.
- **New light and sound.** Each arena gets a look (its grade, bloom, air and fires), with the suits lit by the cast rig.
  Each suit is heard by its weight, drive and arms from the suit kit, and space is heard airless.
