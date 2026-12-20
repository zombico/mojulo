# Study 00.5 · The conceptual coprocessor

The PCB is a reference for rebuilding Mojulo. A station is a tracked file. A connection carries the kind of evidence that justifies it. Keep this board pinned while comparing alternative designs. A successful reconstruction preserves the relevant outcomes, even if its file graph looks completely different.

## First reading

Follow the weather card to compose_world and the GeoCube card to create_sketch. Their registration files take different routes to [world-scene.js](../../../control/lib/graph/worlds/world-scene.js). The former imports the resolver directly. The latter imports sketch-mint, which imports the resolver. On the reference revision, [compose-world.js](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/lib/mcp/tools/compose-world.js#L327) and [sketch-mint.js](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/lib/mcp/tools/sketch-mint.js#L876) also contain actual calls. Whether both calls receive the same revision is a separate question. Start Study 01 by checking the identities and overrides that reach this boundary.

The all-links view makes a reference-checking test look exceptionally central because its job is to read many files. Switch to Imports to remove test origins and declared text reads. Rank unique targets separately from repeated imports. The resolver has the widest outbound module reach on this revision. On the incoming side, inspect the sketches repository, Vexar and shared math. A dependency hub is a place to investigate, not a reason to delete or combine modules.

## Reproduction

Use a trusted checkout. The static pass executes the existing test selector helpers. The optional observation pass runs the named studies and tests. Use Node 24.24.0, Prettier 3.10.3 for the Babel parser and Sharp 0.35.6 for the GeoCube exercises. No production dependency changes. From the repository root, keep the instruments outside the frozen worktree.

```sh
tools="$PWD/docs/cosmos-composition/pcb"
work=$(mktemp -d)
git worktree add --detach "$work/source" 3b688c9ed04730010c71e4558fd048bda4c17d35
npm install --prefix "$work" --no-save prettier@3.10.3 sharp@0.35.6
export PCB_BABEL="$work/node_modules/prettier/plugins/babel.js"
cd "$work/source"
node "$tools/scan.mjs" "$work/static.json"
node "$tools/observe.mjs" "$work/static.json" "$work/observed.json"
node "$tools/render.mjs" "$work/observed.json" "$work/Mojulo-PCB.html"
node "$tools/trace.mjs" "$work/observed.json" routing-cards/weather.md worlds/world-scene.js
node "$tools/trace.mjs" "$work/observed.json" routing-cards/geocube.md worlds/world-scene.js
node "$tools/trace.mjs" "$work/observed.json" compose_world
```

Use a different clean revision to regenerate. The branch must contain the selector helpers and observation fixtures. The standalone HTML embeds the graph and does not need a server. Source links open the pinned revision on GitHub. The PNG button exports the canvas at its current zoom. Search for a registered name, path or card. Click a group, zoom in to select an individual pad, or inspect an incoming or outgoing link. The CLI resolves exact tool names to registration files. It returns the shortest directed file path, excluding catalyst mentions, or all incident evidence with one argument. A file can implement more than one tool.

## Evidence contract

- `files` is the sorted Git inventory, including assets. Indices are scoped to this revision. Join revisions by path and inspect renames separately. Every label shows visible files over total files. Grey pads are outside the selected evidence.
- `edges` tuples are [source index, target index, kind, one-based line, detail]. Line references are on the source except for reads, which cite TEXT_READERS in control/scripts/test-changed.mjs. Ribbons are grouped by ordered directory pair and coloured by source. Width is a capped square-root scale. Sector order and grouping are editorial choices in board.html. Within-sector edges remain in file detail.
- The parser visits tracked JS, MJS, CJS and JSX syntax. It resolves relative paths and the control @/ alias against tracked files. Static imports, re-exports, literal dynamic imports and literal require sites are distinct. External specifiers are counted separately. No guessing computed expressions, generated code inside strings, non-JS execution, shader bindings or database joins. `gaps` retains unsupported cases. Missing targets can be optional content packs or generated meshes.
- `declarations` identifies literal registerTool calls. The tier table is separate from this source inventory. Host filtering and computed registrations can change actual availability. Card entry names point to the registration file. Catalyst mentions use exact underscore-bearing registered name tokens, with no claim of invocation. Cosmos lowers are literal facet pointers. The tool named on a route is recorded along with its declaration line.
- `compare` checks unique importer and target pairs against the existing test graph within its own module set. At the reference revision, selector-only matches include embedded child programs and a comment. Parser-only matches include compact imports in wave-sand. The scanner changes no test selection.
- `runs` records each exercise's root files, passing test count and observed file indices. Empty lists mean V8 reported the file without a named hit. Other lists contain distinct function names with positive entry counts. Runtime lines are declared imports between observed files, never inferred call edges. The gallery does not establish live MCP, GPU, full gameplay or cross-provider behaviour.

## Checks and next comparison

Two clean scans and two observation passes matched byte for byte in the reference environment. Static SHA-256 was `78d1b4e162d1523545a691fdc4d0eca16ae5aad0f56d0b4924019939d3ab3fd0`. With observations it was `d0c4624f13faaf3583faddc1e8aaece7df3fbac332efc34ad620882351bc2203`. Runtime metadata may vary with environment. Compare fresh results before using these digests elsewhere.

For the reconstruction ladder, freeze the original and give a new agent the graph, the Signal Point task and the observations. Ask where to attach a shared change and what remains unknown. Compare its answers, files read, context and successful replay with a source-only control. Next draw alternative arrangements as proposals on separate boards. Require a working scoped edit, preserved exceptions and an independent handoff before accepting one. No reconstruction or architectural parity claim is made here.
