---
name: economical-window-monitor
description: Monitor a Mojulo window cheaply, investigate low or unverifiable readings, and alert only on verified evidence within a shared read cap.
---

# Economical window monitor

Call `compose(host, options)` synchronously once per 120-sample window. Use only
`host.describe()` once at entry and `host.call(name)` at most once per child.
Keep the original routes and options. Each child has its own logical session,
but the host charges only the first physical read of each route.

Require mojulo/1, catalogue 0.3.0, 50 ms ticks and at least one route. Return
`unsupported` before reading on mismatch. A thorough investigation needs every
installed route. If their distinct count exceeds the cap, strict mode returns
`conflict` before reading because the trigger cannot be known in advance.

1. Run economy for the lowest quoted cost. A verified minimum at or above the
   cutoff ends the check as clear with no audit.
2. Treat a verified low minimum or an unknown result as suspicious. Economy
   hides the cause of failure, so either missing or contradicted evidence
   warrants investigation. In best mode with insufficient capacity, defer the
   audit and preserve the verified alert or unresolved unknown. Stop here
   because the other children can touch a second route.
3. With enough capacity, run audit across all installed routes. Preserve its
   sorted lists even if the final decision is clear or unknown. A contradicted
   observation does not establish intent.
4. If economy failed, run recovery with the caller's preference. Both direct
   and recovered supply verified evidence. If neither succeeds, return unknown.
   For a verified low reading or successful recovery, use alarm for the final
   strict comparison. Both children reuse audited receipts. Verified values
   describe the same whole-window minimum.

Return only `state`, `min`, `audit`, `contradicted` and `incomplete`. Preserve the
exact verified number on alert or clear and use null otherwise. Only a complete
audit supplies lists. Use empty arrays on all other paths.
