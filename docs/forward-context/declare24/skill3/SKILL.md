---
name: recover-window-minimum
description: Obtain a verified minimum for one Mojulo window, honoring the caller's preferred route and reporting whether recovery was needed.
---

## Session

Use the synchronous JavaScript export `perform(api, options)` once per fresh read-only session. Use only `api.describe()` and `api.read(name)`. Use no imports, files, other APIs or persistent state. Interpret `options.preferred` as the caller's route name. Ignore `options.cutoff`.

## Procedure

1. Call `api.describe()` exactly once before any read. Require core `mojulo/1`, catalogue `0.3.0`, tickMs 50 and at least one installed route. If any requirement fails, return `unsupported` without reading.
2. Treat `routes` as an unordered set drawn from `summary` and `records`. Try the preferred route first if installed. Otherwise begin with the only installed alternative. Skipping an unavailable preference consumes no attempt. Ignore the quote when ordering routes. All installed reads combined fit the 2048-byte budget.
3. Read one route at a time, at most once each. Accept only an `observed` result with a finite minimum and `verified` true for the entire 120-sample window. Stop immediately on acceptance. Return `direct` on the first actual read or `recovered` after a failed read.
4. Discard an incomplete or unverified result. Automatically try the remaining installed route if available. If all attempted reads failed, return `unknown`. Draw no conclusions about intent from a failed check.

## Result

Return exactly `state`, `min`, `contradicted` and `incomplete`. The last two fields are always empty arrays. For either success state, use the exact accepted number without rounding. For `unsupported` and `unknown`, use null.

## Transfer decisions

Retain the compatibility check, independent verification and automatic recovery. Replace the observed starting order with caller preference and allow recovery in either direction. Report success by attempt position. Omit alarms, audits, receipt metadata and historical measurements.
