---
name: monitor-verified-window
description: Monitor a Mojulo window cheaply, recover from inconclusive readings, and investigate suspicious results within a shared read cap.
---

# Monitor a verified window

Run the synchronous named export `compose(host, options)` in `compose.mjs` once per 120-sample window. Use only `host.describe()` and `host.call(name)`. Keep each child unchanged and call it at most once. The host supplies the same options and installed routes to every child. Each child has a fresh logical session. A route costs one physical read across all sessions because the host reuses its receipt.

1. Describe once. Require core `mojulo/1`, catalogue `0.3.0`, tickMs 50 and at least one installed route. Otherwise return `unsupported` without reads. In strict mode, return `conflict` before reading if the distinct installed route count exceeds the cap. Either route could require investigation.
2. Call `economy` for one attempt at the lowest quoted cost. A verified minimum at or above the cutoff ends the window as `clear`. A lower minimum or an inconclusive result triggers investigation.
3. In best mode with insufficient capacity, the single physical read has exhausted the cap. Mark the audit `deferred`. Return `alert` for the verified low value or `unknown` for an inconclusive attempt. Never call a child that could exceed the cap or catch a denied read to continue.
4. With full capacity, call `recovery` only after an inconclusive result. It tries the installed preference first and falls back automatically. Even if it succeeds, call `audit` to classify every installed route. Then call `alarm` for the final state and minimum. Its summary-first comparison uses the same receipts, including any recovered evidence. It returns `unknown` if nothing verifies. A complete audit can still leave the minimum unresolved.

Return exactly `state`, `min`, `audit`, `contradicted` and `incomplete`. Preserve the exact verified minimum for `alert` and `clear`, and use null otherwise. Only `complete` carries the audit child's alphabetically sorted lists of failed observations and missing readings, respectively. Use empty lists for `none` and `deferred`. Use `none` for preflight exits and an immediate clear. Failed verification does not establish intent.
