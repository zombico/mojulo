### The held run: one run, in a fight and out of one

- **A hero row may run its hero on the held run** (`run: 'held'`, `gameworld/hero-rows.js` `rowRun`). The library's
  sprint is the run, forward and aside, at the card's sprint speed with nothing held. There is no second run to switch
  to, and no guard walk in a fight: moving in combat and out of it is one movement.
  - `playerStates` plays the library's sprint for the run and the strafe; the rule takes `runSprint`
    (`playscape/player.js`), and a sprint on the run's own clip strides as the run does (`heroGaitFit`).
  - `combatWays(G).run` is true for a held-run hero, so a level's and the practice room's combat run at the same pace.
  - The keys' legend drops "F sprint" for it (`feelKeys`, the practice room's `controls`); the dodge stays on F F.
- **Artesia runs the held run.** Her row moves from `run: 'sprint'` to `run: 'held'`: 7.5 m/s in every direction, in
  a fight and out of one.
- A row that says no `run`, or `run: 'sprint'`, is unchanged.
