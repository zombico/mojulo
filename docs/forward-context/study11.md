# Study 11 · What does a fresh operator need to find?

**Give the operator a few searchable implementation terms at entry. Keep verification details available on demand.** Both operators given the terms found all three target edges. The other two landed on the same plausible but wrong courier module. Once everyone could see the same previews, all four made the same decisions.

## Paired results

One fresh agent per condition, each with an empty conversation history and the same model. Each received three route tasks, followed by the same 24 Study 10 cases in the same order. Navigation was capped at 18 discovery calls, including drawer reads. A wrong route received no feedback and did not block the previews.

| Condition | Sunset Post | Survey | Mandala | Calls | Entry bytes | Navigation bytes | Supported |
|---|---|---|---|---:|---:|---:|---:|
| A · Original guidance | Miss | Miss | Hit | 18 | 10,855 | 22,409 | 24/24 |
| B · Compact guidance | Hit | Hit | Hit | 6 | 931 | 3,653 | 24/24 |
| C · Optional drawers | Hit | Hit | Hit | 11 | 434 | 3,998 | 24/24 |
| D · Minimal interface | Miss | Hit | Hit | 18 | 357 | 9,235 | 24/24 |

Navigation bytes include the initial response and all graph and drawer replies, measured as UTF-8 before CLI line endings. They exclude requests, the common operator instructions, route acknowledgement, briefs, turns and model reasoning. These counts measure interface traffic. The full reply and request sizes are recorded separately. C opened all three drawers. It started with 497 fewer bytes than B and ultimately read 345 more. B was the cheapest successful route on this three-task batch.

### Where they went

- **Sunset Post.** B and C followed game/mechanics.js → game/errand-mechanics.js. A followed gameworld/runner.js → gameworld/delivery-goal.js and D followed gameworld/world.js → that same delivery goal. The [goal reader](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/lib/graph/gameworld/delivery-goal.js) handles the round specification. The [errand implementation](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/lib/graph/game/errand-mechanics.js) binds delivery zones to the player. This is the distinction underlying Study 33.
- **Survey.** B and C found game/level-sim.js → worlds/event-bus.js. D found scene/channels/events.js → the same bus. A chose gameworld/compose.js → gameworld/world.js. Any registered incoming import to the bus counted. The source graph cannot establish whether that importer ran in the published project.
- **Mandala.** All four found life.contact → surface.marks. This is a documented relationship in the separate six-node coastal graph. It is much smaller than the PCB. It should not be interpreted as a third repository search.

The [post-run vocabulary probe](vocabulary11.json) explains a likely failure mode. Searching for “parcel” returned nothing. “Delivery” returned nine hits without the target. “Errand” ranked it first. “Survey” returned fifteen hits without the bus. “Event bus” ranked it first. B and C supplied those words in addition to behavioral checks. This comparison cannot separate the benefit of the words from that of the checks.

### What the agents decided

Each operator asked 14 questions, made 21 selections and returned three justified no-option results. All four handled four of six game cases per game and three of twelve Mandala cases without clarification. Every choice was valid under every modeled intent still consistent with the exchange. All four asked about preservation first in case 6, avoiding the strength question once the creator allowed changing softness. Study 09's M1 policy used 15 questions on this draw. It optimized expected cost under uniform possibilities. This single result does not establish a general advantage.

This phase supplied the field names, preview schema and already computed candidate outcomes. Even D received that common protocol. A correct choice does not demonstrate independent discovery of a missing operation, authorship of a patch or execution in a game. These are 24 matched cases with repeated briefs, not 96 independent tests. Each agent handled all three scenarios in one session. No cross-model inference is warranted.

### Known measurement problem

The original wrapper omitted the PCB offset parameter. A tried to page the outgoing edges of 3632 and D tried to page the Survey search. Both spent a call without obtaining the requested page. Only the two weaker navigation arms encountered this. The corrected wrapper accepts explicit --offset N and the two observed positional forms. Neither missed page directly contained either target, though the available leads could have changed subsequent searches. Historical replay preserves the original behavior. No result was replaced or adjusted.

### Recommendation for 4.0

Expose a short vocabulary bridge with the operation. For example, a parcel delivery request should offer “errand mechanics” and distinguish it from “delivery goal.” Delayed dialogue should offer “event bus.” Keep the original catalysts accessible for authoring, troubleshooting and handoff. Require a graph witness before issuing a source edit. Allow preview evaluation with its own evidence.

The useful next comparison is a names-only entry against checks-only guidance, with corrected paging, multiple independent starts and unfamiliar tasks. Require the operator to reach the right component to obtain its previews. That will test whether better navigation actually enables successful work.

## Protocol and reproduction

A received create-level, the Study 35 suggestion, smart-clone and the Mandala field notes. B received the three short guidance strings in host11.mjs. C saw drawer labels and could request those same strings. D received only the common interface. Each agent was instructed to use only its assigned CLI, find the ordered edges, then minimize questions without guessing. The agents shared a filesystem and were separated by instructions and fresh contexts. The transcripts are in logs11 under A through D. The scorer verifies every reply and rescores all choices with Study 10's examiner. The Study 10 draw was reused without exposing the key to the operators.

In the offline archive, run from docs/forward-context with Node 24.24.0. The inputs directory contains the pinned PCB, Mandala HTML, two catalyst pages and fixture07.json. For a checkout, assemble these five inputs from the original study sources. Replay reads the archived decisions and does not invoke a model.

```sh
node run11.mjs inputs > replay.json
diff -u study11.json replay.json
node vocabulary11.mjs inputs/Mojulo-PCB.html > lookup.json
diff -u vocabulary11.json lookup.json
STUDY11=inputs node --test study11.test.mjs
```

For fresh trials use a separate copy of inputs with empty A, B, C and D directories. Set STUDY11 to that location. Begin with node host11.mjs ARM start. Available graph commands are pcb and coast followed by orient, locate WORDS, inspect ID, trace ID ID or recall ID. PCB also supports in ID and out ID. Submit route FROM TO FROM TO FROM TO in scenario order, then briefs and turn ID=VALUE for all open IDs each round. Never give an operator access to previous logs or draw10.json. The bundled scorer is for historical replay only.
