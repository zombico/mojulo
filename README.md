# Mojulo for Claude

Turn Claude into a 3D creative studio: 3D objects, characters, environments, interactive worlds and even playable
games, made by asking and kept on your machine. Play them in the browser or on your desktop, print them as STL or
3MF, or open them in Godot, Unity, Unreal or Blender. No account, no external telemetry.

## How it runs

When you ask for something, Claude runs mojulo 3.3.0 from npm in your terminal (`npx -y mojulo@3.3.0 …`),
asking you before each command. npm downloads it the first time; your work is kept in `~/.mojulo/` on your
computer. It needs Claude Code (or a Cowork session) and Node.js 22 or later; a claude.ai chat has no terminal, so
there Claude will tell you it cannot run.

The plugin also starts mojulo 3.0.0 as tools, as the version first listed here did, so work begun with it
carries on; Claude does new work with 3.3.0. Both keep your work in `~/.mojulo/`.

Start by asking for a character, a game, an object, a 3D exhibit, or a home or a room.

## Mojulo as tools

Mojulo's other plugin, also named `mojulo`, gives Claude the same studio as tools, with no command per step and a
dashboard to see your work. The mojulo repository's README says how to add it. Both keep your work in the same
place, `~/.mojulo/`.

## More

Source, license (Apache-2.0) and the full guide: https://github.com/zombico/mojulo
