---
name: design-interior
description: "Decorate, furnish or restyle a room with mojulo: the room's jobs solved into furniture at true size, in a named style, clearances kept, walls and floors dressed. Use when the user asks for \"make my living room Japandi\", \"furnish the bedroom in this house\", \"where should the sofa go\", \"a reading corner by the window\"."
---

# Design an interior

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

Run each tool with the `mojulo` command, as the `mojulo` skill says: write its arguments to a JSON file, then
`mojulo call <tool> --json @<file>`, starting with `mojulo help design_interior` for the entry tool's arguments.

1. Find the room: a room of a house mojulo already holds (`sk_…` and the room's name), or a room from scratch drafted by its size, windows and doors.
2. Fit it out with `design_interior({ title, house, room, style })`. Tell the person what was placed, what was refused and why, and the review.
3. Revise pieces by id in place (`design_interior({ ref, pieces })`); offer a second style to compare.
4. A whole house or its plan is the design-building skill (`mint_building`).

## Routes

From mojulo's routing cards: which call the ask goes to, and where it forks.

**Decorate, furnish or restyle a room of a house** (`design_interior`)

→ `design_interior({ title, house: 'sk_…', room: 'lounge', style: 'japandi' })` fits out a room of a house row (`mint_building` makes the house; the room is its tag, name or glyph). A room from scratch is still floor plan first: `section: { room: 'living', size: ['14ft', '18ft'], windows: ['S'], doors: [{ wall: 'W', to: 'hall' }] }` drafts and mints its house, then decorates it. The reply names every piece by id (`conversation.sofa`), what was refused and why, and the review. Revise in place: `design_interior({ ref, style | brief | surface | pieces: [{ id, size, at, like, omit }] })`. Manual: `get_sketch_vocab({ id: 'interior' })`; floors, papers and doors: `({ id: 'house-finishes' })`. (Contrast: their own home, with no clear ask → `mint_building({ start: {} })`; a whole house, its plan, frame or drawings → `mint_building`; one loose piece of furniture as an object → `mint_solid` kind `furniture`.) Full family → `get_creative_toolset({ form: 'building' })`.

## Always

- Iterate on the stored recipe in place; a recipe is a starter, never minted again to change it.
- Two gates: the machine gate is measured, the eyes gate is the person looking. Say which ran; never claim the eyes gate passed. Give the person the page or the file path from the result.
- Unsure which tool fits? `forward_context` is the routing index.
- When there is no shell (a chat with no terminal), or no `mojulo` command: say that mojulo runs in Claude Code, or in a Cowork session on their computer, and that the README at the top of this plugin's repository says how to set it up. Set nothing up yourself.
