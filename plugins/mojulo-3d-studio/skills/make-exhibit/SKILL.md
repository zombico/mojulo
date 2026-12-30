---
name: make-exhibit
description: "Make a 3D exhibit with mojulo: a science, space, earth, life, math or history study a person walks through, fitted to their class, gallery or visitors and the time they have. Use when the user asks for \"I teach year 5 and have forty minutes on how a dam works\", \"something for our gallery's visitors about cells\", \"an exhibit for my class\"."
---

# Make a 3D exhibit

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

Run each tool with the `mojulo` command, as the `mojulo` skill says: write its arguments to a JSON file, then
`mojulo call <tool> --json @<file>`, starting with `mojulo help create_exhibit` for the entry tool's arguments.

1. For their own people and time (a class, a gallery, an open day), call `create_exhibit({ start: {} })` first and produce it: one question a turn, their material read, never asked again.
2. Name the scale yourself, say back what their time holds, and make it only on their yes.
3. A plain "show me X" is made at once from a hall (card `exhibit`).
4. Never write an aim, a claim or a source for them: the knowledge is theirs. Show the person the contact sheet and let them judge it.

## Routes

From mojulo's routing cards: which call the ask goes to, and where it forks.

**An exhibit for someone's own people and time: produce it before it is made** (`create_exhibit`)

→ `create_exhibit({ start: {} })` FIRST when the person fits an exhibit to THEIR people and time: it builds nothing and answers the one question to ask (`producer.ask`). You are its producer; the knowledge is theirs. 1 ASK one question a turn, call again with what they said (`concept`, `people`, `time`, `brought`); what their own material answers is READ, never asked. 2 SCALE: name it yourself (`scales`, home first: subatomic, atomic, micro, human, macro, geo, planetary, space; history and idea beside the ladder); a concept across rungs is a room a rung. 3 FIT: say back what their time holds (`fit`, `map`). 4 MAKE on their yes, by `make.steps`: each room's world made NEW at its scale (the halls are samples, never the pick), its tour and curation, the rooms joined, the audit, its contact sheet (`contact`), their look. Never write an aim, a claim or a source for them. A plain "show me X" is made at once: card `exhibit`. Full family → `get_creative_toolset({ form: 'exhibit' })`.

**Make an exhibit: an animated science, space, earth, life or math study object** (`create_exhibit`)

→ `create_exhibit({ id: '<hall>/<id>', params })`, served live at `/world`. Halls: science, space, earth, life, math, history. Find one with `semantic_search({kinds:['view_vocab']})` or `get_exhibit({ hall })`; read its manual, `get_exhibit({ id })`, before `params`. Bio PROCESSES: `life/dna-process` (meiosis, conception, recombination, assortment), `life/energy-cycle`. A demo no exhibit covers is composed from laws: `science/classical`, `science/microscopic`, `science/quantum` (exact orbitals: not `science/atom`), `science/relativistic`. Its time series in real units → `get_exhibit({ ref })`. A historic city → `history/<culture>`. Stops a visitor steps through (a camera, a caption, the part lit) → `tour`; the expert's brief (aims, claims, sign-off) → `curation` (manual for both `get_view_vocab({ id: 'tour' })`). One exhibit at several settings, switched → `states`. Made exhibits as one gallery, a kiosk too → `create_exhibit({ rooms: [refs] })`; its check → `get_exhibit({ ref, audit: true })`. Keep a setup → `save_recipe`. Full family → `get_creative_toolset({ form: 'exhibit' })`.

## Always

- Iterate on the stored recipe in place; a recipe is a starter, never minted again to change it.
- Two gates: the machine gate is measured, the eyes gate is the person looking. Say which ran; never claim the eyes gate passed. Give the person the page or the file path from the result.
- Unsure which tool fits? `forward_context` is the routing index.
- When there is no shell (a chat with no terminal), or no `mojulo` command: say that mojulo runs in Claude Code, or in a Cowork session on their computer, and that the README at the top of this plugin's repository says how to set it up. Set nothing up yourself.
