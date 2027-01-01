# 0101 × 15B · The Price of Waking the Machine

Can the PCB tell how much of Mojulo to wake before accepting work? For five kinds of self-contained request, it can choose which code to load, reuse or release and when to wait. The list of safe routes and the initial costs are supplied by us. The machine reads actual memory and adjusts its decisions as it goes.

**Keep the small path for headless work.** In three paired runs it returned the same ten answers every time while using about 78% less peak resident memory. Keep a studio that's already open for interactive work. After the first answer the studio finished the remaining nine requests faster twice.

## What changed

`mojulo machine run` accepts a stream of local sweep inputs before the studio registers its tools. Use a build from this branch. From the repository replace `mojulo` with `node control/scripts/mcp-stdio.mjs`.

```sh
printf '%s\n' '{"gameplay":{"preset":"third-person-sword"}}' |
  mojulo machine run --memory-mib 160
```

Supply one JSON object per line, up to 64 KiB per line. The only top-level key selects an existing function. No AI calls, world store, external references or rendering are required. The ordinary CLI and MCP retain their existing behavior. Other operations still need those entry points.

| Input | Code the worker loads | Initial load allowance | Work per request |
| --- | --- | ---: | ---: |
| model, inherit, resume | Concept simulation | 4 MiB | 12 MiB |
| play | Choice rehearsal | 8 MiB | 16 MiB |
| gameplay | Sword rehearsal | 36 MiB | 32 MiB |

1. Measure the process and available memory. Leave 256 MiB for other activity. If a process budget was given, also subtract current resident memory from that budget and use the smaller amount of room.
2. Include 20 MiB for a new worker, plus the missing code and the cost of doing the work. Reuse one worker in order. Load each family only on demand.
3. If the estimate is too high, release any worker, measure again and calculate a fresh start. Defer if it still looks too expensive. Never silently open a full studio or simplify a request.
4. Compare memory before and after the operation. If growth exceeds the estimate, retain that growth plus 25% for the same family and start, extension or reuse case in this process. Release the worker if even the current work allowance no longer fits.

Each output line contains a status and, for a valid route, its decision record. An accepted operation returns the original result under `result`. A deferral returns no result. Resubmit it when there is room. Exit 0 means all completed, 2 means work was deferred and 1 indicates an error. Unknown or mixed routes fail. An oversized line stops the stream.

## Measurements

Linux, Node 24.24.0, isolated local CLI installation with this branch's sources. Measured process peak resident memory with Linux wait4, including the worker. Times are elapsed wall time. Each run used the same watch simulation, inheritance and continuation from phase 03, Mill Bridge from 12, then all six sword requests from 15 covering 29 trials. Tests compared whole parsed answers. No reduction in trial count or fidelity was allowed.

| Keep one process open for ten requests | Packed MCP | Machine run |
| --- | ---: | ---: |
| Median peak | 487 MiB | 108 MiB |
| Median time to first answer | 6.692 s | 0.397 s |
| Median time for next nine | 1.082 s | 1.339 s |
| Median time to tenth answer | 7.774 s | 2.074 s |

[Three paired runs](warm.json) alternated which process went first. Each row is a separate median. A preliminary run during other tests also favored the studio after startup, 2.250 s versus 3.012 s. Timing varied with host load. Opening a fresh process per request cost 463–473 MiB and 66.259 s total for ordinary CLI calls versus 58–97 MiB and 8.992 s total for the small path. These are developer workflow measurements. They say nothing about game frame rates.

| Budget on a single stream | Completed | Deferred | Measured peak |
| --- | ---: | ---: | ---: |
| Available memory only | 10 | 0 | 105 MiB |
| 160 MiB | 10 | 0 | 105 MiB |
| 96 MiB | 4 | 6 | 67 MiB |
| 32 MiB | 0 | 10 | 38 MiB |

At 96 MiB the first sword request had 30 MiB left and needed an estimated 68 MiB. Releasing the worker recovered only 6 MiB immediately. Restarting needed an estimated 88 MiB. The PCB measured again and deferred all six sword requests. See the [per-request decisions and cold runs](results.json).

**This is a soft admission check.** Node itself had already consumed 38 MiB when the 32 MiB check ran. The experiments imposed smaller budgets on a host with ample memory. Additional tests inject changes in available memory. No operating system limit was imposed. A different job can consume memory between checks. Transient peaks can exceed before-and-after samples, and safe jobs can be deferred. Real limits require enforcement outside the process. We have not established the minimum possible footprint or a model for arbitrary tools.

## Repeat

```sh
node research/0101/15b/check.mjs
python3 research/0101/15b/measure.py /path/to/installed/mojulo
python3 research/0101/15b/warm.py /path/to/installed/mojulo
node research/0101/15b/verify.mjs --plan changed critical
```

The Node check covers routing, reuse, changing capacity, release, retry, upward adjustment, failure handling and phase 15 result digests. The Linux comparisons require an installed CLI with dependencies, standard Python assertions enabled and enough headroom. Add `--write` to replace the observations.

The optional verification wrapper addresses the earlier collision between two large test jobs. Omit `--plan` to run the named suites one at a time, requesting one Vitest worker. The initial allowance is 4,608 MiB. It can rise to 125% of the observed drop in available host memory, sampled every 250 ms. Other activity contributes to that reading. The wrapper never removes tests to fit. It cannot coordinate independent shell commands. Use `--memory-mib 128 changed critical` to exercise deferral without starting either suite.

During the single-worker verification run, a separate planning check without a supplied budget read 3,907 MiB available. After the reserve, the 3,651 MiB remaining fell short of 4,608 MiB. The plan marked both proposed jobs ineligible. This was a live reading, with no second heavy job started. It illustrates the value of checking again before launch. Simultaneous checks in different processes can still race.

The changed suite registered the full studio and twice exceeded the existing 120-second setup timeout. The single-worker runs saw host availability fall by 3,802 and 4,085 MiB respectively. With only that hook's limit increased to 300 seconds in a temporary copy, all 36 CLI tests passed in 174.33 seconds. The repository timeout and assertions are unchanged. The small runner's own checks passed independently.
