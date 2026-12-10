### The plugin's CLI shape for the directory: the live 3.0 server kept unchanged, the skills on this version's shell

- **`plugin-cli.mjs` picks the fields it writes** (`PLUGIN_FIELDS`: name, displayName, description, version, author,
  homepage, repository, license, keywords, mcpServers) rather than copying the MCP shape's plugin.json. The Claude
  plugin directory refuses any field Claude Code does not read, and none of its own extras allow, from an organization
  that is not Verified; the MCP shape's `network`, which Claude Code ignores, was the first finding on the 3.3.0
  submission. A field added to the MCP shape later stays behind too.
- **The CLI shape names mojulo's MCP plugin, never its install steps.** The directory refuses text that has Claude or
  the person add an MCP server the plugin does not declare. The READMEs and the main skill gave the MCP plugin's
  `/plugin marketplace add` and `/plugin install` commands; they now name it and point to the repository's README,
  which says how. A test refuses install steps for a server anywhere in the tree.
- **The live listing's server, kept exactly as it is** (`LIVE_MCP_SERVERS`: `npx -y mojulo@3.0.0`, as mojulo 3.0
  declared it). The directory's listing is mojulo 3.0 with that server in use, and it accepts a local server from an
  unverified organization only unchanged from the live version: a CLI shape with no server, and with no MCP text at
  all, was refused for "MCP servers that can't be accepted automatically". So the shape carries 3.0's server as is,
  and makes the skills and a subagent the driver of new work:
  - every skill says the session's `mojulo` tools are mojulo 3.0, kept for work begun with it, and that new work runs
    on this version from the shell, never by searching for or loading the 3.0 tools;
  - every skill's `allowed-tools` pre-approves this version's own command (`Bash(MOJULO_HOST=claude-code npx -y
    mojulo@<version> *)`) while it runs, so the shell needs no prompt per step where the 3.0 tools would need none;
  - a shell-only subagent, `mojulo-maker` (`tools: Bash, Read, Write, Glob`), so delegated work cannot reach the 3.0
    tools at all.
  Both versions keep the work in `~/.mojulo/`: 3.0.0 opens a database 3.3.0 migrated, and each reads the other's rows.
- Seen in a headless session with the plugin loaded (`--plugin-dir`, the 3.0 server connected beside the skills and
  the subagent): asked to use mojulo for a printable mug, Claude took the `design-object` skill and made it with
  `npx -y mojulo@3.3.0` alone, never loading a 3.0 tool. Claude Code 2.1.288 did not apply a skill's `allowed-tools`
  in a headless `-p` run (the docs say it pre-approves; not seen here); an ask that does not name mojulo went to
  OpenSCAD instead, as it would with any shape.
- `claude-marketplace` is regenerated for 3.3.0 with all of it, and `claude plugin validate --strict` passes on the
  marketplace and the plugin. The MCP shape is unchanged.
