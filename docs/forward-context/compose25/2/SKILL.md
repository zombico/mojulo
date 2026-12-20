---
name: monitor-verified-window
description: Monitor a Mojulo window at the lowest initial cost, investigate low or inconclusive readings, and alert only on a verified minimum.
---

# Monitor a verified window

Call `compose(host, options)` synchronously once per 120-sample window. Supply a finite cutoff, a preferred route, a physical read cap of 1 or 2, and mode `strict` or `best`.

1. Call `host.describe()` once. Require core `mojulo/1`, catalogue `0.3.0`, 50 ms ticks and at least one installed route. Return `unsupported` on failure. In strict mode return `conflict` if the cap cannot cover every distinct installed route. Both exits occur before any child runs.
2. Call `economy` for the cheapest quoted route. A verified minimum at or above cutoff ends the session with `clear` and audit `none`.
3. Investigate a lower verified number or an inconclusive observation. If best mode lacks capacity for full coverage, stop with audit `deferred`. Return `alert` for the verified low number or `unknown` for an inconclusive observation.
4. When coverage fits, call `audit` over the full installation. If economy returned unknown, call `recovery` to seek verified evidence in preferred order. Either direct or recovered success supplies evidence. Call `alarm` last for the summary-first comparison. Failed recovery leaves no verified minimum and the decision is unknown. An alert requires a verified minimum strictly below cutoff.
5. Return exactly `state`, `min`, `audit`, `contradicted` and `incomplete`. Preserve the exact verified number for alert and clear, otherwise use null. Only a complete audit supplies its sorted lists of failed checks and missing observations. Use empty lists otherwise. An audit can finish even if the minimum remains unknown.

Each unmodified child runs at most once through `host.call(name)` with a fresh logical interface. Economy's one attempt applies locally. The host shares receipts across children, so full coverage costs one physical read per installed route including the initial read. Never attempt a denied read, modify options or routes, or infer intent from failed verification.
