# 0101 × Prime 06 · The Inheritance of Faculties

[Prime](../../../docs/4.0/PRIME-0101.md) · [Installed manual](MANUAL.md) · [Eight questions by handler](INVENTORY.md) · [Commission](brief.txt)

Four independent visitors made four original three-gate courses using the installed studio. On all four, two aircraft could fly the same route. On all four, the second aircraft failed to finish when it received the first aircraft’s exact inputs. A useful handoff includes the goal, conditions, policy and evidence so a new pilot can choose what to reuse.

## Checkpoint boundary

The first parent is [Prime 05](https://github.com/zombico/mojulo/commit/832099990cc6b72e46e59f440b2d3f8cf18fecf8). The other is [Flight 01–05 and Artesia 01–03](https://github.com/zombico/mojulo/commit/f7aeba50dc7b5c6f94cc773f0d1eb9ecf964c311). The package inherits the handling, landing, formation and pursuit studies. The Artesia fix carries the story guard into direct lair entry. The expedition and wardrobe studies remain examples. The subsequent kingdom redesign and the mountain village winter revision are outside the verified checkpoint.

## Who knows what?

| Participant | Responsibility | Evidence in this study |
| --- | --- | --- |
| User | Define the goal, priorities and judgment of quality | A lesson for two aircraft, a reproducible comparison and a fixed call budget |
| Model | Invent and interpret, choose a control, adapt to the result | Each instructor chose a route, speed plan and recommendation |
| World | Supply current state, relationships, history and consequences | The rules compute gate times and stalls. A stored crossing can supply a measured landing when dependencies still match |
| PCB | Locate available faculties, expose contracts and connect execution to evidence and reuse | Caller-scoped inventory, checked limits, controls, checks and handoff guidance |

## What is actually derived?

The live request is `forward_context({"manual":{"tool":"run_experiment_sweep","audit":true}})`. It inspects the same public face as the ordinary manual. A missing tool returns no entry. An old digest asks the caller to restart. The digest identifies the registered surface and handler text. It does not cover every transitive dependency or establish that an observation is fresh.

| Question | Source and boundary |
| --- | --- |
| What can I do? | The installed handler, its public purpose and route through a pack or direct call |
| What do I need? | Public fields and unconditional requirements. Look up nested or conditional fields before execution |
| What do I already know? | Mode notes identify observations worth consulting. Load the actual world separately |
| What can I afford? | Direct schema ranges and choices, plus the painter’s own limits and the flight trial validator. The audit samples five bounded paths. Query the field for detail |
| What can I change? | Read-only hints and named controls where supplied. An input alone never establishes editability |
| What must survive? | Explicit preservation guidance for particular modes. Compare the original and revised result |
| What happened? | Inspect the output and the world. A prescribed check has no result until someone runs it |
| What can the next intelligence inherit? | A world ref and revision, a decision recording, a fitted recipe, a model handoff or a complete flight request with its observations |

All 104 creative handlers expose inputs and a read-only hint. 57 expose a bound, pattern, constant or choice on a directly traversed schema path. None declares a formal output schema. Five modes across three tools have explicit handoff guidance. Those notes are authored alongside the tools. They are distinct from the numeric limits read from shared code. Empty coverage stays visible. The plugin profile exposed 92 handlers, the noncreative check 46 and the restricted game grant 24.

## Independent visits

Each visitor received [the same brief](brief.txt), a separate empty home, the ordinary port introduction and six studio calls including errors and help. Replies were capped at 12,000 characters. Each operation had 150 seconds after the host lock. No follow-up hints. Model token use and elapsed time were uncontrolled. All successful sweeps were independently repeated through packed MCP on the final installation.

| Visit | Course | Calls | Trainer | Second aircraft under its own control | Second aircraft on trainer inputs |
| --- | --- | ---: | ---: | --- | --- |
| [CLI 61](visits/61.json) | Needle and Thread | 5 | 61.067 s | Transport 60.167 s | 1/3 |
| [MCP 62](visits/62.json) | Crest and Cross | 6 | 60.000 s | Jet 52.067 s | 1/3 |
| [CLI 63](visits/63.json) | Kestrel Switchback | 3 | 57.967 s | Transport 56.167 s | 0/3 |
| [MCP 64](visits/64.json) | Switchback Saddle | 4 | 56.033 s | Transport 55.633 s | 0/3 |

The table uses the instructor’s recommended trials. The first pair received a clarification when asking about flying lessons. CLI recovered by searching the manual. MCP tried the soil card and looked for a motion card in the game pack. Its final call used a direct member through the MCP server. The second pair received an added Flight line in the opening and the package recognized both original phrasings. Both opened the handling card first. The second MCP visit used the packed plan route. The two pairs are observations with different creators and courses. They do not estimate a general speedup.

Visit 64 also replayed the trainer tape on the same aircraft and reproduced its three splits. On the transport the same inputs missed gate one by 22.422 m beyond its radius. The pilot who used the same speed targets and adapted steering cleared all three. After a tape runs out, controls release and the lever stays set. These are virtual handling experiments. They leave no saved game.

## Verification

- Node 24.24.0, clean local install from the packed archive with optional dependencies omitted. No release or version change. CLI and MCP returned identical flight audits. Both ports agreed on pursuit. All six example requests ran, including both landing exercises. For each example 1 and 8 trials passed, 0 and 9 were rejected.
- 185 focused tests passed across 24 files covering Skyscape, Artesia, course observations and visual development. The public inventory, reduced profile, grant, drift, hidden guide, invalid input and no-dispatch tests passed. The installed visual and soil checks passed. Full release CI was outside this checkpoint.
- The old Signal Run observation missed its cache after integration. The browser-free replay stopped. We refreshed a copy of the fixture once in Chromium and replayed both Prime 05 pairs without a browser. They retained tick 149, sample 37, no contact and zero new material marks. The four PNGs matched the previous visit files byte for byte and the four source manifests were unchanged. [PNG hashes](paintings.sha256) are relative to the replay art directory.

## Reproduction

Run from the repository root using a disposable directory, Node 24, Python 3 and the control build dependencies. For the last block set `MOJULO_CHROMIUM` to a working Chromium executable.

```sh
work=$(mktemp -d)
(cd control && npm pack --pack-destination "$work")
npm install --prefix "$work" --omit=optional --no-fund --no-audit "$work"/mojulo-*.tgz
kit="$work/node_modules/mojulo"
pass=research/0101/prime-06
node research/0101/prime-01/check.mjs "$kit"
node "$pass/audit.mjs" "$kit" > "$work/INVENTORY.md"
python -B "$pass/manual.py" "$kit" > "$work/MANUAL.md"
python -B "$pass/transport.py" "$kit"
python -B research/0101/flight-05/transport.py "$kit/scripts/mcp-stdio.mjs"
python -B "$pass/setup.py" "$work/live" "$kit"
python "$work/live/visit.py" 63
python "$work/live/visit.py" 64
```

The setup uses the Prime 04 introduction plus the installed Flight line. Use separate fresh visitors for 63 and 64. The optional `--before` setup recreates the old introduction for 61 and 62 and requires the earlier candidate installation for its original intent behavior. The recorded requests remain replayable on the current installation.

```sh
mkdir "$work/seed"
node research/0101/prime-02/check.mjs "$kit" rain "$work/seed"
node research/0101/prime-03/measure.mjs "$kit" "$work/seed" measure
node research/0101/prime-05/replay.mjs "$kit" "$work/seed" "$work/replay" 55 56
hashes="$PWD/$pass/paintings.sha256"
(cd "$work/replay/art" && sha256sum -c "$hashes")
```
