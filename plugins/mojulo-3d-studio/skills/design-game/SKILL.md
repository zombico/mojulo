---
name: design-game
description: "Design and build a playable game with mojulo, from an idea, a sketch or a design document to a first level the person plays: you are its producer. Use when the user asks for \"make a game where my hero gets stronger\", \"design a character with special abilities\", \"a game with a hero, a skill tree and a HUD\", \"give my hero powers that open new areas\"."
---

# Design a game

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

Run each tool with the `mojulo` command, as the `mojulo` skill says: write its arguments to a JSON file, then
`mojulo call <tool> --json @<file>`, starting with `mojulo help design_game` for the entry tool's arguments.

1. Call `design_game({ world: { name } })` first: it builds nothing and answers the one question to ask (`producer.ask`). Ask one question a turn and call again with the answer.
2. Ask for what they already have (drawings, plans, documents) and pass it in; never guess what one would have told you. Each thing brought is recorded as placed or set aside, never dropped.
3. Place the game on a rail (`get_game_vocab({ id: 'gameworld-rails' })`) and call its size: a pixelizer game, a quick game or the full design loop. A one-level game asked for outright (a kart racer) is made at once: nothing to ask first.
4. Work the readout's `goalposts` to the first level. The machine gate proves it can be finished; the person approves it by playing it. Say which gate ran, never that it looks right.
5. Ship it: `export_game` for the web build, `export_model({ engine })` for a team's Godot, Unity, Unreal or Blender.

## Routes

From mojulo's routing cards: which call the ask goes to, and where it forks.

**Design a game — a hero, powers, gear and systems, made by the rail** (`design_game`)

→ `design_game`: the game rail. THEIR game (a hero with abilities, gear, levelling or a story): `design_game({ world: { name } })` first: nothing built; as its producer, ask its one question (`producer.ask`; rails and sizes: `gameworld-rails`). Then `get_game_vocab({ id: 'gameworld-guide' })`: the loop (world → direction → looks → motion → actions → adornment → systems → equipment). `{ ref, patch }` edits it, `{ ref, approve, revise }` takes the verdicts, `{ ref, run: true }` makes what is ready: a build is fast, show a draft, go on asking. ONLY one level and a simple goal (reach, collect, race, sneak, shoot, rhythm, defend, farm, fly…; a car; a sport: `meet`, or `contest` with a `sport`, house rules in `concept`; `tabletop`; in an office: `building`): `design_game({ quick: { goal } })`, read `get_game_vocab({ id: 'gameworld-quick-<goal>' })` only. World and levels from a sentence: `design_game({ compose: { prompt } })`. Foes: `gameworld-foes`; GTA-like: `gameworld-hijack-city`. (Levels already minted, joined → `create_game`.) Full family → `get_creative_toolset({ form: 'game' })`.

## Always

- Iterate on the stored recipe in place; a recipe is a starter, never minted again to change it.
- Two gates: the machine gate is measured, the eyes gate is the person looking. Say which ran; never claim the eyes gate passed. Give the person the page or the file path from the result.
- Unsure which tool fits? `forward_context` is the routing index.
- When there is no shell (a chat with no terminal), or no `mojulo` command: say that mojulo runs in Claude Code, or in a Cowork session on their computer, and that the README at the top of this plugin's repository says how to set it up. Set nothing up yourself.
