### The plugin's CLI shape for the directory: no server, no install steps for one, nothing pre-approved

- **`plugin-cli.mjs` picks the fields it writes** (`PLUGIN_FIELDS`: name, displayName, description, version, author,
  homepage, repository, license, keywords) rather than copying the MCP shape's plugin.json less `mcpServers`. The
  Claude plugin directory refuses any field Claude Code does not read, and none of its own extras allow, from an
  organization that is not Verified; the MCP shape's `network`, which Claude Code ignores, was the one field that
  held back the 3.3.0 submission. A field added to the MCP shape later stays behind too.
- **The CLI shape names mojulo's MCP plugin, never its install steps.** The directory refuses text that has Claude or
  the person add an MCP server the plugin does not declare (and a local one at all from an unverified organization).
  The READMEs and the main skill gave the MCP plugin's `/plugin marketplace add` and `/plugin install` commands; they
  now name it and point to the repository's README, which says how. A test refuses install steps for a server
  anywhere in the tree.
- `claude-marketplace` is regenerated for 3.3.0 with both, and `claude plugin validate --strict` passes on the
  marketplace and the plugin. The MCP shape's plugin.json is unchanged.
- **The CLI shape names no MCP server, not even its own tools.** The directory refused a version declaring none for
  "MCP servers that can't be accepted automatically": its skills told Claude to prefer `mcp__plugin_mojulo_mojulo__<tool>`
  when present, which is how Claude Code addresses a server named `mojulo` in this very plugin, and the main skill spoke
  of mojulo's MCP server. The skills now only run mojulo from the shell (someone with the MCP plugin has its own
  skills), the start skills' generated-by line names `plugin-cli.mjs`, and a test refuses any MCP mention in the tree.
- **A shell-only subagent, `mojulo-maker`** (`tools: Bash, Read, Write, Glob`), for delegated work of several mojulo
  commands; it names no MCP tool and pre-approves nothing.
- **Tried and refused: keeping the live 3.0 server beside the skills.** A version carrying mojulo 3.0's server entry
  unchanged (`npx -y mojulo@3.0.0`), with skills that pre-approved the pinned shell command, was refused outright: a
  local MCP server is accepted only from a Verified organization even unchanged from the live version, and so is any
  `allowed-tools` entry beyond Read, Grep, Glob and LS, a narrow one included. The shape stays without a server and
  without `allowed-tools`; a test refuses `allowed-tools` anywhere in it. What is left between it and the directory is
  the removal of the live listing's server, which only a reviewer can accept.
