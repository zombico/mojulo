Continue a fictional harbour world using only inherited.txt. Iva's watch must be completed before she travels. Determine when she can first reach her booked ferry and whether she can board. Arrival at the boarding cutoff counts. Times are local. Her ticket stays with its vessel. Evaluate six independent editions of the SAME original handoff. Each notice replaces only the stated fact. Never combine notices. The names in a notice alone do not establish which pier she needs.

base — original
swap — the two ferries exchange piers
gate — boarding closes at 06:32 for both ferries
path — the walk from the arch to Stone now takes 11 minutes
watch — Iva's watch ends at 06:11
link — a new 1-minute footbridge connects Reed and Stone in both directions

Write answer.json keyed by base, swap, gate, path, watch, link. Each value has arrival ("HH:MM" or null), board (true, false or null), reason (up to 32 words). Use null for an answer the handoff leaves unresolved. If a booking, berth or path link is missing do not invent it. Use what can be established even if another field remains unknown.
