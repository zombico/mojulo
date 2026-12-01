### Galaxy Boy & Astro Girl: the game, its character select and its first level

- The Galaxy Boy rail's co-star pick is a CHARACTER SELECT: "Choose your hero" (who goes into the level), asked as the
  game starts and before each level after, Galaxy Boy (the arm cannon) or Astro Girl (the saber)
  (`platformer-game.js` `setup.picks`).
- Fixed: a saber drawn only to cut stayed out at rest on a STORED hero (a game's adopted hero or co-star, a figure by
  `heroRef`): its held corners are marked from the stored recipe's bare twin as an inline hero's are (`world-scene.js`
  `heldM`), so Astro Girl's saber shows only through a cut in the game too.
