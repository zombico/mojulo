---
name: mojulo
description: "Use Mojulo 4.0 to build or revise 3D models, characters, buildings, walkable worlds, playable games and interactive exhibits. Use for saved world continuation, diagrams, turntables, sound effects, 3D printing, model import or export, and questions about Mojulo. Requires the matching F06B command-line kit."
---

# Mojulo 4.0 RC

This candidate requires a terminal, a separate absolute `MOJULO_HOME` for test work and both `mojulo --version` and `mojulo-world --version` reporting `4.0.0-rc.3.f06b.1`. Before any work, verify the test home is set and distinct from the default home, and check both versions. If setup is missing or mismatched, stop and give the creator the plugin README prerequisites. Never install, upgrade or switch to another CLI yourself. Run `mojulo orient` before using the studio.

## Continue or create

For a design, use `mojulo script recipes --list` then `mojulo script recipes --show REF`. For named play, use `mojulo call prime_world --json '{"op":"list"}'`, check runtime availability and inspect the relevant save. These are separate stores. Preserve the original ref and the creator's decisions. Keep tick and revision current. Ask when the intended project is unclear.

Follow the installed guidance and the relevant start below. For other requests use `mojulo call forward_context`. Check arguments with `mojulo help TOOL`, then use `mojulo call TOOL --json @args.json`.

**Starts.** Each start has its own skill that knows its entry tool and its steps (a home or a room is two: the
building and the interior). With no ask yet, offer the five: a character, a game, an object, a 3D exhibit, a home or
a room.

- Make a character: the `make-character` skill (`create_character`).
- Design a game: the `design-game` skill (`design_game`).
- Design an object: the `design-object` skill (`mint_solid`).
- Make a 3D exhibit: the `make-exhibit` skill (`create_exhibit`).
- Design a home or a building: the `design-building` skill (`mint_building`).
- Design an interior: the `design-interior` skill (`design_interior`).

## Delivery

Use the returned file path. Check what changed, whether the file opens, and what the recipient can do next. Distinguish actual checks from a successful command. For portable play use `mojulo-world --studio NAME export FILE.html`. For designs keep the matching editable recipe, ref and exact CLI version. Keep private backups and unrelated projects out of the handoff.
