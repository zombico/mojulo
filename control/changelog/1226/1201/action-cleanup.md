### Action games: no counter tackle, no clash

- The counter tackle is gone. A tackle into a foe that is mid-swing is the plain body-check it is into anyone else: a
  small chip and a stagger. It no longer topples the swinger, refills the tackler's boost, or plays the shove-down
  cinematic with its side-on camera. `counterDamage` is no longer read.
- The clash is gone. Two swings that meet no longer lock the pair face to face, invincible, and shove them apart: each
  blade lands as a hit. `rule.clash` and `clashRetreat` are no longer read. A hero whose blows clang (`rule.clang`) still
  rings on a blade it meets. The contact sparks every hit leaves (`clashes`) stay.
- Foes no longer use either. The opportunist temper no longer charges a raw swing it sees, and no longer holds back its
  own blade for fear of that charge; a mind no longer rolls back off a clash. The `counter` and `retreat` strategies
  leave the mind's repertoire.
- Foe casting no longer steers away from the counter: a hero who plays strings can now meet an opportunist foe, and a
  boss's phases in a world armed with a kit are the mind's own again (no `bossPhases`). The action RPG's foes drop
  `clash: false`.
- Every page that embeds the action runtime changes, and its byte pins with it.
