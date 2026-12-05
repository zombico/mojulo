### Steel Serpents' spotter: a fast reaction in bullet time when a guard sees you up close

- **The reflex** (`worlds/controllable/alarm.js` `rule.alarm.reflex: { near?: 6, hold?: 3 }`): a guard that glimpses the
  intruder within `near` metres while the garrison is calm raises nothing yet. The world clock's `spotted` moment fires
  (world-clock.js: the world near still, the camera and the player's hands on real time) and the player has `hold` real
  seconds to put that guard down: a dart, a takedown, the fists. Down in time, nothing is raised and the clock eases back
  (`alarm:reflex-cut`); the seconds out, the guard saw the intruder plainly: THREAT DETECTED and its call begun at once.
  The window is timed on the clock's own real seconds. The bus hears `alarm:reflex` as it opens. Absent, an alarm is as
  it was.
- **A stealth level's reflex** (`levels.<id>.infiltration.alarm.reflex: true | { near?, hold? }`): its guards carry it,
  and the level lays the reflex's moment on its world clock beside the game's own (`infiltration-level.js` `REFLEX_MOMENT`:
  0.15 of real speed for the window, cold and drained, the edges closing in, the channels split) and the alarm's sting on
  its sound sheet as the window opens. Not a preset a game names in its own `tempo`: only the alarm fires it.
- **Shown** (`alarm-view.js`): SPOTTED in a cold white at the top, its bar draining over the window, the seconds left to
  put him down, a pale edge, and a mark over the guard who saw you.
- **Steel Serpents**: every chapter with guards turns the reflex on.
- A geocube level carries the world clock (`tempo` among the geocube kind's keys): a stealth level laid on a site, the
  cliff yard's, slows for its reflex as a building's does.
