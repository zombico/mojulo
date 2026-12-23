# Foxglove Cut · Midgard 02

Start with Midgard-02.md. All files are text. No renderer, clock or network. Node 20 or later is sufficient to query the model. The JSON records can be read directly.

## Try these questions

    node read.mjs world
    node read.mjs leila
    node read.mjs leila '{"correctionRead":true}'
    node read.mjs world '{"planter":0}'
    node read.mjs leila '{"planter":0}'
    node read.mjs @opening
    node read.mjs patch '{"fold":false}'
    node read.mjs patch '{"plumeEast":false}'
    node read.mjs ruth '{"windowOpen":false}'
    node read.mjs ruth '{"pianoSound":false}'
    node read.mjs pip '{"pianoSound":false}'

Other viewpoint names are sol, june, dev and vic. Use all for all eight. An @ query returns the world record with adjacent relations, including information unavailable to an inhabitant. Do not pass that record to a worker playing an inhabitant. A view contains the concern, accessible evidence, and three account fields in order — interpretation, practical consideration and unresolved question. These are deliberately short. The accompanying prose gives the wider authored reading. Any change is relative to the same frozen baseline. No other view is consulted to answer a viewpoint query.

## Reproduction

Run `node check.mjs` in this folder to verify conditions and regenerate present.json and contrasts.json. The assertions include stale-revision rejection, equivalences between different worlds and visible differences across people. Only the named comparison records enumerate every changed view. A single cart trip requires physical clearance, access authorization, a key and enough loaves. An agent's belief and willingness are deliberately separate. The clearance calculation allows an exact fit and ignores handling margins. Sound and scent are binary abstractions. Distances are in millimetres, inventory in loaves. Unknown propositions are not false.

## Lineage

The two modules under core/ come unchanged from World-Tree-03.zip. The Midgard study reuses freeze, scopeOf, aggregate and focus. It does not run Bellwater or add a new production framework. The composition hierarchy and shared condition approach come from the earlier Mojulo concept work. The eight cross-cutting readings are specific to this example. Midgard 01 contributes the outside food cue and the possibility of prior resistance, without forcing a particular sequence of past events.
