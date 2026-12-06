### A humanoid export carries its maker's terms, not mojulo's

- **The avatar's terms are open.** A humanoid GLB export writes VRM's licence block (`VRMC_vrm.meta`,
  `scene-gltf.js` `VRM_META`). Before, it named `mojulo` as the author and wrote the format's strictest terms: personal
  non-profit use, no redistribution, no modification, credit required. That contradicted TERMS.md §5 and §6a, under
  which what a person makes is theirs and mojulo claims nothing in it. Now:
  - The author is "its creator", and anyone may use, change and pass on the file, commercially too, with no credit asked.
  - Violent use is allowed. The uses only a maker can grant (excessively sexual, political or religious, antisocial or
    hateful) are left for them to grant.
- **Import reads the old stamp as the maker's own.** `inspect.js` reads a file mojulo stamped with its old terms as its
  maker's own work (`licence.own`) and warns of nothing. A model made in mojulo, exported and brought back as a
  fighter's body, no longer reads "for its maker, not for sharing". Someone else's file with those terms still warns.
- **A stated licence replaces the file's.** An import's stated `licence` now replaces the licence the file carries;
  before, it merged with it, so the file's "no redistribution" outlived a stated one. The warnings are the stated
  licence's own.
