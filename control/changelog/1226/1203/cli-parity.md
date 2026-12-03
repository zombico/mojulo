### The CLI keeps up with MCP: images, host, links and a faster start

`mojulo call` already ran every tool through the same dispatch as MCP; four things were lost on the way to a shell.

- **Images arrive as files.** A result's images (the UI board a world's play gate asks the operator to approve, an art
  board, a character's views) were dropped, so the agent was told to show an image it never got. The CLI now writes
  each one under `<outcomes>/cli/` (named by its content) and names the file after the result's text, to be read.
- **The CLI knows its host.** `MOJULO_HOST` now sets the session's host the way `initialize` does over MCP, so model
  tiers, a requirement's job agents and structured results follow it. Claude Code's shell is recognised without it
  (`CLAUDECODE=1`), and Claude Code on the web as the box (`MOJULO_SURFACE=box`); a variable that is set wins.
- **Dashboard links get a way in.** A result that names dashboard paths (`/outcomes/…`, `/api/sketches/…`,
  `/sketches/…`) adds a note on stderr: the file on disk for an outcome, `mojulo script view` for a game or level (its
  `--out` in a box). The result's own text is unchanged.
- **A faster start, for the CLI and the stdio server.** Node's compile cache keeps compiled modules where Node keeps
  them (`node-compile-cache` in the OS temp directory; `NODE_DISABLE_COMPILE_CACHE=1` turns it off), and the `@/` loader
  runs on the main thread where Node has `module.registerHooks` (22.15 and later). A light call went from about 2.3 s to
  about 1.25 s.
