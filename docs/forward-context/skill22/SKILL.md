---
name: quiet-watch
description: Report the verified minimum of a full six-second signal window and alert below 90 using the Mojulo research host.
---

# Quiet Watch 1.0

Use this experimental technique with the accompanying Study 22 host. Its compatibility target is mojulo/1 and the signal catalogue 0.3.0. It has no write operations. Require 120 ordered samples at 50 ms spacing and no more than 2,048 logical bytes of read results per computer.

Run the example from the extracted docs/forward-context/skill22 directory with Node 24 using `node demo.mjs`. This uses synthetic reference data. To check another source, supply a host adapter implementing api.txt with trusted verification and a shared per-computer meter.

For automatic operation, import run from skill.mjs and call run(api). For assisted operation use eligible(api) and check(api,route). Prefer the summary. On failed verification, try unused indexed records when available. Stop at the first verified result. Report an alert strictly below 90, otherwise clear. If nothing can be bound, report unsupported. If available evidence cannot establish a minimum, report unknown. Neither case has a numeric minimum.

The caller must choose the intended Skill revision. A new threshold is an author policy change. Keep the original contract for reproducibility. Version 1.1 in the adjacent update22 directory is a separate study fixture.
