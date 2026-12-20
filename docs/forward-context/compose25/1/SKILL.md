---
name: monitor-verified-window
description: Monitor a Mojulo window cheaply, investigate suspicious readings within a physical read cap, and alert only on a verified minimum below the cutoff.
---

# Monitor a verified window

Call the synchronous export `compose(host, options)` in `compose.mjs` once per 120-sample window. Supply a finite `cutoff`, a `preferred` route for recovery, a physical read `cap` of 1 or 2 and a `mode` of `strict` or `best`.

Call `host.describe()` once. Require core `mojulo/1`, catalogue `0.3.0`, a 50 ms tick and at least one installed route. Otherwise return `unsupported`. Count distinct installed routes. If the count exceeds the cap in strict mode, return `conflict` before calling any child.

Use only `host.call(name)` for observations. Each child runs at most once with the original options and all installed routes. The host shares one physical receipt per route across children. The single attempt limit belongs to economy alone. Never exceed the cap or catch a denial to continue.

1. Call `economy` for the cheapest quoted route. A verified minimum at or above the cutoff ends the session with `clear` and audit `none`.
2. Treat a lower verified minimum or an unknown result as suspicious. If best mode lacks capacity for every route, stop with audit `deferred`. Return `alert` with the verified low minimum or `unknown` with null.
3. With sufficient capacity, call `recovery` only for an unknown first result. It tries the preferred installed route first and falls back automatically. Keep any verified minimum. Even successful recovery requires investigation.
4. Call `audit` for every installed route, then `alarm` for the final comparison. Only verified finite observations of the whole window qualify. Alarm returns `alert` below the cutoff, `clear` otherwise, or `unknown` without verified evidence.

Return exactly `{state,min,audit,contradicted,incomplete}`. Preserve the exact verified minimum for alert or clear and use null otherwise. A complete audit reports the audit child's alphabetically sorted lists of failed verifications and missing observations respectively, even if the decision remains unknown. Failed verification establishes no intent. All other outcomes use empty lists and audit `none` unless explicitly deferred.
