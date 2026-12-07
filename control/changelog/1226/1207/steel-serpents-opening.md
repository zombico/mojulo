### Steel Serpents' opening: the game starts on the boat in the dock, briefed in a cinematic

- Hidden Jericho no longer opens with the supply boat at sea, a chapter of walking with nothing to meet. The game starts
  in the hangar dock, on the boat already tied up in the sea pen, and its opening is the mission's briefing: a cinematic
  of the ship in the covered pen and the guards on the head quay, then Chandler and Coral going over the mission (test
  the base's security, non-lethal, the keycard from the package and Krait's orders for the three research terminals,
  the cliff stair to reach unseen). The radio call that said the same after it is gone, and the chapter's lessons begin
  on its first task.
- The game is called Steel Serpents (its title cards, its shell and its credits; its id, which seeds its levels and its
  score, is kept).
- The briefing is short, a radio call as the arrival's cinematic ends (the game held, the two on the line: Coral in,
  Chandler's word, through unseen and nobody hurt), and the rest is said as it is played:
  the hangar dock's radio lines over the play, never holding it (the stair, how a guard sees, the crouch, the dart and
  the takedown, the reflex, the alarm's turns), and the keycard's orders from Krait at the card reader.
- The score: subtle and military, with little bass. A light cast (viola under it, clarinet and soft horn leading,
  violin pads; no contrabass, harp or celesta), the stealth chapters and the menu on the dark, drumless `tension`, the
  walker bay on a minor march with an orchestral snare.
- A ship's rails are never climbed nor gone over: a collider may say `climb: false` (the world keeps it, core.js), and
  the free run never carries a body over it nor up it (free-run.js); a ship's deck rails and its gangway's are marked so.
- A gangway's foot is kept clear: a built stage's dressing leaves out what stands where a moored ship's gangway comes down
  onto the quay (infiltration-level.js `LANDING`), and the supply ship's brow is forward of its sea boat and davit, the
  deck inboard of it open. The hangar dock's deck drops the old boat chapter's pipe run and crate line.
- A built stage lays no ambience bed (its night or weather is outside): the stealth chapters' crickets and owl are gone,
  the cliff yard keeps its rain.
- A score's `loudness` (the LUFS its render is normalized to; a cue's, or the music direction's for every cue): Steel
  Serpents' score at -25, 5 dB under the stock, its chapters and menu on the shocks and phrygian of `betrayal`.
- Steel Serpents' radio teaches the dart's aim: the right mouse held, then the click.
- The infiltration yard's fists stun 3 a point they hurt (`knockout: { melee: 3 }`): a jab alone staggers a guard, a
  whole one-two-hook knocks it out (at 30 a point, the default for a jab's 1, the yard's jab of 8 knocked out alone).
- A sleeper struck or darted again is not hurt (knockout.js): a body asleep is no more than asleep, beaten or not; a
  gun's round still kills it.
- A level played in its game's shell says its opening is gone once its chapter's card has faded (game-screens.js
  `__mojChapterCard`, game.js): its radio calls come, as they do played alone. In the shell the opening stayed `null`
  and every call waited on it, so Steel Serpents' briefing never came and its first task never ended.
- A line up or down through a floor is cut (core.js `landT`): a storey's, a deck's, a raised block's. A guard below
  no longer shoots through the floor at a body on it; stood at its edge, it is seen.
- A mind holds its fire while its gun is in or past the wall it stands at (mind.js): the line from its body to its
  muzzle is the shot's too.
- Steel Serpents' hangar dock loses the guard at the hallway's door.
- The calm clear line (a follow camera's `clear: 'rise'`): where a wall would pull the eye in, it only rises over the
  body, never swings beside it, eases onto a line at half the rate and takes another only when much clearer. The
  infiltration yard's camera is the calm one, so a body run along a wall is not swung round.
- Steel Serpents starts with Coral on the stern facing east, across the pen to the quay the gangway lands on, rather than at the deckhouse wall: facing south (the sea gate) put the camera in the deckhouse behind him and looked straight down.
- The follow camera comes in off a body that stands still (an entity whose rule is `static`: a moored ship, a parked
  car), as off a wall: it passed through every body, so a hero by a ship's deckhouse had the eye inside it.
- A building's hall shut off from the building (`ground.building.shut: true`, the program's `shut` on a use with an
  annex): no doorway from its corridor, its own ways out its only ones, so a level played in the hall never walks into
  the offices behind its wall. Absent, the plan is as it was.
- A moored ship's `gangway` takes a list of two, one over each side: each put over at its brow, the rail opened for each,
  the quay kept clear at each one's foot. One alone is laid as it was.
- Steel Serpents' hangar dock ends at its door: the pen walled off from the offices behind it, a gangway over each side
  of the ship so either quay is a way to the west wall's door, and the head quay no longer a stop on the way. The
  backup comes from the head quay; Chandler's lines point at the door on the west quay.
- Steel Serpents' cliff yard overcast rather than raining (its ground still wet): a try at the jitter seen there.
- A played geocube level with a trail no longer has the trail's stand-in walking it (local-meru/dummy.js), as a played
  town already had not. The dummy's `follow` moved the camera by the dummy's step every frame on top of the level's
  own camera, so whenever a frame ran long the view jumped for that frame and came back: the shake through the whole
  of Steel Serpents' cliff yard, in its scenes and in play. The hangar dock, with no trail, never had it.
