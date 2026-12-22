# Midgard 03

Read Midgard-03.md first. With Node 20 or later, run `node run.mjs` from this directory. No packages or rendering are needed.

- source contains the unchanged Midgard 02 model and two World Tree helpers.
- attention.mjs isolates the evidence and defines the authored cue and disposition weights. The table is scoped to this fixed observation. Re-annotate it if the observable scene changes.
- run.mjs verifies the hidden-state comparisons, tests one-step perturbations, exchanges the relationship weights and enumerates their allowed divisions.
- record.json includes the local brief, ratings, all cue rankings, sensitivity counts, and mixed-column removal probes.
- swap.json retains the two example arrangements. partitions.json holds all balanced divisions. Each relationship receives 13 integer points. Each entry ranges from 0 to 6 and corresponding entries sum to twice the mixed weight. The opening is unchanged. Boundary ties are retained.

The prose is interpretive. The scripts reproduce cue selection only. No historical simulation, action, fresh model call or clock step occurs.
