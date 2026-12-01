### Galaxy Boy & Astro Girl: the game, its character select and its first level

- The Galaxy Boy rail's co-star pick is a CHARACTER SELECT: "Choose your hero" (who goes into the level), asked as the
  game starts and before each level after, Galaxy Boy (the arm cannon) or Astro Girl (the saber)
  (`platformer-game.js` `setup.picks`).
- Fixed: a saber drawn only to cut stayed out at rest on a STORED hero (a game's adopted hero or co-star, a figure by
  `heroRef`): its held corners are marked from the stored recipe's bare twin as an inline hero's are (`world-scene.js`
  `heldM`), so Astro Girl's saber shows only through a cut in the game too.
- FULL POWER at the start: the character select offers each herobot that has one in its full power form as well
  (`<herobot>-full`: "Galaxy Boy · Full Power", "Astro Girl · Full Power"), stood by the side map level beside the
  others in the player's seat (`side-map/level.js`): its look the full form's (`herobotSpec(id, { full: true })`, her red
  galaxy), its play every power the game would hand out (Galaxy Gear's parts it wears; a saber's every Star Saber ability).
- NO STOMP on the side map: its foes are never stomped. Landing on one hurts as running into one does, and every one of
  them hurts to touch (a turret too); the hit KNOCKS the hero back along the lane and lifts it (`SIDE_KNOCK`; a pilot's
  own `stomp.knock` and `stomp.hop`, worlds/controllable/foe.js, else the default's). The metroidvania boxes keep theirs.
- Its foes carry no target rim: the cel bodies' own light alone.
- The DASH'S DUST on the ground, never over the body: its puffs at the floor a little behind the body from the eye, so the
  body is drawn over them, hanging low (rising little, swelling less).
