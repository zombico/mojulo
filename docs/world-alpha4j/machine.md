# Shared machine views

Run from the repository root with Node 22.14 or later. The entry point works without an installed database or a running MCP server.

```sh
node control/scripts/mcp-stdio.mjs machine
node control/scripts/mcp-stdio.mjs machine pcb governance
node control/scripts/mcp-stdio.mjs machine trace quay 3 --out machine.html
node control/scripts/mcp-stdio.mjs machine links earth
node control/scripts/mcp-stdio.mjs machine file control/lib/world/contracts.js
```

In a package built from this branch, replace `node control/scripts/mcp-stdio.mjs` with `mojulo`. Run without arguments after `machine` for the component IDs, trace lengths, group numbers and syntax. The JSON response identifies the selection. Add `--out name.html` for a portable inspector at that selection. Choose a fresh filename or explicitly pass `--force` to replace an HTML export.

The top bar copies the corresponding CLI call. It preserves the primary selection, including the step or file index. Search, pan, zoom and temporary filters stay local. Switching from a trace to the atlas focuses the receiving component. Use **Quay** for the original case study and **PCB → Quay fault** for an illustrative signal path through the proposed design.

## Evidence and maintenance

The names, routes, cases and component assignments are shared by the browser and command in `control/lib/machine/model.mjs`. A proposed exchange does not establish that an integrated runtime sends that message. The site decisions in the case viewer are frozen 4J observations. The file graph is historical. White marks indicate additional paths without an edge scan. Numbered steps, signals and groups start at one. Group zero means the full ring. File indices are zero-based within this snapshot.

The inventory comes from the approved Mojulo-Atlas.html. It contains only file paths, edge records, Alpha additions and the Quay rail decision history. To reproduce the packed asset from that original file, run the following from the repository root with the source HTML in the current directory.

```sh
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
const source = readFileSync('Mojulo-Atlas.html','utf8');
const data = source.split('const [files,edges,added,quay]=')[1].split(',original=')[0];
JSON.parse(data);
writeFileSync('control/lib/machine/snapshot.br.txt', brotliCompressSync(data).toString('base64')+'\n');
JS
```

Run `node --test docs/world-alpha4j/machine.test.mjs` to check the CLI, selection validation and output.
