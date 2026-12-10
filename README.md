# Mojulo 3D Studio

Turn Claude into a 3D creative studio: 3D objects, characters, environments, interactive worlds and even playable
games, made by asking and kept on your machine. Play them in the browser or on your desktop, print them as STL or
3MF, or open them in Godot, Unity, Unreal or Blender. No account, no external telemetry.

## Set it up

The plugin runs mojulo, an open-source command-line tool, on your computer. Set it up once, with Node.js 22 or
later, in a terminal:

```bash
npm install -g mojulo@3.3.0
mojulo --version
```

The plugin is written for mojulo 3.3.0 or later. To move to a newer one, run the same install with its version.

## How it runs

This plugin is skills only. When you ask for something, Claude runs the `mojulo` command in your terminal, asking
you before each command; it never installs anything itself. Your work is kept in `~/.mojulo/` on your computer. It
needs Claude Code (or a Cowork session); a claude.ai chat has no terminal, so there Claude will tell you it cannot
run.

Start by asking for a character, a game, an object, a 3D exhibit, or a home or a room.

## What it sends

Nothing is sent to the maintainer, to any analytics service or to any LLM provider, and there is no account.
What you ask goes through Claude as any request does; mojulo itself runs on your computer. It reaches the network
only for these, each on the action named:

- **npm** downloads `mojulo@3.3.0` and its dependencies from registry.npmjs.org when you set it up.
- **An update check**, an anonymous version lookup on registry.npmjs.org, only when Claude calls `check_for_updates`.
- **The dashboard**, `mojulo-ui@3.3.0` from registry.npmjs.org, only when you open it yourself.
- **The search runtime** and its model (about 130 MB, from npm and huggingface.co), only when you run
  `mojulo install recall` yourself; without it, search ranks by words.

Your recipes, renders and exports, and a log of each command (its name and timing, never its arguments), stay in
`~/.mojulo/` on your computer. Renders use the browser you already have, and MP4s your ffmpeg; mojulo downloads
neither.

## Mojulo as tools

Mojulo's other plugin, `mojulo`, gives Claude the same studio as tools, with no command per step and a
dashboard to see your work. The mojulo repository's README says how to add it. Both keep your work in the same
place, `~/.mojulo/`.

## More

Source, license (Apache-2.0) and the full guide: https://github.com/zombico/mojulo
