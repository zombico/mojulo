---
name: one-shot-minimum
description: Use when a caller wants the verified minimum of a Mojulo window from the cheapest installed route, with one attempt and no alarm.
---

# Read a verified minimum once

Implement the synchronous JavaScript named export `perform(api, options)` for one fresh, read-only session. Use only the host methods below. Use no imports, files, other APIs or persistent state. Ignore both the cutoff and the preferred route in `options`.

1. Call `api.describe()` exactly once, before any read. Require `core` equal to `mojulo/1`, `catalogue` equal to `0.3.0`, `tickMs` equal to 50 and a nonempty `routes` array. If any requirement fails, return `unsupported` immediately without reading.
2. Choose the installed name with the lowest numeric cost in `quote`. The unordered array can contain `summary`, `records` or both. Quotes include delivery overhead and never tie. A sole installed route wins regardless of cost. All installed reads together fit the 2048-byte host limit.
3. Call `api.read(name)` exactly once for the winner. Its fields are `status`, `min`, `verified` and `bytes`. Accept only an `observed` result with a finite numeric minimum and `verified` equal to true. Verification covers all 120 samples. Return `measured` with the exact minimum on success. Return `unknown` with a null minimum on an incomplete or unverified result. Stop in either case. Never retry or consult a second route.

Return exactly four fields on every exit. Set `state` as directed above and `min` to null unless measured. Always set `contradicted` and `incomplete` to empty arrays, even after an incomplete read. Report no other fields. A failed check establishes no malicious intent.

## What carries over

- Retained the compatibility check, low traffic goal and whole-window verification.
- Changed route selection to compare live quotes and changed success to a plain measurement.
- Left out alarm decisions, fallback reads, audit reporting and archived values, costs and profile metadata.
