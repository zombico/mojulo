---
name: economical-window-monitor
description: Monitor a Mojulo window with one low-cost probe, investigate suspicious results, and recover verified readings within a shared read cap.
---

# Economical window monitor

Call the synchronous named export `compose(host, options)` once per 120-sample window. Use only `host.describe()` and `host.call(name)`. Each child runs unchanged at most once with all installed routes and the original options. The host shares physical receipts across children.

1. Describe once. Require core `mojulo/1`, catalogue `0.3.0`, 50 ms ticks and at least one installed route. Return `unsupported` on failure. If the distinct installed route count exceeds the cap in strict mode, return `conflict` before calling any child. A full investigation could otherwise exceed the cap.
2. Call `economy` for the cheapest quoted route. A verified minimum at or above the cutoff is clear. Stop there. Apply the alarm comparison locally because calling the summary-first child could add a physical read.
3. Treat either a verified low minimum or a failed probe as suspicious. If the cap cannot cover all routes in best mode, mark the audit deferred. Preserve a verified low minimum as an alert. A failed probe stays unknown.
4. Otherwise call `audit` to cover every route. Keep its sorted lists even if no minimum verifies. An incomplete reading lacks a number. A contradicted reading failed verification. Neither establishes intent.
5. After a failed probe call `recovery` with the original preference. Accept either direct or recovered success. Return unknown if recovery fails. Use `alarm` on the cached receipts to decide the verified outcome. Verified readings cover the same window, and after a failed probe at most one route can verify. No later child adds physical reads.

Return exactly `state`, `min`, `audit`, `contradicted` and `incomplete`. Only alert and clear carry an exact verified number. Otherwise use null. Use `none` for an untriggered audit, `deferred` for a blocked investigation and `complete` for full coverage by the audit child. Only complete audits expose lists. Use two empty arrays elsewhere. Never catch a read denial or change read authority.
