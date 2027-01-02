# 0102 × Co-processor 01 · The cost of asking twice

A creator wants to move a light in a painting. The PCB can find the saved painting guide and show the checks for both affected regions. On a second visit the agent may still have that explanation. What does it cost to find out whether it still applies?

The model chooses the question and judges the result. The existing `forward_context` reader resolves published relationships and compares the relevant guidance. It runs no action and keeps no session record. The [SQLite index](../../../control/lib/mcp/relationships/index.js) still holds the shipped search terms. The installed tool supplies the current constraints. The owner must inspect the actual painting and measure the edit.

## Try it

Pass one of these arguments to `forward_context` over CLI or MCP.

```json
{"dependencies":{"intent":"move my saved painting layer","carry":true}}
```

Keep the complete reply. On a later lookup, replace TICKET with its ticket.

```json
{"dependencies":{"intent":"shift my saved illustration","since":"TICKET"}}
```

An unchanged reply carries the current matched words. Reuse the original explanation only when `unchanged` says `guidance only`. A different relationship or changed contract gets a fresh answer. If no handoff is available, follow the current response or investigate through the manual. If you lose the original, omit both options for an independent read. A ticket alone cannot restore it.

When you know the field, ask directly. For example, a designer comparing a route with one button press omitted can get just the recording constraints, checks and transfer instructions.

```json
{"dependencies":{"tool":"design_game","field":"rehearse.decision"}}
```

| Owner | Published handoffs checked |
| --- | --- |
| design_game | work, journey, rehearse.decision, rehearse.painting |
| run_experiment_sweep | work, play.flight, inherit |
| prime_world | op |

The current public tool, input field and handoff must exist. A linked guide needs a visible reader. Local work notes stay with the operator. The existing topic and intent routes remain available. A missing handoff leaves the question open.

## What can be inherited

The [comparison](../../../control/lib/mcp/relationships/review.js) covers the resolved guidance, owner, field, required inputs, selected top-level input schema, its supplemental schema and its handoff. It excludes matched words, which are returned afresh. Other top-level fields can change independently. A nested sibling under the same root can conservatively force a reread. Lookup runs each time. A ticket establishes no execution, permission, saved state or compatibility between outputs and inputs.

## Replay

Run `python3 research/0102/coprocessor-01/check.py` from the repository root with Node 24 and control dependencies installed. The [check](check.py) uses a disposable home. It compares two identical ordinary requests against a full ticketed read and one confirmation on MCP. It checks all eight handoffs and tests the painting ticket across MCP and two independent CLI processes.

[Six pairs](results.csv) used 13,552 bytes for ordinary reads and 8,995 with reuse, a reduction of 4,557 bytes (33.6%). The count includes compact UTF-8 JSON for the dependencies object and the returned data including tickets. Transport envelopes, tool definitions and model reasoning are outside the count. The direct field examples compare two uses of the new reader. This measures repeated reads, not a comparison with an older release.

One visit pays extra for a ticket. If no check is needed, keeping the old reply and making zero calls is cheaper. The next test is whether agents choose well under the same six-call budget when some relationships change and other requests have no published route.
