### Astro Girl's saber: drawn only to cut, its slash a crescent off the blade

- Astro Girl's light saber (and Zero Boy's, the same kit) is out only through a cut: standing, running, jumping, dashing
  or on a wall her hand is empty, the hilt, its light and its ink gone; a cut brings them out. Vampire Sonata's steel
  sword stays in her hand. A saber feel's rule carries `sheathe` (feel/saber.js); its hero's figure marks what the hand
  holds (`heldM`, world-scene.js: the hero baked bare, the held piece's corners those laid past the bare hand's), and the
  page's cel body draws them, and their ink, only while a cut plays.
- A light saber's slash is its blade's TRAIL (round-look.js `SABER_TRAIL`): the blade kept through the cut's own window
  (not its wind-up), the tip's path kept an arc between frames, a ribbon continuous off the blade whose older end draws
  in toward the tip as it ages, so it thins to a crescent along the tip's arc and fades; the slash's light across it
  (the white-hot edge along the tip's path, the hue, the hue deep inward). The arc slash stays for a blade with no
  strand of light (the steel sword's), now itself a crescent tapering at both ends (`SLASH_LOOK.crescent`).
- Fixed: the light saber's blade stayed drawn, floating where the cut ended, after every swing. Its shown was `undefined`
  between cuts (no `saberOut` set) and three.js hides only `visible === false`; it is a true or false now.
