### The Star Saber: Astro Girl's boss abilities

- Felling a boss gives Astro Girl an ability of her Star Saber (S-Saber), each boss its own (`BOSSES[id].saber`: the
  Crucible gives Stardust Crusade), a boss with none the next of the saber's order (`gameworld/star-saber.js`
  `starSaberRule`, `bossSaber`; the game handing them out comes with Galaxy Gear's capsules):
  - CRESCENT CUTTER: the double jump (she has none before it), a spinning cut: she balls up (the knees to her chest, her
    free arm round her shins, the saber arm straight out as the spoke) and turns end over end inside a wheel of light,
    a pizza cutter's
  - MOONSAULT: a jump after an air dash (her air jumps spent or none), a dash after the double jump, once each an airtime
  - STARDUST CRUSADE: the saber purple; a cut turns back a foe's round it meets (not a blast or a beam), hers now
  - LIGHTNING STEP: the air dash with down held, a DASH ACROSS THE SCREEN in ONE STRAIGHT LINE: a short wind-up held in
    the air, coiled and leaning into it, then at 30 m/s along the diagonal of the rectangle from where she is to the
    ground 5 m ahead (its angle her height over that span, held between 8° and 45°), her body pitched along it head
    first, the saber a LUNGING BACKHAND (wound up with its elbow leading and the forearm folded back, the blade behind
    her; then the forearm whipping out round the elbow, the blade sweeping to ahead and leading the rest of the dash), cutting through every foe it passes once each; it moves in short slices, each held to the walls, so
    the ground, a wall (however thin) or the line's end stops it; then a short recovery righting her to the stand
  - MOONDRAGON: down-forward + special (pad east, K) on the ground, a rising anti-air cut in an uppercut's pose (the
    saber arm sweeping from the hip to straight overhead, the lead knee driven up, the other leg trailing), invincible as
    it rises
  - ASTRO MASTERY: the attack held charges the saber (her body lit in its colour, the saber drawn); let go, a heavier,
    wider cut
- The moveset takes the beats these need (combos.js `L+` held light, now played; `dS` down-forward + special; `J` the
  jump in the air; `D` named for an air dash with down, the dash itself the runtime's), handed in by `worlds/controllable/saber-arts.js` (`input.beat`), an
  opt-in runtime only a page whose hero carries a Star Saber emits. The special also answers K.
- A saber's trail is drawn through a curve between the blades it keeps, round where it was faceted; a cut all round (a
  spin) keeps its trail a whole turn.
- The three poses are hero clips of their own (`hero-jump.js` `saberUppercut`, `saberTuck`, and the dive's `saberDive`), named for whatever gives her
  the abilities as the figure's takes (`STAR_SABER_TAKES`), played through their moves in place of the swing.
- ASTRO GIRL'S FULL POWER (`herobotSpec('astro-girl', { full: true })`, `FULL_POWER` in `gameworld/herobots.js`):
  the helm, boots and chest of Galaxy Gear in a RED galaxy (`GALAXY_TINTS.rose`: a deep crimson night, a red nebula, a
  rose rim; still stars), her stockings rose. A figure's `galaxy` tint reaches the page as its galaxy shader's colours
  (the default night's untouched); the gear chest over a heroine's bodice is a bodice of its own (`armor/toy.js`
  `GEAR.bodice`), fuller, so the bodice under it stays under it.
- ASTRO MASTERY's full cut is a short-range CHARGE SHOT: its contact throws a crescent WAVE of the blade's light ahead
  (`STAR_SABER_PLAY.charge.wave`: 18 m/s, 6 m, 2.5 × her blow), through every foe it meets once, a wall ending it; drawn
  as a standing crescent with a fainter echo behind, swelling and fading over its flight, a small flash of its light where
  it cuts (a page whose hero has no Star Saber keeps every byte).
- Her full power's whole suit goes red: the arms and the bodice crimson, the armour a deep wine, the rims a rose white
  (no lavender or indigo left), the stockings rose.
