# 1231 · Orientation 01 · The machine is the manual

Start from the verified 02 inventory at `4ac2138a`. This branch changes the agent's first encounter and the routing index. It leaves execution, the browser, saved worlds, tool count and the consolidation score untouched.

**Hypothesis.** An agent can choose a path from a small map of the simulation computer and learn the details from the installed tools while doing the work.

## First encounter

Run `mojulo orient` or read MCP initialization. Start with the intended change and what would count as evidence. If a route is clear, go straight to it. To look around use one of these equivalent calls.

```sh
mojulo call forward_context --json '{"path":"pcb"}'
mojulo call forward_context --json '{"path":"scene"}'
```

```js
forward_context({path:"pcb"})
forward_context({path:"scene"})
```

The six choices are scene, world, bind, character, object and game. A call without a path retains the full routing index. The path descriptions and examples are authored. Each route checks the registered tools, installed groups, active profile and role visibility. Its pack addresses and top-level required fields come from the installed definitions. The map describes responsibilities, not a trace of executing code. A listed tool can still require an optional runtime, a browser or additional permissions.

## Control

Use the Node 24 packed core and world runtime from this branch in the isolated layout from [the six-call study](../../1228f/loop/README.md). Copy that study's unchanged `visit.py` beside `kit/`. Both package binaries must be available under `kit/studio/node_modules/.bin`. Set MOJULO_CHROMIUM to the test browser. From this checkout run

```sh
python3 research/1231/orientation/replay.py /absolute/path/to/study 1
```

The final argument selects four unused visit slots starting with an odd number. Each visit reads the PCB and one path. The script parses the worked calls from the returned instructions and uses the returned pack addresses. The scene exercise spends four further calls on creation, observation, revision and observation. The world exercise lists, creates, inspects and learns from Ren with the current clocks. Check the returned state. A separate reopen is outside this budget.

## What would establish transfer

Give fresh agents the same unfamiliar request, budgets and installed tools across both entry points. Compare the original introduction, the new map alone and the map with an optional worked path. Record chosen operations, checks, corrections, context cost and observed changes to the same saved project. A direct replay tests executability. It cannot tell us whether an agent will choose the right route independently. Keep these controls separate from the original F07C commissions.

## Recorded 31 December 2026

The local 3.3.0 core packed with world runtime 4.0.0-alpha.52 completed four scripted six-call visits on Node 24.24.0 using the 1228f visit adapter and software Chromium. The two scene visits produced identical PNG files for corresponding frames. Only the marker paint changed in the recipe and 17,122 out of 518,400 pixels changed. In both harbour visits Iva learned signals from Ren at the quay, advanced one turn and cleared the Tower entry requirement. No agent selected these tasks unaided.

| Opening | Phase 02 bytes | Orientation bytes |
| --- | ---: | ---: |
| Direct MCP | 5,446 | 3,321 |
| Packed MCP | 6,167 | 3,571 |
| CLI | 7,993 | 5,480 |

These are UTF-8 sizes of the instructions for the same installed command name. The tool list and later calls cost extra. The map costs 1,036 bytes, the scene guide 1,347 and the world guide 989 before transport. Read the guide directly when the task is clear. The total cost depends on which path the agent actually reads.

## Routing and limits

A save-resumption question was missing from the routing fixture. With a generic Prime World card, keyword retrieval returned three unrelated tools for that new question. Giving the card a concrete harbour example brought prime_world into the top three. The final local lexical check found the expected entry in the top three for 166 of 182 fixture phrases. This includes the question used to revise the card. It is a routing regression check, not independent evidence of agent understanding.

The candidate also shortens the character entry description, points game links to the CLI game viewer, and synchronizes the generated plugin guidance for Prime World. These changes affect text presented to operators. The underlying tools, saved data and renderer are unchanged.
