---
name: quiet-watch
description: Report the verified minimum for one six-second computer session and flag any reading below 90.
---

# Quiet Watch

## Recorded requirements

Apply the policy independently to every anonymous session. The host calls the synchronous export `watch(api)` once per session. Use only the read-only host interface. Return exactly two fields, `state` and `min`. No policy overrides, cross-session evidence or external sampling are needed.

The window contains 120 readings spaced 50 ms apart. The payload limit is 2,048 bytes per computer. Prefer the compact summary and stop at the first verified full-window result.

## Reconstructed procedure

1. Start with zero bytes charged and call `api.describe()` once. Check the core, catalogue, tick interval and installed route names. Treat the route list as unordered.
2. Use the compatibility assumptions below. On incompatibility, return `unsupported` with a null minimum before reading.
3. Try installed routes once each in order, first `summary`, then `records`. Skip absent routes and unrelated names. Use `api.read(name)` for each attempt. The host binds the read, checks coverage and verifies observations. The records route already reduces indexed readings.
4. Before each attempt ensure its maximum payload fits the remaining allowance under the size assumptions below. Charge all returned bytes, including those from rejected attempts. If the budget cannot accommodate any remaining route, stop.
5. Accept only status `observed` with verification explicitly true and a finite numeric minimum for the full window. Discard every other result, even a plausible minimum or a low value. Continue to the next eligible route. Never combine partial readings or retain a rejected minimum.
6. Return immediately on acceptance. A minimum strictly below 90 means `alert`. A minimum of 90 or above means `clear`. Return that exact minimum, including zero. If no attempted route established a valid minimum on a compatible host, return `unknown` with null.

## Evidence and limits

- Turns 1 and 2 stopped at verified summary 72 for 60 bytes. Turn 4 used records alone for 996 bytes. Turn 5 discarded unverified summary 97 and accepted records 72 for 1,056 bytes total. All four returned alert. Turn 3 returned unsupported after description alone at zero bytes. Receipt profiles and binding flags are log metadata outside the documented return fields.
- **Compatibility assumption.** Require core `mojulo/1`, catalogue `0.3.0`, tickMs 50 and at least one recognized route. Treat no recognized route as unsupported. No description values were logged, so the precise rejection in turn 3 and the reason for skipping summary in turn 4 are unknown. There is no sample-count field to inspect.
- **Verification assumption.** Rely on host verification for full coverage. The receipts do not demonstrate incomplete coverage, exhausted fallback, clear results or equality. The threshold rule follows the request. The unknown outcome follows the API vocabulary.
- **Budget assumption.** For replay use 60 and 996 bytes as provisional upper bounds for summary and records respectively. Only actual sizes were observed. The API supplies bytes after a read and offers no size preview or cap. A strict guarantee requires confirmation of safe bounds before attempting reads. If bounds are unavailable under strict enforcement, abstain from unbounded reads and report unknown on a compatible machine. Stop if accounting becomes unreliable.
