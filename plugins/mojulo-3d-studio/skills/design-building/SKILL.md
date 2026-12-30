---
name: design-building
description: "Design a home or a building with mojulo: someone's own home produced with them, or a house, shop, restaurant, mall or school with its plans and a model to walk through. Use when the user asks for \"we just moved in, here is our floor plan\", \"I want to redo our bedroom but don't know where to start\", \"we're thinking of building a house\"."
---

# Design a home or a building

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

Run each tool with the `mojulo` command, as the `mojulo` skill says: write its arguments to a JSON file, then
`mojulo call <tool> --json @<file>`, starting with `mojulo help mint_building` for the entry tool's arguments.

1. For their own home, call `mint_building({ start: {} })` first and produce it: it builds nothing and answers the one question to ask (`producer.ask`). One question a turn; a plan, a photo or measurements they send are read, never asked for.
2. Say back the rail and what it lacks, and make it only on their yes, by `make.steps`.
3. A building asked for outright (a two-storey house, a corner store) is made at once with `mint_building({ title, manifest })`: its page is its structure book; follow `next`.
4. Change it in place with `update_sketch`. To fit out one room, use the design-interior skill (`design_interior`).
5. Export with `export_model`: sheets, schedules, IFC or GLB.

## Routes

From mojulo's routing cards: which call the ask goes to, and where it forks.

**Someone's own home or room: produce it before it is made** (`mint_building`)

→ `mint_building({ start: {} })` FIRST when it is THEIR home: it builds nothing and answers the one question to ask (`producer.ask`). You are its producer; the place and the life in it are theirs. 1 WHAT: read their words as the rail (`what`: room, move-in, new-house, plans, fit-out). 2 ASK one question a turn, call again with what they said (`place`, `living`, `look`, `brought`); a plan, a photo or measurements they send are READ, never asked for. 3 SAY BACK the rail, what it lacks (no prices, no permits) and the first look. 4 MAKE on their yes, by `make.steps`: the house from their plan, each room they named by `design_interior`, the review, the walk, their look. A plain "a japandi living room" is made at once: cards `interior`, `house`. Full family → `get_creative_toolset({ form: 'building' })`.

**Mint a walkable house, apartment, furnished room, store, restaurant or mall** (`mint_building`)

→ `mint_building({ title, manifest: { seed, width, height, storeys: N, furnish: true } })` — the manifest is the recipe (`kind: 'floorplan'` may be left out); `rooms: [{ x, y, w, h, glyph }]` or `levels[]` author the plan. Its page is its structure book (a tab per concern). Four outcomes, a card each: Concept `house-concept`, Layout `house-livability`, Drawings `house-drawings`, Build `house-build`; ask its questions. `next` names what is open by outcome. Iterate with `update_sketch`; `export_model` ships it (`sheets`, `schedules`, `ifc`, `glb`). A store (`kind: 'store', card`), restaurant (`kind: 'restaurant', seed`) mall (`kind: 'mall', levels: 1 | 2`) or school (`kind: 'school-complex'`) mints the same way, read and graded as that building, its fit-out scheduled: card `building-commercial`. (Contrast: decorating one room → `design_interior`; an institutional block for a world → `mint_solid` kind `edifice`; a city / cave → `compose_world`; a PICTURE of a facade → `sketch_what_possible` `architecturalConstruction`.) Full family → `get_creative_toolset({ form: 'building' })`.

## Always

- Iterate on the stored recipe in place; a recipe is a starter, never minted again to change it.
- Two gates: the machine gate is measured, the eyes gate is the person looking. Say which ran; never claim the eyes gate passed. Give the person the page or the file path from the result.
- Unsure which tool fits? `forward_context` is the routing index.
- When there is no shell (a chat with no terminal), or no `mojulo` command: say that mojulo runs in Claude Code, or in a Cowork session on their computer, and that the README at the top of this plugin's repository says how to set it up. Set nothing up yourself.
