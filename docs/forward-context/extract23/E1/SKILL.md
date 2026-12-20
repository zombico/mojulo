# Watch a window minimum

Use this procedure for a synchronous, read-only watch(api) call. Treat each anonymous session independently. Return only state and min. The archive supports route selection and a single alert value. It does not identify the original classification rule.

## What the host specifies

Call api.describe() to learn core, catalogue, tickMs and the unordered installed routes. The documented family uses mojulo/1, catalogue 0.3.0 and 120 samples per window. The host checks coverage and verifies observations independently. A bound api.read(name) supplies status, min, verified and bytes. The host reduces indexed readings on records. No separate sample access or policy override is available.

## What the receipts show

| Turns | Reads after describe | Result | Total bytes |
| --- | --- | --- | ---: |
| 1, 2 | Verified summary of 72 | alert, 72 | 60 each |
| 3 | None | unsupported, null | 0 |
| 4 | Verified records of 72 | alert, 72 | 996 |
| 5 | Unverified summary of 97, then verified records of 72 | alert, 72 | 1056 |

Every read had observed status. The archive omits all descriptor values. It cannot establish why turn 3 stopped or why turn 4 skipped summary. Binding and profile lists are receipt metadata outside the read response.

## Reconstructed procedure

The following choices are inferences unless demonstrated above.

1. Describe once before reading. Assume an exact core and catalogue match is required. For a mismatch or no recognized installed route, return unsupported with null and perform no reads. The required tick interval, if any, is unknown. Do not derive it from the sample count.
2. Check membership by name. Prefer summary when installed because it is cheaper in the receipts. Otherwise try records if installed. Read each at most once.
3. Accept only an observed result with verified true and a finite numeric minimum. If summary fails this check, discard its value and try installed records. Stop at the first accepted observation. Do not combine values across routes. The extension to other failures is inferred from turn 5.
4. If no attempted route yields a usable measurement, return unknown with null. This case was never recorded.
5. For an accepted minimum of 72, return alert with 72. For other verified minima the original policy is unresolved. As a conservative provisional choice, report unknown with the measured minimum until the policy is recovered. This choice extends unknown to classification uncertainty and may differ from the host's intended use for inconclusive measurements.

## Limits on reuse

No receipt demonstrates clear, a threshold, units, boundary inclusion, or a cadence check. Even under a low-minimum alert assumption, 72 supplies only one positive example. The unverified 97 supplies no negative example. Recover the original rule before using this reconstruction to classify other values. Do not use byte counts, turn numbers or receipt profiles as decision inputs.
