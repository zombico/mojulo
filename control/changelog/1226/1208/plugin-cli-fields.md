### The plugin's CLI shape keeps only the plugin.json fields Claude Code reads

- **`plugin-cli.mjs` picks the fields it writes** (`PLUGIN_FIELDS`: name, displayName, description, version, author,
  homepage, repository, license, keywords) rather than copying the MCP shape's plugin.json less `mcpServers`. The
  Claude plugin directory refuses any field Claude Code does not read, and none of its own extras allow, from an
  organization that is not Verified; the MCP shape's `network`, which Claude Code ignores, was the one field that
  held back the 3.3.0 submission. A field added to the MCP shape later stays behind too.
- `claude-marketplace` is regenerated for 3.3.0 without it, and `claude plugin validate --strict` passes on the
  marketplace and the plugin. The MCP shape's plugin.json is unchanged.
