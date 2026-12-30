---
name: make-character
description: "Make a character with mojulo: a hero, an invented creature or a real animal, rigged and kept as an editable recipe, or one they already have as a model file (.glb, .vrm, .obj) rigged and made playable. Use when the user asks for \"a hero for my game\", \"a low-poly / pixel / boxy person I can rig\"."
---

# Make a character

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

Run each tool with the `mojulo` command, as the `mojulo` skill says: write its arguments to a JSON file, then
`mojulo call <tool> --json @<file>`, starting with `mojulo help create_character` for the entry tool's arguments.

1. Ask what it is (a person, an invented creature or a real animal) and what it is for (a game, a print, a film); a picture they bring is read, never guessed (card `photo-reference`); a model file they bring is imported by its path, `create_character({ from })` (card `import-character`).
2. Mint it with `create_character({ as: 'hero' | 'creature' | 'animal', spec })`, reading the manual the card names first.
3. Show the person its page. Change it in place with `update_character({ ref, spec })`: never mint again to change a knob.
4. Export with the tool the result names (`export_model`): a static GLB for a still, a skinned GLB with selected clips for motion, an engine's project, or STL for a print.

## Routes

From mojulo's routing cards: which call the ask goes to, and where it forks.

**Create a hero (a human character as a rigged mesh: low-poly, boxy or round, with a face and hair)** (`create_character`)

→ `create_character({ as: 'hero', spec: { cast: 'male' | 'female', register, tune, face, hair, expression, outfit, headgear, adorn } })`: TUNE and FACE in percentages (`shoulders` …, moves `athletic`; `jawWidth` …, `broad-jaw`). Hair: `buzz` … `braid` (`length`, `volume` …). Anime: `head: 'anime'` (clump `locks`, `look` presets). Realistic: `form: 'realistic'` (`physique: 'jacked'`; `outfit: ['fittedShirt', …]`). Dress, last: `outfit: { type: 'outfit', style }`, a ready card (`casual` … `traveler`; fantasy `ranger`, `mage`, `peasant`, `noble`, `cleric`, `rogue`) whose cloth flows; a cloak or robe takes `hood: { worn: 'up' | 'down', point, depth }`; `headgear: 'circlet' | 'wizardHat' | 'travelerHat'`; tight `fit: 'skin'`; `adorn: 'ranger'`. Iterate: `update_character({ ref, spec })`, `target`, `geocube` (`character-fidelity`); never re-mint. Loop: `create-hero` catalyst; manual (OUTFIT BUILD, hoods): `get_solid_vocab({ id: 'layered' })`. From a picture: card `photo-reference`; as a picture: `human-figure`; a creature: `creature`. Family: `get_creative_toolset({ form: 'character' })`.

**Build a creature (a dragon, a monster, an invented body with a detailed head, rigged)** (`create_character`)

→ `create_character({ as: 'creature', spec })`; from a sentence, the loop is the `creature-from-plan` catalyst (a worker prints a ring plan, `via: 'plan'` expands it). Read the manual first via `get_solid_vocab({ id: 'layered' })`: the recipe is stations × slots (named rings along a spine, mirrored by name), details pinned to named faces with local offsets, declared dials (`scale` / `offset` / `hinge` / `chain` / `stretch`), and optionally a `rig` (joints, bones, chains, planted legs) with `clips`. The worked recipes are `docs/examples/dragon-body` (rigged, wearing the detailed head) and `docs/examples/dragon-layered` (the head alone, six casts). Iterate in place (`update_character` with `patch` ops on `/dials/<name>` or `/plan/...`), never re-mint; a rigged recipe plays its clips on the World page and exports skinned. A REAL animal with a real skeleton is kind `animal` (card `animal`); a person is the hero (card `hero`); a lamp / vessel / machine is the object loop (card `workbench-object`). Full family → `get_creative_toolset({ form: 'character' })`.

**Build an animal (a wolf, a horse, a deer — four-legged or bipedal)** (`create_character`)

→ `create_character({ as: 'animal', spec })`. Two doors: `species` (a built real animal, by id or the name people say — 'cat', 'grizzly'; the roster is `get_solid_vocab({ id: 'animals' })`, each species' card `animal/<id>`) or `archetype` (a bare body: rodent / canine / feline / stumpy / equine / gazelle / sauropod / theropod / raptor / avian / ursine / raccoon). A named real animal wants `species`; an unnamed shape wants `archetype`. Manual: `get_solid_vocab({ id: 'animal' })`. A species tunes in place with `update_character` (`patch` ops on `/plan/...`); an archetype takes `opts` and `view`. Never re-mint to change a knob. For an INVENTED creature (a dragon, a monster, a body to rig and animate) use `as: 'creature'` (card `creature`) instead. Print lane: a species is watertight; a bare archetype is render-only (advisory, never a refusal). A horse to ride in a game → `design_game`'s world `mounts` (card `gameworld-mounts`). Full family → `get_creative_toolset({ form: 'character' })`.

**Make a character made elsewhere playable (a rigged or unrigged model file onto the vajra)** (`create_character`)

→ `create_character({ from: '<path>', as?: 'hero' | 'mascot', height?, units?, up?, rig?: 'auto', licence? })`. What it is comes from its proportions, never its size (a head a third of it or more: a mascot). It moves by its own skeleton (a VRM's map, Mixamo or Unreal names, or the shape of a numbered one), else it is fitted onto the vajra: a fit needs a T or an A pose, legs apart. The readout's gate is the machine gate; the eyes gate is the person's. Play it with `figures: { hero: { modelRef: '<ref>' } }`. `from` is a file ON THIS MACHINE (a URL is refused). A character from a PICTURE is `reference_protocol`. Manual: `get_solid_vocab({ id: 'model' })`. Full family → `get_creative_toolset({ form: 'character' })`.

## Always

- Iterate on the stored recipe in place; a recipe is a starter, never minted again to change it.
- Two gates: the machine gate is measured, the eyes gate is the person looking. Say which ran; never claim the eyes gate passed. Give the person the page or the file path from the result.
- Unsure which tool fits? `forward_context` is the routing index.
- When there is no shell (a chat with no terminal), or no `mojulo` command: say that mojulo runs in Claude Code, or in a Cowork session on their computer, and that the README at the top of this plugin's repository says how to set it up. Set nothing up yourself.
