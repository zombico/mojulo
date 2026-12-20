# Study 21 · Scheduling the virtual PCB

The same binding graph can support more than one execution schedule. In 256 paired comparisons, waiting for evidence before starting a second route finished sooner 214 times. Starting both routes eagerly won 21 times. The other 21 pairs tied. These are counts over a designed grid, not probabilities for production.

## Inspect a failure

Open Mojulo-Scheduler-21.html. Start with One misleading summary and select the orange B check. The provider returned a minimum of 97. The independent fixture contains a 72 at sample 52. The check fails at simulated time 3. The scheduler releases the fallback then, but it cannot reserve three scratch slots until time 5. B reads the records, verifies the 72 and reports a missed threshold. A's first route passes verification, so it never reads records.

The answer requires a complete window of 120 readings at 50 ms, all at least 90. A verified miss is a successful computation. A missing sample leaves the claim unverified. An endpoint with no eligible route is unsupported. The verifier knows the original fixture. Without a separate source of truth, a plausible lie may go undetected.

## What came from the PCB

The Study 20 generator is used unchanged. The ISA side supplies the candidate routes and profile catalogues. The compiler takes the viable routes for the requested fact, builds a PCB per route and checks the resulting binding against the ISA planner. Routes are ordered by bound profile count, then ID. The scheduler operates on jobs and never needs to know what a signal is.

The PCB identifies capable suppliers. The compiler supplies the procedure for reading and checking them. The host supplies task costs, worker limits, scratch reservations and exclusive resource keys. The graph alone cannot establish safe concurrency, duration or how to correct an error.

| Topology | Implementation |
|---|---|
| Sequence | Read before checking a receipt |
| Parallel | Dispatch independent sources to available workers |
| Fan-out and convergence | Split the request across four sources and collect one result per source |
| Conditional | Skip secondary work after a verified result |
| Feedback | A failed or incomplete check enables the next eligible route on a fresh connection to the same endpoint |

The correction path is finite. Each route is tried at most once. The scheduler rejects unbounded cycles, missing predecessors, duplicate job IDs and impossible resource reservations. A failure of one route does not invalidate a separately verified answer from another route. Eager comparison waits for all dispatched work. There is no cancellation or streaming of partial reports.

## Demonstrations

| Fixture | One worker | Three workers | Three with tight memory | Three eager | Conditional / eager payload |
|---|---:|---:|---:|---:|---:|
| Healthy | 22 | 10 | 13 | 20 | 1,176 / 3,168 B |
| One false summary | 30 | 15 | 21 | 20 | 2,172 / 3,168 B |
| Incomplete and unsupported | 27 | 18 | 21 | 15 | 2,107 / 2,107 B |
| Four false summaries | 49 | 28 | 39 | 25 | 4,224 / 4,224 B |

Time is simulated. All providers and verifiers actually ran synchronously in Node. Numbers represent discrete schedule completion units, not wall-clock timings. A nonpreemptive priority rule favors the longest remaining dependency chain, counting potential fallbacks even when later skipped. It makes no optimality guarantee. Each endpoint has an exclusive read lock. Different endpoints may overlap.

| Job | Time units | Scratch slots |
|---|---:|---:|
| Summary read / check | 2 / 1 | 1 / 1 |
| Record read / check | 5 / 3 | 3 / 2 |
| Join or report | 1 | 1 |

Normal demonstrations have five scratch slots. Tight mode has three. Scratch is a reservation for active jobs only. Stored outputs and model context are excluded. The measured ISA payload uses a 2,048-byte allowance per connection, with a new connection per route. Discovery, commands, verification, reasoning and transport overhead are excluded. Each complete summary costs 60 bytes. Each complete indexed read costs 996.

## Paired sweep

The separate sweep gives four providers both routes and the same single dip. It crosses all 16 misleading-summary masks with one through four workers and 3, 5, 8 or 12 scratch slots. Only dispatch changes within each pair. All 512 schedules produced verified minima of 72. The checker independently validates resource peaks, lane occupancy, exclusive locks, precedence, route selection and measured bytes.

| False summaries | Conditional faster | Tie | Eager faster |
|---:|---:|---:|---:|
| 0 | 16 | 0 | 0 |
| 1 | 60 | 4 | 0 |
| 2 | 90 | 6 | 0 |
| 3 | 48 | 4 | 12 |
| 4 | 0 | 7 | 9 |

With k false summaries, conditional dispatch used 240 + 996k bytes. Eager dispatch used 4,224. The timing crossover depends on the chosen costs and the requirement to finish all eager work. This does not establish a universal threshold.

## Reproduction and handoff

Use Node 24 from docs/forward-context/schedule21 in the portable archive.

~~~sh
node --test scheduler.test.mjs
node study.mjs > replay.json
cmp results.json replay.json
node sweep.mjs > replay-sweep.json
cmp sweep.json replay-sweep.json
node build.mjs
node test-ui.mjs
~~~

The archive includes the other branch's ISA Study 21 reference snapshot. The cumulative Forward Context patch against the Study 08 base excludes the separate ISA changes. The interactive viewer uses archived traces. Its script and controls were checked against a simulated document for all 16 selections. Full browser layout was not verified because the local Chromium executable was unavailable. No production changes or remote pushes.

Proposed next step for the two branches is to declare job dependencies, reservations, access conflicts and bounded fallback rules separately from capability profiles. Then vary verifier latency and add cancellation before deciding when the machine should speculate.
