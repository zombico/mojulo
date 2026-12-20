---
name: verified-window-alarm
description: Compare the first verified whole-window minimum with a caller-supplied cutoff, trying summary before records.
---

# Verified window alarm

Use this policy for a single 120-sample window. The host calls the synchronous JavaScript export `perform(api, options)` once in a fresh read-only session. Use only the two host methods below. Do not use imports, files, other APIs or persistent state.

1. Call `api.describe()` exactly once before reading. Require core `mojulo/1`, catalogue `0.3.0`, tickMs 50 and at least one installed route. If any requirement fails, return `unsupported` with a null minimum and make no reads.
2. Treat `routes` as an unordered set. Try `summary` first if installed, then `records` if installed and still needed. Call `api.read(name)` at most once per installed route. Ignore the caller's preferred route and the relative costs in `quote`. All installed reads together fit the 2048-byte budget.
3. Accept only an `observed` result with a finite numeric `min` and `verified` true for the entire window. Skip incomplete or unverified results and continue to the next eligible route. If none succeeds, return `unknown` with a null minimum.
4. Stop immediately at the first accepted result. Return `alert` if its minimum is strictly less than the finite number in `options.cutoff`. Return `clear` for equality or a greater minimum. Preserve the exact minimum, without rounding.

Return exactly four fields on every path. Set `state` and `min` as above. Set `contradicted` and `incomplete` to empty arrays even when a read failed verification or was incomplete.

## Scope of transfer

Retain the alarm, summary-first preference and records fallback. Generalize the cutoff to a per-call input and use the current four-field response format. Omit archived readings, receipt metadata, fixed byte costs and audit or recovery labels. A failed verification makes a reading unusable and implies nothing about intent.
