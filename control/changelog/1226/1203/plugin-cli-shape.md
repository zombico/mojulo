### The Claude plugin in a second shape: skills that run mojulo from the shell

The Claude plugin directory takes no local code from an organization it has not verified: no MCP server it starts, no
package or lockfile, no hooks. Its listing is the earlier 3.0, which predates that rule and cannot be updated there.

- **`scripts/plugin-cli.mjs`** writes the plugin's CLI shape from the same sources as the MCP shape: plugin.json without
  its server, the start skills from the routing cards, the main skill's description. Its skills have Claude run
  `npx -y mojulo@<version> call …` with `MOJULO_HOST=claude-code`, each command shown to the person, and call
  mojulo's MCP tools instead when the session has them. It holds Markdown, JSON and a PNG icon only, and passes
  `claude plugin validate --strict --profile directory`. It refuses a version before 3.3.0, whose CLI the skills
  describe. The tree is published on its own branch (`claude-marketplace`), never kept beside the MCP shape.
- **The README** says the Claude app's plugin directory lists 3.0 and that this version comes from this repository's
  marketplace (`/plugin marketplace add zombico/mojulo`); with both installed, the marketplace's copy wins.
