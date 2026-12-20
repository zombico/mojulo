# Study 27 · Causal clocks

**With four modeled workers, local conservative scheduling delivered 1.60 times the throughput of an adaptive shared clock. Rollback delivered 1.66 times.** Both preserved every reference state. The actual single-threaded Python emulator ran the adaptive shared clock fastest. This is a scheduling result under specified latency assumptions. A parallel Mojulo runtime benchmark remains open.

## Matched four-worker results

Each row is a median across the same 64 worlds. Modeled speed is verified world seconds per modeled elapsed second for A–D. X shows raw speed including incorrect work. Real timings are measured with a monotonic clock around the scheduler and physics loop. The emulator jumps past idle intervals and runs all virtual workers on a single thread.

| Policy | Modeled speed | Exact worlds | Python wall time | CPU time | Region ticks per real second, millions |
|---|---:|---:|---:|---:|---:|
| A · Global fixed | 45.47× | 64/64 | 17.97 ms | 17.97 ms | 1.33 |
| B · Global adaptive | 135.53× | 64/64 | 15.23 ms | 15.23 ms | 1.56 |
| C · Local conservative | 217.10× | 64/64 | 33.05 ms | 33.04 ms | 0.72 |
| D · Local speculative with rollback | 225.24× | 64/64 | 34.56 ms | 34.56 ms | 0.69 |
| X · Unguarded control | 239.08× raw | 0/64 | 21.09 ms | 21.09 ms | 1.13 raw |

The four correct policies advanced the same median 2,993 world seconds (49 minutes 53 seconds), or 11.77 verified region-seconds per token. X produced a median 55.5 seconds of fully correct history before diverging, with 893 incorrect region ticks across the whole run. End-state checks alone could miss transient errors. A policy cannot count an unfinished speculative history as verified.

The fixed clock budgets for the worst channel delay on every tick. Compared with this conservative baseline, D was 4.95 times faster in the model. B removes most unnecessary global pacing, making it the stronger comparison. C reduces fully idle slots from 5,058 to 115 relative to B. D reduces them to a median 10.5, but repeats 2,576 region ticks including 1,599 downstream ticks, for 10.68% extra work. C requires no rollback and achieves 96.4% of D's modeled rate.

## World and causal contract

Four upstream reservoirs drain into two canals, each feeding a terminal basin. Edges have a four-tick transit time in the main experiment. Each one-second tick adds integer rain and delayed inflow, releases the integer floor of one sixth of the available volume plus a commanded extra release, capped at available water, and carries the rest forward. Each region starts with 24 units. Every disturbance targets an upstream gate. An independent chronological solver uses the full command tape. The checker compares storage, outflow and incoming transfer at every tick, plus a per-region volume balance.

For example, if a gate choice is unresolved at tick 100, its canal may commit ticks through 103 and its basin through 107. The other branch can continue. D predicts zero extra release, retains the history, and on a wrong guess truncates the gate history starting at 100 and affected downstream histories starting at 104 and 108. Replay uses the confirmed command. No speculative output is externally committed. Full history storage is deliberately generous. Checkpoint memory limits and the cost of publishing consistent snapshots are untested.

The fixture is a directed acyclic graph with known delays. Hydraulic feedback, cycles, zero-delay couplings and changing topology are outside this experiment. The simulated gate readings and their timestamps are external facts. They survive rollback. If a request depended on speculative water state, its answer would also need invalidation and potentially a second token charge.

## Token and time accounting

The same deterministic message tape is used for all five policies in each seed. The 2,048-token cap meters the standing brief once, all compact requests and all compact replies with tiktoken o200k_base. Median spend was 2,036 tokens for 73 exchanges. The observed range was 2,034–2,040. Execution ends at the next unfunded request. No model calls, hidden reasoning or live network measurements enter the tape.

The request becomes available eight local ticks before its gate command. Requests retain timestamp order through a serial channel. Each exchange takes 20 ms plus one ms per input token and ten ms per output token, rounded up to a two-ms scheduling slot. Each worker can update one region per slot. A advances a global tick every 11 slots. B uses one common clock and waits at an unresolved deadline. C lets the least advanced eligible regions run, stopping at unresolved local commands and missing upstream transfers. D permits provisional commands while requiring timestamped upstream data. X ignores late corrections and may use the last available upstream value.

The timing model charges each replayed update and all channel waits. It does not charge extra slots for scanning queues, invalidating snapshots or communication among workers. Actual emulator timings include queue scans and snapshot manipulation but exclude tokenization, world generation, reference calculation and verification. They are host-specific. No end-to-end multicore speedup is asserted.

## When speculation pays

| Modeled workers | Worlds | B | C | D | D extra work |
|---|---:|---:|---:|---:|---:|
| 2 | 64 | 94.36× | 125.00× | 121.57× | 2.82% |
| 4 | 64 | 135.53× | 217.10× | 225.24× | 10.68% |
| 8 | 16 | 173.14× | 216.78× | 239.49× | 83.08% |

Two workers stayed busy under C. Speculation consumed slots that could have done useful work. At eight workers D could use idle capacity, at substantial replay cost. On the 16-seed four-worker sensitivity panel, increasing edge delay from one tick to 24 reduced D's median extra work from 11.47% to 6.35%. More separation limits how far incorrect information can travel before a correction.

A second panel varied channel delay and the guess. At nominal latency, C used 6,927 slots and D used 6,648 guessing zero, but D used 7,065 guessing three. At one quarter latency C won. At double latency D guessing zero replayed a median 21,033.5 ticks. All 192 stress runs matched the reference. The stress test caught and fixed a case where a speculative clock passed a scheduled gate before the request entered the channel. Every scheduled decision now gets a provisional value even before dispatch.

## Recommendation

Start with C when off-thread waits are real. Compare against B using actual worker threads, a shared gate service and exact history checks. Replace per-slot scanning with an event queue before drawing deployment conclusions. Enable D only when spare workers and measured response delays justify the extra replay. Require bounded speculation, explicit minimum propagation delays, a commit frontier and replay-safe side effects.

## Replay

Use Python 3.12 and requirements.txt, then run sh verify.sh. The tokenizer needs its encoding data on first use. runs.csv covers 880 primary and sensitivity runs. stress.csv contains 192 additional trials. trace.json records seed zero messages, dispatch times and rollback events. SHA-256 checks cover the deterministic runs, trace, stress outputs and source. Timing varies by host. measured.csv and measured-times.csv preserve the reported timing observations. A replay refreshes summary.csv, timing.csv and the plot.
