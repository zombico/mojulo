# Mojulo

**A 3D creative studio for Claude.** Make 3D objects, characters, environments, interactive worlds
and even playable games, just by asking, and take them to your desktop: play them in the browser or
as a desktop app, print them at true size as STL or 3MF, or open them in Godot, Unity, Unreal or
Blender, with glTF and OpenUSD for everything else. Start small and go as far as you like: a mug,
then a hero to hold it, a room to put them in, a town to walk through, a game to play in it. Change
anything by asking, and everything that uses it changes too. Everything stays on your machine
under `~/.mojulo/`.

**Runs on the Claude you already use.** Mojulo holds the recipes and does the geometry; the
thinking is Claude's, in your session. It needs no account, no API key and no GPU. Nothing is sent
to the maintainer or to any analytics service; mojulo's only log is a local record of its own tool
calls, which you can turn off.

This plugin starts the open-source mojulo MCP server (mojulo 3.3.0, which Claude Code installs from the
lockfile the plugin ships, `package-lock.json`, when you add or update the plugin). It adds a skill
that tells Claude to start from mojulo's routing index, and a skill for each way in: make a character,
design a game, design an object, make a 3D exhibit, design a building and design an interior, each
loaded when you ask for that thing in your own words (or by name, as `/mojulo:design-game`). It also
adds two subagents that make your usage limits go further: `mojulo-runner` runs light, decided
calls (exports, measures, lists) on Haiku, and `mojulo-maker` writes or revises one recipe on
Sonnet, while design (games, plans, publications) stays with your main session. Each subagent can
call only the mojulo tools its tier allows. Nothing in this folder runs code of its own: no hooks, no scripts. The server is the npm package built from
[github.com/zombico/mojulo](https://github.com/zombico/mojulo). It works in Claude Code and in
Cowork sessions on your computer, and needs Node.js 22.14 or newer.

The plugin build of mojulo leaves out the handoff tools for AI image, voice and mesh generators.

## Install

From the plugin directory: in the Claude app, open **Customize > Plugins**, find Mojulo and add
it. Claude Code sessions signed in with the same claude.ai account (Claude Code 2.1.273 or later)
load it as `mojulo@synced`.

From this repository, in Claude Code:

```
/plugin marketplace add zombico/mojulo
/plugin install mojulo@mojulo
```

If both are installed, Claude Code loads the marketplace copy and skips the synced one, so there is
only ever one mojulo server. Start a new session and ask "what is mojulo?".

If you already set mojulo up with `mojulo init` or `claude mcp add`, remove that registration so
you do not run two servers with every tool twice:

```
claude mcp remove mojulo -s user
```

## Where it runs

- **Claude Code**, in the terminal, the desktop app or an IDE.
- **Cowork sessions that run on your computer.** The server is a local process, so it starts
  wherever Claude runs on your machine.
- **Not in a plain claude.ai chat.** Chat does not start local MCP servers; the skill says so and
  installs nothing.

## Requirements

- **Node.js 22.14 or newer**, with `node` and `npm` on the `PATH` Claude sees.
- **About 350 MB of disk**: about 260 MB installed in Claude Code's plugin cache (the package and its
  dependencies) and the npm cache beside it. Adding the plugin downloads about 85 MB from
  registry.npmjs.org, the 11.6 MB package included (measured for 3.1.1 on Linux x64); Claude Code
  installs it once per plugin version, and later sessions start at once. The 3.3 package is about
  twice that size (a 22 MB tarball; the install is measured again when 3.3.0 is published), so on a
  slow link see [If the install doesn't finish](#if-the-install-doesnt-finish).
- **For renders** (motion, proving a game level can be finished, a PNG still): a Chrome, Chromium,
  Microsoft Edge or Brave you already have, or `MOJULO_CHROMIUM` naming one. **For MP4**: an ffmpeg
  you already have, or `MOJULO_FFMPEG`. The plugin never downloads either; without one, the tool
  that needs it says so and the rest of mojulo works.
- No account, no API key, no GPU. Game engines, Blender and slicers are optional, and mojulo never
  installs them.

## Try it

With nothing in mind yet, ask "what is this?": Claude offers five ways to start (a character, a game, an
object, a 3D exhibit, or a home or a room) and the skill for each takes it from there.

Each of these works on a fresh install. The result names the file it wrote under
`~/.mojulo/data/`.

- "Model a ceramic coffee mug about 9 cm tall with a handle, and export a print-ready STL."
  Claude mints a measured object study and exports `model.stl` at true scale (and `model.glb` if
  you ask).
- "Compose a small walkable harbour town and export it as one HTML page I can open offline."
  You get `world.html`, which opens from your disk with no server and no network.
- "Make a tiny level with a few coins to collect and export it as a Godot project."
  Claude mints the level as a world with a collect-then-exit rule, proves it can be finished by
  playing it through in your installed browser, and writes a Godot 4 project folder.

Then keep going in the same conversation: "make the handle thicker", "add a lighthouse", "move the
exit further away". Claude edits the stored recipe in place and re-exports.

## What it installs, fetches, runs and writes

Nothing is sent to the maintainer, to any analytics service or to any LLM provider: the plugin
build has no door that takes an API key. Starting the server makes no network call. Everything
below happens only on the action named.

| Kind | What | When |
|---|---|---|
| Installs | `mojulo@3.3.0` and its dependencies, exactly as `package-lock.json` names them (versions and integrity hashes, which npm checks), from registry.npmjs.org, into Claude Code's copy of the plugin, with install scripts off | When you add or update the plugin, by Claude Code itself; the plugin carries no installer of its own |
| Fetches | A version lookup on registry.npmjs.org, anonymous | Only when Claude calls `check_for_updates` |
| Fetches | The dashboard, `mojulo-ui@3.3.0`, from registry.npmjs.org, once | Only when you open it yourself: `npx -y -p mojulo@3.3.0 mojulo-ui` announces the download first and refuses it under `MOJULO_UI_NO_FETCH=1` |
| Fetches | The search runtime (npm) and its model (about 130 MB, huggingface.co) | Only when you run `npx -y mojulo@3.3.0 install recall` in a terminal. The server never fetches it on its own; without it, search ranks by words |
| Never | Chrome for Testing, ffmpeg, three.js from a CDN | Renders use your installed browser, MP4 encodes your installed ffmpeg, and an exported page carries its own three.js |
| Runs | A headless browser (the one you have), ffmpeg (the one you have), `git` | Renders and encodes on the action that needs them; `git` only when you ask Claude to save a recipe (`save_recipe`): local commits in `~/.mojulo/data/cookbook`, with your git identity and no remote. It never pushes |
| Runs, only if you set it up | Blender, the `claude` CLI, app processes | Blender through `npx -y mojulo@3.3.0 script …` from a terminal; the `claude` CLI when `MOJULO_AGENT_RUNTIME=claude-code-headless` is set; apps inside the opt-in app runtime (`mojulo-app-runtime`), which the server never starts itself. Godot, Unity and Unreal are never started |
| Writes | `~/.mojulo/` (or `$MOJULO_HOME`) | The database, your recipes and cookbook, exports under `data/outcomes/` and `data/exports/`, preview caches, and the opt-in search runtime |
| Writes | The OS temp directory | While a headless browser or an MP4 encode runs, removed afterwards (a Blender bake leaves its `moj-bake-*` folders) |
| Writes | A folder you name | Only for `install_scaffold`, which writes an app there, `.env` included |
| Logs | The local tool-call log (below) | Every call, on your machine only |

The headless browser keeps its sandbox on macOS and Windows; on Linux it retries once without it if
a sandboxed launch fails with one of Chrome's sandbox errors (or starts without it as root), and
says so on stderr. Minting or editing a world, scene or solid renders a preview in the background
with an installed browser and skips when there is none; `MOJULO_DISABLE_SCENE_WARM=1` turns that
off.

Claude Code installs the plugin's packages with their install scripts off, and none of them needs
one: the SQLite and image libraries arrive prebuilt for your platform.

Claude may write its own files through Claude: if you ask for a connected-service workflow, Claude
may write a skill under `.claude/skills/`, naming the path first, under Claude Code's permission
prompts. Mojulo never edits your Claude settings. `mojulo init`, which wires other MCP hosts, runs
only if you run it yourself; with the plugin installed it leaves Claude Code's config alone.

### The local tool-call log

Each tool call adds a row to the database in `~/.mojulo/`: the tool name, start time, duration,
status, the argument names and their size (never the values), truncated error text, and the MCP
client's name, version and session id, plus one line on the server's stderr, which Claude Code may
keep in its MCP log. Rows older than 30 days, or beyond 50,000, are deleted at startup. It never
leaves your machine; Claude can read it with `get_tool_ledger`. To turn it off, set
`MOJULO_MCP_TELEMETRY=off` in the environment Claude Code starts with. The values are stored only
if you set the debug flag `MOJULO_MCP_TELEMETRY_CAPTURE=full`, which also keeps each call's
arguments and result (up to 4 KB each) in the same local rows; it is off unless you set it.

### Code that runs with your privileges

- A recipe that carries a `program` (the code door: `mint_solid` with `kind: 'code'`, or a
  workbench `program`) is JavaScript that runs inside the server when it is minted, edited, rendered
  or exported. Its `node:vm` context keeps it deterministic; it is not a sandbox. Treat a recipe
  someone else wrote that carries a program as code.
- `MOJULO_RECIPE_BOOK` (deprecated in 3.1.0; the recipe book now ships bundled), if you set it, points
  at a local clone of a recipe book whose `builder.js` files are imported when the server starts.
  Point it only at a book you trust.

## Privacy policy

The privacy policy is at [mojulo.ai/privacy](https://mojulo.ai/privacy). In short: what you make,
and the tool-call log above, stay on your machine until you delete `~/.mojulo`; the log keeps 30
days or 50,000 rows. Nothing reaches the maintainer. The fetches in the table above carry none of
your content.

## Upgrading from 2.x

- The chatbot factory is no longer part of mojulo as of 3.0 and is moving to its own project.
  Earlier 2.x versions that include it are unmaintained and have known security issues. The 2.x
  line gets no more releases. Its old tool names answer with that notice instead of running.
- **Saved provider keys become unreadable to 2.x.** The first time mojulo 3.0 reads the provider
  keys a 2.x install saved (for example `mojulo-config list`, `mojulo init`'s key prompt, or the
  dashboard's key settings), it re-encrypts them under a per-install key at
  `~/.mojulo/secret.key`. 2.x cannot read them after that. Back up `secret.key` with the database;
  without it 3.0 cannot read them either.
- Your recipes, cookbook and exports carry over as they are. A home a 2.x install used may also hold
  `data/artifacts/`, where the chatbot factory kept each bot's `.env` with its provider key in plain
  text; 3.0 never reads it, and you can delete it.
- This plugin now pins `mojulo@3.3.0` instead of running whatever npm has newest. Plugin releases
  move that pin.

## Updating and removing

The plugin pins one mojulo version. To update, update the plugin (`/plugin`, then mojulo), then
restart the session; don't start another mojulo version on the same `~/.mojulo/` beside it. Claude Code
keeps each plugin version's packages in its plugin cache and removes an old one 14 days after an
update. The 3.1 plugin installed into `~/.mojulo/plugin/`; once you have updated, you can delete that
folder. To remove everything: uninstall the plugin and delete `~/.mojulo/`.

## If the install doesn't finish

Claude Code gives a plugin's package install 60 seconds. On a slow link the download can take
longer; the plugin then loads without its server, and `/plugin` shows a note that its packages are
not installed. Update the plugin from `/plugin` to run the install again: npm's cache keeps what
the last try downloaded, so the next one goes faster. If a desktop or Cowork session reports
`spawn node ENOENT`, the Node on that session's `PATH` is missing; a system install of Node from
nodejs.org fixes it.

## Links

- Privacy policy: [mojulo.ai/privacy](https://mojulo.ai/privacy)
- Terms: [TERMS.md](https://github.com/zombico/mojulo/blob/main/TERMS.md)
- Security and reporting: [SECURITY.md](https://github.com/zombico/mojulo/blob/main/SECURITY.md)
- Source and issues: [github.com/zombico/mojulo](https://github.com/zombico/mojulo)
- Support: [GitHub issues](https://github.com/zombico/mojulo/issues), or hello@mojulo.ai
- Publisher: Franz Ombico
