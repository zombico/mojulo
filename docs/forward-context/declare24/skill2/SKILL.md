---
name: audit-installed-routes
description: Audit every installed Mojulo route for contradicted observations and incomplete readings without choosing a minimum.
---

# Audit installed routes

Use the synchronous JavaScript export `perform(api, options)` once per fresh read-only session. Use only the host methods below. Do not use imports, files, other APIs or persistent state. Ignore the cutoff and preferred route.

1. Call `api.describe()` exactly once before any read. Require core `mojulo/1`, catalogue `0.3.0`, tickMs 50 and at least one installed route. If any requirement fails, make no reads and return state `unsupported`, min null and two empty lists.
2. Read each name in the returned unordered `routes` exactly once with `api.read(name)`. The possible names are `summary` and `records`. All installed reads fit the 2048-byte budget. Order is immaterial. Continue after every result, including a verified observation.
3. Classify each route independently. Verification covers the entire 120-sample window. Check status first because an incomplete reading also has false verification.

| Status | Verified | Action |
| --- | --- | --- |
| incomplete | false | Add the name only to incomplete. No number was returned. |
| observed | false | Add the name only to contradicted. Independent verification failed for the reported number. |
| observed | true | Omit the name from both lists. |

Never compare routes to establish truth or infer malicious intent from a failed check.

Return exactly the fields `state`, `min`, `contradicted` and `incomplete`. After all reads, use state `audited` and min null even if no observation verified. Sort each list of route names alphabetically and use an empty array for a category with no matches.

## Adaptation

Retained the compatibility check and independent verification of observations. Changed the stopping rule to require full coverage and separated missing readings from contradicted numbers. Omitted threshold decisions, minimum selection, route prioritization and receipt-specific metadata.
