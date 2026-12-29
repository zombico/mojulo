# 1228c → 1228e · Character inheritance replay

**E03A integration.** The named world now stores the resident record. See [Character Creator](../../../world/CHARACTERS.md) for the runtime, editor, portable save and tests. The CLOSE notes below and in the subdirectories describe the original handoff. Their claims about unmodified production entry points apply to those historical patches.

This isolated replay is pinned to `1228e-consolidated` at `0e2af724bdc8cdba0ece2fac84c94733d82ded2b`. It adds no imports to the studio, no production entry point and no new checkpoint fields. Its job is to keep the behaviour available while the renderer and save formats are consolidated. Run with Node 24 from the repository root.

```sh
node research/1228e/character/check.mjs
node research/1228e/character/check.mjs /path/to/Westward-Harbour-1228e.html /tmp/harbour-study.html
python3 research/1228e/character/browser.py /tmp/harbour-study.html
```

The second command requires a trusted original 1228e Westward Harbour export and a new output path. The optional third command requires Playwright with Chromium. Set CHROMIUM to select an installed browser. It opens the test copy offline, learns signals, saves a playable copy, and opens that copy in a fresh context.

## Boundaries

* The practice record is replayed from 18 crossings and evaluated on a human controller and a six-legged carrier. The item history separately transfers a used beacon from the crab back to Anika. The family test varies the echo input. The eye and wardrobe recipe remains a separate three-panel study.
* The offline test explicitly assigns a **sample** practice record to Harbour resident Ren. It does not infer identity from names. The route, family and 05C look are unassigned catalog fixtures. The optional characterStudy key is created only on the test copy's trusted bundle. The native HTML copier retains it. The plain checkpoint JSON excludes it. Neither immutable bundle data nor viewer controls should become the authoritative record of subsequent play.
* This does not render the cast in Harbour or make its residents act on these values. No released checkpoint, login or migration path has changed. Keep runtime validation and mutable character state with the world owner. Retain a separate reference for appearance. Require a later JSON round trip before promoting that design.
* No HTML, media, dependencies, saved browser storage or historical source packages are imported into the repository. Use the separate recovery archive for the visual studies.

## Source custody

The research files are Mojulo derivatives under the repository license. The 29 December 2026 extraction trims Character 03 memory.mjs to history03 and settle03, and littoral.mjs to the tidePose path. carry.mjs retains its original module interface. Character 01 steps.js requires the REALISTIC 13 rocker13 calculation from ground/foot.mjs, included here in steps.mjs with the walk exported. Character 04 supplies the event replay. Xeno 08 supplies the seeded family functions. The fixture files come from the original exports in Character 03, 04, 05C and Xeno 08. See origin/source-hashes.json for **original** file digests before trimming or line ending changes. Keep these sources as regression witnesses until they can be replaced with shared functions.

Start the next pass with the posed surface and addresses, the explicit wearer identity and the independent world direction. The Brann 05D.2 limb path still needs a guard and a reach comparison. Keep the Iris strike separate until those pass.
