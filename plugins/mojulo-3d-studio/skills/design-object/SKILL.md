---
name: design-object
description: "Design a 3D object with mojulo at true size, to look at, 3D print (STL, 3MF) or build from standard parts, or bring in a model file they already have (.glb, .obj, .stl, .3mf). Use when the user asks for \"render/turntable a candlestick / bottle / dumbbell / vase / lamp\", \"block out an object in solids\", \"a mechanical part\"."
---

# Design an object

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

Run each tool with the `mojulo` command, as the `mojulo` skill says: write its arguments to a JSON file, then
`mojulo call <tool> --json @<file>`, starting with `mojulo help mint_solid` for the entry tool's arguments.

1. Ask what it is for (to look at, to print, to build) and its sizes in real units. A model file they already have is imported by its path, `mint_solid({ kind: 'model', spec: { from } })` (card `import-model`).
2. Pick the door by what matters: its form (a workbench solid), sharp exact edges and holes (OpenSCAD), or the standard parts it is built from (`fabricate_solid`). Furniture is `mint_solid` kind `furniture`.
3. Mint it, show the person its page, and change it in place (`edit_solid`, `update_sketch`): never mint again.
4. Check its sizes with `measure_solid`, then export: `export_model` to STL or 3MF at true scale for a print, GLB for everything else.

## Routes

From mojulo's routing cards: which call the ask goes to, and where it forks.

**Render an everyday object or mechanical part** (`mint_solid`)

→ `mint_solid({ kind: 'workbench', spec })`: a polygomer of lathes, extrudes, sweeps, lofts, shells and `fields` (bores, pockets, blends, sculpted bumps) → a measured object at `/world` + preset shots at `/scene`. Form accuracy over mood. Assemble finished parts into one worldspace → kind `assembler`. Rebuilding a COMPLEX object from a dreamed/concept image, segment by segment → `get_catalyst({ id: 'reconstruct-from-dream' })`. A spinning convex solid in CSS-3D → kind `solid-turntable`; a vehicle-family instance → kind `vehicle`. Materials-handling feasibility verdicts → `verify_machina`. A part whose value is its FIT (threads, toleranced holes, gears, an enclosure with screw posts) → kind `scad` and its `mj_*` library; which standard parts it takes → `fabricate_solid`. Only STEP, GD&T or a constraint solver is a B-rep handoff (`translate_modeler_lingo({ lingo: 'precision cad' })`). Manual: `get_solid_vocab({ id: 'workbench' })`. Full family → `get_creative_toolset({ form: 'object' })`.

**Write a hard-edged part in OpenSCAD** (`mint_solid`)

→ `mint_solid({ kind: 'scad', spec: { source | part, … } })`; a recipe-book `part` (a hook, a stand, a box) is named, not written — the OpenSCAD source IS the recipe, meshed on every read by OpenSCAD running in-process (WASM, pinned), served at `/world` + `/scene`, exported to `.glb` / engines / STL at true size and back verbatim as `format:'scad'`. `color()` is the tint; `parts: { name: 'module();' }` names render groups a `movers` hinge can swing. Reach for it when the edge must be SHARP (a bore, a chamfer, a slot: `difference()` is exact) or the part is naturally code (modules, loops, a parts table). Which standard parts it needs (bolts, bearings, seals) → `fabricate_solid`. Organic, blended, sculpted or noisy forms → the workbench's `fields` (`kind: 'workbench'`); a figure, creature, vehicle or building → its own kind. Threads, fits, gears, enclosures: its `mj_*` library; only STEP or GD&T → `translate_modeler_lingo({ lingo: 'precision cad' })`. Read the contract first: `get_solid_vocab({ id: 'scad' })`. Full family → `get_creative_toolset({ form: 'object' })`.

**Solve a physical object from standard parts** (`fabricate_solid`)

→ `fabricate_solid({ needs: [{ function, … }], host? })` — each need names a job (`fasten`, `thread`, `locate`, `hinge`, `slide`, `spin`, `drive`, `transmit`, `retain`, `seal`, `catch`, `mount`, `enclose`, `store`, `frame`), solved from standard parts first, from scratch last. The first call returns the plan: who carries each need out (an OpenSCAD `source`, or a workbench `frames` entry for wood joinery), the bill of materials, the cuts and joints to place, the notices. The second call, with the `source` or the `frames`, mints the row with the plan beside it. Another owner's system (a branded board, mount or brick) is bought or fitted, never reproduced. Placing finished visual parts together is `mint_solid` kind `assembler`, not this. Manual: `get_solid_vocab({ id: 'fabricate' })`. Full family → `get_creative_toolset({ form: 'object' })`.

**Bring in a 3D object made elsewhere (a prop or scenery, from a file)** (`mint_solid`)

→ `mint_solid({ kind: 'model', spec: { from: '<path>', units?, up?, entry?, licence? } })`: the file made one GLB and kept as a `model` row; place it with `figures: { <n>: { meshRef: '<ref>', transform } }`. `from` is a file or folder ON THIS MACHINE: a URL is refused (ask the person to save it there first); a file only the chat holds is saved to a folder first. FBX, DAE, USD, .blend and PLY are refused with the line that gets them in (export a GLB). Say its licence. A CHARACTER from a file is card `import-character`. Manual: `get_solid_vocab({ id: 'model' })`. Full family → `get_creative_toolset({ form: 'object' })`.

## Always

- Iterate on the stored recipe in place; a recipe is a starter, never minted again to change it.
- Two gates: the machine gate is measured, the eyes gate is the person looking. Say which ran; never claim the eyes gate passed. Give the person the page or the file path from the result.
- Unsure which tool fits? `forward_context` is the routing index.
- When there is no shell (a chat with no terminal), or no `mojulo` command: say that mojulo runs in Claude Code, or in a Cowork session on their computer, and that the README at the top of this plugin's repository says how to set it up. Set nothing up yourself.
