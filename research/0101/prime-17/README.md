# 0101 × Prime 17 · The Inheritance of Relationships

**Which setting can I change to affect this outcome, and what else will move?** Prime 16 counted tool descriptions and candidate transfers. The earlier Prime World manual already tested nearby numeric settings in inherited recipes. Prime 17 lets the local operator work backwards from the observed outcome, then try an exact number on a copy of the current source before editing.

## Three tests across systems

| Source and consequence | What the preview found | Independent check |
| --- | --- | --- |
| Game rule and saved progress | Increasing pickup radius from 0.25 to 0.75 changed collection inputs. Trail geometry stayed fixed. | Both runs had already earned pickup 2. The same landing at (0.5, 0) unlocked the exit only in the revised world. Progress survived reopening and the motion digest matched across refresh. |
| Floor plan and access | Moving the kitchen from x = 10 to 11 ft removed its link to the lounge. | Widening it by a foot changed only the kitchen geometry. Moving into the lounge was refused. |
| Simulation and game clock | The scenario clamps lengths below 2. Small probes around 1 missed length entirely. A wider sample at 3 revealed it. | At 1.01 nothing measured changed. At 2.1 the period changed while the half-cycle stayed at four turns. At 4 the half-cycle took six turns. |

All three prospective reviews matched the ordinary refresh planner for the edited source fixture. Only the game test applied a refresh and replayed a move. A world link describes connectivity. A geometry comparison does not establish what a player saw.

## Try it

Use the local operator with the matching world runtime. Find a supported inherited save and its source through `forward_context({"path":"bind"})` and `prime_world` list and inspect. Send one of these questions to `prime_world` with your own refs. Skip to the narrowest question you can already specify.

```json
{"op":"previewRefresh","ref":"trail","recipeRef":"studio-trail","change":{}}
```

```json
{"op":"previewRefresh","ref":"trail","recipeRef":"studio-trail","change":{"effect":"collection inputs"}}
```

```json
{"op":"previewRefresh","ref":"trail","recipeRef":"studio-trail","change":{"path":"/game/mechanics/0/pickups/0/radius","value":0.75}}
```

Read up to four candidate paths at once. Pass nextOffset as offset alongside effect for the next page. Indices in paths start at zero. Pickup numbers in the review start at one. Omit change for the original full preview, including editing instructions. If the source has pending edits, review those first. To persist an authorized change, edit the original source, preview again without change and use the resulting clocks and digest for refresh. Reopen and check the outcome.

The [impact reader](../../../control/lib/prime-world/impact.mjs) reuses the [manual](../../../control/lib/prime-world/manual.mjs), manifest patcher, installed inheritance code and [refresh planner](../../../control/lib/prime-world/refresh.mjs). It compares the same compiled outputs on both sides, excluding incidental stamps from progress bookkeeping. It returns no speculative commit digest. The existing disposable evidence cache can still be populated. Neither the source nor the world is edited by the question.

## Cost and limits

UTF-8 bytes of compact result objects from the [replay](results.json), excluding transport and requests.

| Question | Full preview | List effects | First paths page | Test one value |
| --- | ---: | ---: | ---: | ---: |
| Passage | 1,827 | 325 | 552 | 538 |
| Pickup | 2,281 | 315 | 721 | 547 |
| Clock | 1,248 | 358 | 670 | 668 |

A known path made the three test responses 1,753 bytes together versus 5,356 for the full previews. These answer different questions. Taking every step can cost more than a full preview. The clock sequence alone used 1,696 bytes. No fresh-agent or session-level savings were measured.

This works on current Prime World inheritances and observed numeric inputs. Each reverse lookup tries at most two additional values on each of the first four locally quiet paths. A sample reports sensitivity for that setting. Rejected probes, omitted paths and unchanged samples cannot establish independence. Even an accepted trial still needs studio validation, authorization and a fresh review. Other tools do not gain dependency tracking automatically.

## Reproduce

Run from the checkout with Node 24. The [test](check.mjs) uses isolated world saves, an in-memory source lookup, the installed studio loader, the actual worker for exact previews and the game refresh, and separate checks for denied access, invalid paths, pending edits and stale clocks or digest.

```sh
node research/0101/prime-17/check.mjs > /tmp/prime17-results.json
diff -u research/0101/prime-17/results.json /tmp/prime17-results.json
node --test --test-concurrency=1 world/propagation.test.mjs world/time.test.mjs world/light.test.mjs
```
