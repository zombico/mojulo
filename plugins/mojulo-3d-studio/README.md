# Mojulo 3D Studio

Turn Claude into a 3D creative studio: 3D objects, characters, environments, interactive worlds and even playable
games, made by asking and kept on your machine. Play them in the browser or on your desktop, print them as STL or
3MF, or open them in Godot, Unity, Unreal or Blender. No account, no external telemetry.

## How it runs

This plugin is skills only. When you ask for something, Claude runs mojulo, an open-source command-line tool you
set up once on your computer (version 3.3.0 or later; the README at the top of this repository says how), and
asks you before each command. Your work is kept in `~/.mojulo/` on your computer. It needs Claude Code (or a
Cowork session); in a chat with no terminal, Claude will tell you it cannot run.

Start by asking for a character, a game, an object, a 3D exhibit, or a home or a room.

## What it sends

Nothing is sent to the maintainer, to any analytics service or to any LLM provider, and there is no account.
What you ask goes through Claude as any request does; mojulo itself runs on your computer. Setting it up fetches
its published package once; after that it reaches the network only when you ask for something that needs it: an
update check, the dashboard, or the search runtime. The README at the top of this repository lists each one and
where it goes.

Your recipes, renders and exports, and a log of each command (its name and timing, never its arguments), stay in
`~/.mojulo/` on your computer. Renders use the browser you already have, and MP4s your ffmpeg; mojulo fetches
neither.

## Mojulo as tools

Mojulo's other plugin, `mojulo`, gives Claude the same studio as tools, with no command per step and a
dashboard to see your work. The mojulo repository's README says how to add it. Both keep your work in the same
place, `~/.mojulo/`.

## More

Source, license (Apache-2.0) and the full guide: the mojulo repository on GitHub, by Franz Ombico.
