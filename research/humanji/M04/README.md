# Midgard 04

Read Midgard-04.md and Mojulo-Fiction.md. Node 20+ runs the checks locally with no dependencies.

    node run.mjs

study.mjs contains the authored briefs, situations and choices. S means solo, J share, Q clarify, R report. No weights are loaded from Midgard 03. Each row of trials is an authored string with one letter per person, in cast order. Study order is gate, music room, courtyard, laundry. Cases are alternative presents that extend Foxglove Cut. They do not mutate the prior world.

readings.json contains the input, condition flips, per-setting comparisons and a supplementary count of exact agreements across all six pairs of settings. The shuffle field fixes the gate record and tries each of the four records in each other setting (64 assignments). identity is the score for Leila across all four. The other keys are scores mapped to counts. This is descriptive only.

distinctions.json contains the exhaustive retrospective search. Pair indices are zero-based, grouped in blocks of eight in study order. Row numbers in the named comparisons are one-based. No claim of independent replication is made.

core/roots.mjs inherits the Midgard 02 root helpers with the fiction rule added. To carry the rule to another branch, include core/fiction.mjs, expose fiction at its root, use seal(data, inhabitants) on new study records and verifyFiction(record) on imports. Include every depicted inhabitant. Validate again before release. Use the declaration only after establishing fictional origin. The validator checks supplied metadata, not the truth of a producer's claims.
