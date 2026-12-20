---
name: economical-window-monitor
description: Monitor a Mojulo window at the lowest initial cost, investigate low or unverifiable readings, and recover a verified minimum within a shared read cap.
---

# Economical window monitor

Call the synchronous export `compose(host, options)` in `compose.mjs` once per 120-sample window. Supply a finite `cutoff`, a `preferred` recovery route, a distinct physical read `cap` of 1 or 2 and a `mode` of `strict` or `best`. Leave the installed routes and options unchanged for all children.

1. Call `host.describe()` once. Require core `mojulo/1`, catalogue `0.3.0`, 50 ms ticks and at least one installed route. Otherwise return `unsupported`. In strict mode return `conflict` before any child call if the cap cannot cover every installed route. Even an ordinary window could require investigation before its first receipt is known.
2. Call `economy` first. Its single read uses the lowest current byte quote. A verified minimum at or above the cutoff ends monitoring with `clear`. A verified low or a failed attempt triggers investigation. Treat missing and contradicted readings as unresolved evidence without inferring intent.
3. If coverage is impossible in best mode, stop with audit `deferred`. Keep a verified low as `alert`, or return `unknown` after failure. Other children may access another route, even when their purpose is only to decide an alarm.
4. Otherwise call `audit` for full coverage. After a failed first attempt, call `recovery` with the original preference and accept either direct or recovered evidence. If recovery fails, return `unknown`. For verified evidence use `alarm` to decide the threshold. All verified readings refer to the same whole-window minimum. Audit already covered every route, so later children reuse receipts at no additional physical cost.

Return exactly `state`, `min`, `audit`, `contradicted` and `incomplete`. Preserve the exact verified number for alert or clear and use null otherwise. A complete audit copies both sorted lists, even if recovery succeeds. Use empty arrays on every other path. Audit defaults to `none` when no investigation starts.
