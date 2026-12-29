# Mojulo 4.0.0-rc.3 · Local Studio

Install, restore and continue a named world. This release candidate contains matching core, dashboard and world runtime packages. It runs locally and does not require an account. It is for evaluation on copies of your work. A private backup can contain confidential Studio data and private host files. Restore only trusted files. Keep them off public sites.

## Install

Use Node.js 24 with npm, Python 3.12 with SQLite on PATH, and a modern Chromium browser. Extract the complete kit in a new folder. Start the following commands there in a Bash shell. Allow at least 1 GB of free space per installation for npm staging and the installed files. The Linux x64 glibc installer uses bundled dependencies and works offline. On macOS or another supported POSIX platform, use `node install.mjs --registry` instead to let npm obtain the platform dependencies from its registry. Other platforms are unverified. The three candidate builds always come from this kit.

```sh
node install.mjs
export MOJULO_HOME="$PWD/my-work"
export PATH="$PWD/studio/node_modules/.bin:$PATH"
mojulo --version
mojulo-world --version
```

Repeat both exports in each new shell from the same folder. Use an absolute MOJULO_HOME. Use a different empty home for each test restore. Leave advanced directory overrides including SQLITE_PATH and MOJULO_DATA_DIR unset. Keep your work separate from the application. Do not run two writers during backup or recovery.

## Verify the installed world

The installer checks the runtime with an empty save root before it creates the final Studio directory. To verify all three entry points together, run the following command from the kit. It starts a local dashboard, uses a disposable operator home and removes its test saves on exit.

```sh
node world.test.mjs studio
node adapters.test.mjs studio
python3 recovery-tests.py studio
```

The first check creates a world in Studio, edits it with the CLI, teaches Iva through the agent, walks to the Tower in Studio and reopens the same turn. It checks refusal of stale writes and leaves a preview uncommitted.

The adapter check uses the installed CLI and local MCP server. It reads the available tools, requests each adapter and rechecks a route in a disposable save. The recovery check uses independent temporary homes. Neither test connects to an external AI service or changes your projects.

## Choose an agent connection

For a shell connection, put the installed commands on PATH as above and run `mojulo orient`. Use `mojulo call get_adapter --json '{"list":true}'` to see the cards. Use `mojulo call prime_world --json '{"op":"list"}'` to check the runtime and the saves in this home.

For a client that can start a local MCP process, run the command below from the kit after setting MOJULO_HOME.

```sh
node connect.mjs studio
```

Use its command, arguments and environment in your client. The command points to your installed Node and the bundled server. Keep those paths local. Regenerate them if you move the kit. This candidate prints manual setup instructions and leaves existing registrations alone. A marketplace plugin or remote server keeps its own version and files.

Ask for the tool list and call `forward_context`. With direct tools, use `get_adapter` and `prime_world`. With grouped tools, use `pack_catalysts` with `{"tool":"get_adapter","args":{}}` and `pack_game` with `{"tool":"prime_world","args":{"op":"list"}}`. Verify that the runtime source is `package` and its version matches this guide before continuing.

The shell host IDs are `chatgpt`, `claude-code`, `codex`, `grok`, `hermes` and `muse`. For Grok Build set `MOJULO_HOST=grok` or explicitly request the `grok-build` adapter. For ChatGPT Work with a local shell use `MOJULO_HOST=chatgpt` and `MOJULO_SURFACE=box`. An unidentified client gets the generic card. A card describes a workflow. Check the actual host for file delivery, previews, permissions and scheduling.

## Recover from a backup

Stop Studio and close other writers before restoring. Use an empty home. Replace the example file name with the path to your private backup. If you have no backup, skip to the next section.

```sh
mojulo script unpack-data ./backup.db.gz
mojulo call prime_world --json '{"op":"list"}'
```

Check that `runtime.available` is true and compare the restored world names with `refs`. If discovery fails, read `runtime.status` and `runtime.error` before retrying. An unavailable runtime cannot tell you whether saves exist. Run recovery once before opening Studio or calling the agent. If recovery fails, keep the backup, read the error and retry in another empty home. A nonempty write-ahead log prevents replacement while another process could be writing. A pre-4.0 database backup has no world catalog. You need a separate export to recover those worlds. Restoring over existing data moves the previous database and its named worlds aside together. This replaces the active workspace. It does not merge saves.

## Open a world

Use a name returned by the list command in place of `sample` throughout. Use the first command below only to create a new world from a playable HTML file or a public checkpoint. It will refuse an existing name.

```sh
mojulo-world --studio sample import ./incoming.html
```

You can inspect any existing save without spending a turn. The agent command takes a Studio name. The world tool needs the `--studio` flag or it will address a separate directory.

```sh
mojulo-world --studio sample look
mojulo call prime_world --json '{"op":"inspect","ref":"sample"}' > inspection.json
mojulo-world --studio sample export --browser before.json
```

The inspection shows the current tick, author revision, resident, gas, location, lessons and exits. Keep the latest tick and revision when acting. The example below is for a fresh harbour. Substitute real values from your own inspection. A refused action reports a nonzero exit status. Check the reason and inspect again. A refusal should leave the state unchanged. If an edit or move is stale, inspect again. A saved checkpoint includes the definition and history.

```sh
mojulo call prime_world --json '{"op":"act","ref":"sample","tick":0,"revision":0,"action":{"op":"walk","to":"Tower"}}'
mojulo call prime_world --json '{"op":"act","ref":"sample","tick":0,"revision":0,"action":{"op":"learn","from":"Ren","skill":"signals"}}'
mojulo call prime_world --json '{"op":"act","ref":"sample","tick":1,"revision":0,"action":{"op":"walk","to":"Tower"}}'
```

## Use the same world in Studio

```sh
mojulo-ui --port 3715 --no-open
```

Leave the process running and open http://127.0.0.1:3715/prime-world in a browser. Choose a free port and adjust the URL if needed. Select the named save. Check the resident, location and turn. Read the route requirements. Read each disabled action for its requirement. A clear physical path can still require a skill, weather or permission. Use enabled actions to act. Reload and reselect after an external change. Stop the server with Ctrl+C when done.

## Save your work

```sh
mojulo-world --studio sample export result.html
mojulo-world --studio sample export --browser next.json
mojulo script pack-data --out ./new-backup.db.gz
```

Choose fresh export names. The HTML includes the player and opens offline. In that browser copy use Save playable HTML to carry later progress. Import that file under a new name to return to Studio. The browser JSON is smaller and requires the matching runtime. A plain export to a JSON filename without `--browser` saves a layout and resets the visit on re-creation. Review public files for world or player information before sharing.

The private backup includes the control database and named Studio worlds. The receipt identifies separate uploads and bound mesh folders if present. Copy those separately. Standalone save directories outside Studio need their own private exports. Stop writers first. Backups are not encrypted. Retain a known good copy until you have verified a restore. Use `mojulo-world --help` or `mojulo help prime_world` for more commands.
