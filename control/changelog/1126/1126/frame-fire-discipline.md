### Frames: no chain stagger

- A frame out of its reel stands with its bar full (rules-frame.js): before, the bar came back from nothing and only
  after a second unhit, so a foe's steady fire broke it again as the reel ended.
- The pilot's frame is steadier (assault-frame/pilot.js `PILOT_STEADY`): its bar twice as deep and refilling twice as
  fast, so foes' rounds and blows stagger it half as much.
- A foe frame fires from a magazine (`FOE_CLIP`): an automatic gun a few seconds of its fire, any other a few shots,
  then its reload (a floor for a gun with none of its own), and its mind fires in bursts. The Rhino's gatling is a
  stream no more.
