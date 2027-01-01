# 0101 × Prime 01 · Inventory

[Generated operating manual](INVENTORY.md) · [Registry comparison](check.mjs) · [Installed visit](visit.py) · [Prime](../../../docs/4.0/PRIME-0101.md)

**Can the PCB explain the tools available to this caller?** The [earlier faculty inventory](../../1231/12/README.md) already read the registry and checked whether it had changed. This pass gives a caller the same view from the studio's orientation tool, without requiring a world save, world runtime or access to the game pack. The offline architecture atlas stays historical.

## Read the installed manual

```sh
mojulo call forward_context --json '{"manual":{}}'
mojulo call forward_context --json '{"manual":{"pack":"pack_game"}}'
mojulo call forward_context --json '{"manual":{"query":"painting"}}'
mojulo call forward_context --json '{"manual":{"tool":"design_game"}}'
mojulo call forward_context --json '{"manual":{"tool":"design_game","field":"rehearse.painting"}}'
mojulo machine manual
```

MCP takes the same JSON through `forward_context`. The last command is local. It checks the package bin declarations and the actual script allowlists. It neither starts workers nor tests their dependencies.

- Request `offset:0` to enumerate all tools. A page contains at most ten. Keep the same query and pack, set offset to the returned next value and include digest. Stop at null. On stale, start again. The digest covers the visible descriptions, schemas, links, annotations, pack and handler source text. It cannot detect every change inside a helper, worker or closure.
- Search uses literal case-insensitive words across public names, titles, pack, description, property paths and declared options. Every word must match somewhere on the same tool. A result can give one matching field and a vocabulary link. Inspect a nested field with dots and use `.[]` for an array item. Query is separate from English intent selection.
- Read the returned pack, tool and args of a guide as a suggested vocabulary lookup. The caller chooses whether to follow it. The manual itself never calls another handler. A tool-level annotation describes the whole tool. Individual operations can have different effects. Inspect the full help for conditional inputs.
- Member names are counted once under their home pack. Dispatchers, retired names, unlisted aliases, internal functions, vocabulary cards and selector values do not inflate that count. Some operations have code-defined detail beyond the transport schema. The inventory reads the rehearsal validator's nested schema and Prime World's operation table directly.

## Observed against the extracted package

| Caller or installation | Public handlers | Largest unfiltered ten-row page, characters |
| --- | ---: | ---: |
| Creative, local operator | 104 | 1,195 |
| Claude plugin profile | 92 | 1,162 |
| Recall without creative | 46 | 1,132 |
| Delegate with game grant only | 24 | 1,065 |

The base opening changed from 3,829 to 3,291 characters. The 247-character packed transport explanation is additional. The creative inventory opens in 871 characters in the measured build. The old and new inventories both reported 104 handlers. None of these handlers published a top-level output schema. Outputs remain unknown until declared or observed.

The comparison read every creative and plugin entry against the corresponding visible tool definition. It checked pack membership, missing and replaced handlers, a stale digest, access changes, hidden guide targets, invalid inputs and the legacy inventory. A substituted handler that throws on execution was discoverable without being called.

The 27 earlier English briefs returned the same guidance as the pre-inventory baseline through the packaged CLI and MCP dispatchers in one process. This includes the known requests for clarification. The new keyword search is an additional way to find a faculty. The package file checks passed. The broader changed-file and critical test runs were killed before completion.

## Two five-call visits

The driver started with **painting** or **rain soil** and took the first match. Each visit read the search result, inspected the matched field, fetched its vocabulary card, executed an example and revised one cause. The pack and tool addresses, field and card IDs came from the live manual. The driver knew how to read the cards and chose the edits. Separate diagnostics collected the catalogue and compared the CLI painting lookup with packed MCP.

| Visit | Changed | Preserved |
| --- | --- | --- |
| Painting | Set the sail's opacity to zero. Visible coverage fell to zero and the final PNG changed. | Ground and transparent parts were byte-identical. |
| Ground | Remove rain from a one-event history. The measured wetter area returned to zero. | All other conditions, including the seed. |

These exercises verify two paths. They do not establish that all tools run, that an independent agent would choose these queries, or that a painting automatically inherits terrain or gameplay. Natural-language routing and long-term continuity require separate tests.

## Reproduce

Use Node 24 and Python 3 on Linux or macOS. Supply a trusted package directory with dependencies available. Run from the repository root. The scripts create disposable homes and in-memory databases. Registry mutations stay in the comparison process.

```sh
node research/0101/prime-01/check.mjs "$PACKAGE"
python3 research/0101/prime-01/visit.py "$PACKAGE" > /tmp/prime-inventory.md
diff -u research/0101/prime-01/INVENTORY.md /tmp/prime-inventory.md
python3 research/0101/prime/check.py "$PACKAGE"
```

The recorded package came from `npm pack` with local dependencies. The package version remains 3.3.0. The [pre-inventory reference](https://github.com/zombico/mojulo/commit/6d3170d0fecb2c48b4dd0000cc4f3823774e6cd7) isolates the change.
