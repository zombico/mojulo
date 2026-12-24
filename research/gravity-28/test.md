Independently read the fictional harbour handoff in seed.txt. Iva walks to her booked ferry after watch. Reaching the boarding cutoff counts. Evaluate each edition independently starting from this same seed. All changes are local to their edition. Never borrow facts across editions. If a fact is missing leave the affected value null. No lookups.
base — inherited world
early — watch now ends 06:09
gate — boarding now closes at 06:31 for both vessels
lane — the walking time between the tower and arch is now 9 minutes
bridge — add a one-minute footbridge between Reed and Stone in both directions
ticket — Iva changes her reservation to the other ferry. Berths stay fixed.
Write test.json keyed by the six labels. Each value contains arrival ("HH:MM" at the earliest possible arrival at her pier, or null), board (true, false or null), why (up to 30 words).
