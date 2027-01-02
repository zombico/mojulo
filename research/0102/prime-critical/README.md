# 0102 · Prime Critical

This branch carries the [Prime 13 relationship guides](../../0101/prime-13-search/README.md) into a local candidate. The tested version is `4.0.0-prime.102`. It has no npm release. Use Node 24 or newer for world saves. The Studio can still guide other work on Node 22.14+.

## Try it

From a complete checkout, use a temporary project and a fresh home. Skip the build step if you already have the archive.

```sh
kit=$(mktemp -d)
npm ci --prefix control
(cd control && npm pack --pack-destination "$kit")
npm install --prefix "$kit" "$kit/mojulo-4.0.0-prime.102.tgz"
export MOJULO_HOME="$kit/home"
"$kit/node_modules/.bin/mojulo" orient
```

For MCP, start the same executable without arguments over stdio. Use the same home to reopen work. Do not interpret a runtime failure as an empty list. A bare checkout can run `node control/scripts/mcp-stdio.mjs orient` to see prerequisites.

The archive includes the runtime from the reviewed world file list. No separate package install or registry lookup is needed for that runtime. CLI orientation prints the running Node and absolute entry script so examples survive a change of directory. Prime owns the persistent `prime0102_embeddings` and `prime0102_fts` catalogue and its triggers. Stable retains its `meta_*` catalogue. The saved work stays in the same home. The small Markdown relationship index remains private to the process. Already pruned derived entries would need reindexing by their owning build.

## Installed verification

From the repo root, run `python3 research/0102/prime-critical/check.py "$kit/node_modules/.bin/mojulo"`. The POSIX check starts outside the project in two empty homes and invokes the printed command. It seeds 22 legacy rows per home. The MCP session uses pack_game. Each trial has six world calls starting with 24 gas. The sixth deliberately requests complete detail as an independent persistence check. Numbers below count UTF-8 bytes of response text, excluding MCP framing. The CLI rejection includes diagnostics.

| Port and template | List | Create | Inspect | Act | Stale retry | Full inspect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| CLI tandem | 766 | 1,004 | 1,004 | 1,004 | 104 | 101,205 |
| MCP pass | 765 | 583 | 583 | 603 | 92 | 203,772 |

Both retained all 22 legacy rows. Waiting in tandem and learning the signal in pass each advanced one tick and spent one gas. Replaying stale clocks did neither. The compact observation provides a full read handle. Omitted fields are unknown. Existing consumers keep full responses unless they request compact mode.

In nine separate MCP probes all six reported misses reached guidance, the ordinary game request kept its route, and a mixed request and a prohibition stopped. The season guide asks for the original if ambiguous and only offers journey-specific instructions conditionally. Guidance never dispatches a creation or edit. These are scripted regressions. The earlier independent visitors are recorded in Prime 13.

Compared with 9bf0627 the main preamble went from 3,397 to 3,299 characters. The flat list fell from 188,571 to 188,529 characters. Its old test ceiling was already below the parent, so the regression guard now allows at most the measured parent size. The packed list stayed at 29,769 characters.

Node 24.24.0 on Linux, offline npm install from cache with optional helpers omitted, memory-limited Node processes. The Node 22 check used a simulated version. The unavailable and mismatched package checks used isolated manifests. A dependency-free entry printed setup instructions without creating a home. The full test:changed run exceeded available memory. Focused suites ran with one worker and the native module loader.
