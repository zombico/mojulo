### X2-A78: the mobile refinery and its fortress mode

- Warlords of Mars's fourth chapter, X2-A78 (gameworld/warlords-campaign.js): Rock Hydra's own prospect, the rock the patrol was
  running a line to. It opens on a real briefing: the rock, the mobile refinery the scouts saw and the formations they
  reported (a drone picket, a spider-bot screen, a Jackal pack), never its guns. Capture it: clear the picket and the
  escort, close on it, and it goes into fortress mode; knock out its guns, then its power cells, and hold it while the
  boarding crew goes in, a strafing flight called in. It pays $120,000.
- Bloomquarry's scene gains the breakers on the Rose's rock, the clue (the patrol's trajectory run back to X2-A78) and
  the rearm; Quattro sends the pilot to the holo table.
- A fortress (gameworld/frame-goal.js `operation.fortress`, FORTRESS): a mobile refinery parked on the field, its guns
  and its power cells two part groups (`<id>-guns`, `<id>-cells`) asleep till the task it `wakes` with, when its shell
  rises round it; each part shielded till the task that downs it begins. Its bar the sum of its parts' (the ship's
  carriage at no height); its cells all down, it powers down. A ship's and a fortress's parts are named by a host and
  an each (the ship's ids as they were).
- Its cards (groundforce/index.js): the refinery, its fortress shell, a fortress gun, a power cell, their places
  (FORTRESS_GUNS, FORTRESS_CELLS); the briefing reads the cells as the refinery and the guns as heavy guns, their minis a
  tank and a turret (campaign/holo-minis.js).
- The `prospect` field form (assault-frame/field.js, geocubes.js `x2-a78`): a belt crag's spurs on its own seed.
