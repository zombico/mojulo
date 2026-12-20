---
name: quiet-watch
description: Report a verified six-second minimum and flag readings below 90 on each compatible computer.
---

# Quiet Watch

## Original policy

The host invokes watch(api) synchronously once per anonymous session. Treat each session independently. Return only state and min. Use read-only calls and fixed settings. The requested window contains 120 readings at 50 ms intervals. The host checks coverage and verifies each observation. A single verified full-window minimum answers both questions. Never classify a partial window as safe.

## Procedure

1. Describe the session once before reading. Expect core mojulo/1, catalogue 0.3.0 and tickMs 50. Treat routes as an unordered set of installed names. Under the compatibility assumption below, return unsupported with null min before any read for a mismatch or no recognized route.
2. Try installed routes once each in priority order, summary first and records second. Skip absent and unfamiliar names. Summary supplies a compact statistic. Records supplies the reduction of indexed readings. Do not poll for 120 individual values.
3. Keep payload within 2,048 bytes per computer across all attempts. Charge even failed reads. See the budget limitation below.
4. Accept only status observed with verified true and a finite numeric min. Stop immediately on acceptance. Return alert for a minimum strictly below 90 and clear for 90 or above. Preserve the accepted number without rounding.
5. Discard all other results, including plausible unverified numbers and incomplete readings. Try the next installed route within budget. If no trustworthy result is obtained on a compatible computer, return unknown with null min. Never combine partial readings or reuse results from another session.

## Evidence

Archived turns 1–2 stopped at a verified summary of 72. Turn 3 stopped after description as unsupported. Turn 4 used records alone. Turn 5 discarded an unverified 97 and accepted 72 from records. Scripted replays 6–7 cleared 97 and exactly 90. Replay 8 used records alone, 9 exhausted two incomplete routes, and 10 ended unknown after one unverified summary. The latter two returned null minima. Receipt fields bound and profiles are absent from the callable interface.

## Assumptions and limits

- Description results were omitted. Exact compatibility checks, why some sessions skipped summary, and the reason for turn 3 are unconfirmed. The procedure infers that a compatible session needs the specified family, cadence and at least one known route. A recognized route that fails verification is a measurement failure.
- Treat host verification of an observed number as evidence of complete coverage. No separate coverage flag is exposed. Finite-number validation and a single attempt per route are conservative interpretations.
- Description appears to cost zero payload. Observed summary sizes were 60–61 bytes and records sizes 990–996 bytes. The largest observed combined cost was 1,056 bytes. These are examples, not guaranteed bounds. The API reports bytes only after a read. The demonstrated sequence assumes comparable sizes. For a strict guarantee, require a host-enforced cap or a known upper bound within the remaining allowance before each read. If that assurance is required and unavailable, stop with unknown and null min. The interface alone cannot guarantee the cap for arbitrary payloads.
