# 1231 × 20 · The Stranger at the Door

[Plan](../../../docs/4.0/1231.md) · [Commissions](commissions.json) · [Receipts](results.json)

**Pixel hypothesis.** Can a stranger take the exported source to a clean install, reproduce the visible world, then change one cause and see the intended consequence?

**3D outcome.** Two fresh agents completed a one-way handoff of Last Call using public tools. The CLI agent reproduced the original recipe and all 2,557,322 bytes of the MCP agent's page, then moved the lamp and exported again. All four fixed views of the inherited page matched the original. The opening changed visibly after the edit. The press partially hid the new light. The room still reads poorly as a repair shop.

## Boundary of the test

Two separate fresh contexts had no parent conversation, development history, solution examples from the team or access to each other's replies. The agents were instructed to use only the adapter, their own returned pictures and the supplied export. Separate installation directories and empty studio homes shared a machine. This is procedural isolation, not an adversarial sandbox. The two visits used the same pinned 4.0.0-rc.4.1231.9 archive as 18, verified against its digest and internal checksums. No development changes entered the kit. The workspace's 3.3 launcher did not handle these visits.

The first operator received the maker commission and the adapter syntax. The second received the heir commission and syntax, plus only the byte-checked contents of the returned ZIP. The only unpacked files in that parcel were README.md, recipe.json, world.html and model.glb. The maker's public README includes its sketch reference and normal re-mint instructions. No session transcript, fitted recipe, private DB, warmed manual or operator analysis passed to the heir. The second agent read the portable source to form its CLI arguments. No reverse-direction test was run.

Both used the unmodified [F07C adapter](../../1228f/loop/visit.py) and the same gas as 16. Startup, reading supplied files, formatting arguments and inspecting returned images were free. Help, errors and retries cost calls. Each response showed at most 12,000 text characters with a 150-second CLI process or MCP response limit. MCP opened a fresh stdio session per operation. Independent operator replays and audits were outside the six-call budgets. This is a tool-call comparison only. Agent authoring used model inference. No model was required for offline playback.

| Call | Maker, packed MCP | Heir, CLI |
| --- | --- | --- |
| 1 | Stage vocabulary | Create sketch from supplied recipe |
| 2 | Scene routing | Export inherited HTML and observe |
| 3 | Export manual | Export help |
| 4 | Create workshop | Update the same local sketch |
| 5 | Export HTML and observe | Export revised HTML and observe |
| 6 | Export editable bundle | Export editable bundle |

All twelve returned success. The maker saw the brickwork, left flame and obstruction. It could not identify the tool or read the material contrast. The heir saw the flame move, reported the partial obstruction and did not test navigation. Both bundle pages match the corresponding observed HTML bytes. For bundle calls the adapter also records a courier page. The transfer check uses the actual ZIP and its contents.

## What was inherited

The old and new studio references differ. Object IDs, finishes, room dimensions, palette seed, camera and walk definition survived. The heir used update_sketch on the newly minted reference. No transfer of database history, portable undo or cross-install reference continuity is implied. A semantic comparison locates the entire recipe delta at the first light's X and Y. Position changed from [2.30, 5.22, 2.12] to [3.83, 4.90, 2.12] metres. The light kept its color, intensity and radius.

The compiled page changed all 11 render groups. Ten include changed baked light attributes. For the three props those attributes are the only changes. The ceiling also changed positions, UVs and indices. The fixture changed position data. A small source edit can have a large visible consequence. These measurements do not establish selective GPU execution, a smaller runtime or greater speed.

| 1,120 × 780 view | Changed pixels on inheritance | Changed pixels after edit | Maximum channel difference above 12 | Bright amber pixels before → after |
| --- | ---: | ---: | ---: | ---: |
| Opening | 0 | 869,482 | 435,197 | 4,415 → 579 |
| Wider | 0 | 869,516 | 416,554 | 3,596 → 1,501 |
| Left side | 0 | 868,395 | 542,305 | 5,099 → 0 |
| Right side | 0 | 870,253 | 483,834 | 3,266 → 5,214 |

The separate observer loaded each HTML alone from disk with networking disabled in Chromium 158 on Linux using SwiftShader. It aligned the scene and flame clocks to 500 ms as in 19. It compared the same wheel, camera reset and opposite orbit gestures. No external requests, WebSockets or page errors were observed. Natural-time previews were inspected by the agents and were not used for pixel equality. The wider and opening captures read the canvas. The orbit captures include the page controls. Each comparison pairs the same method. The amber diagnostic counts pixels with red ≥225, green ≥100 and red minus blue ≥60. It is a scene-specific proxy for the glow. It does not measure task illumination or prove occlusion by itself.

Review of the actual views confirmed the obstruction. The existing room reviewer separately flagged press bounds overlapping the bench by 750 mm, an inner wall by 600 mm and the ceiling by 100 mm. Bounds are a fit warning, not exact mesh intersections. No corrective changes were added after either agent spent its budget. The study leaves the press in place.

## Recheck

Run `python3 research/1231/20/check.py` against the committed observations. It also rejects five evidence mutations. For another independent visit, use a new scratch root and the pinned studio ZIP. Run the commands below from this study directory with Node 24, Python 3, Playwright, NumPy, Pillow and MOJULO_CHROMIUM pointing at local Chromium. The test uses scratch copies only.

```sh
mkdir -p "$TRIAL"
bash install.sh "$KIT" "$TRIAL/maker"
bash install.sh "$KIT" "$TRIAL/heir"
```

Give the first agent the maker text and the command `python3 "$TRIAL/maker/visit.py" 2` for orientation. Append `call TOOL_NAME JSON_ARGUMENTS` for each paid operation. After it finishes, use the actual page and bundle call numbers for transfer.py. Pass only the extracted parcel to the second operator with the heir text. Its orientation is `python3 "$TRIAL/heir/visit.py" 1`. Append `mojulo ARGS...` or `mojulo-world ARGS...` to that command. Each agent can read its own returned images. No briefing on the study findings is part of the visit.

For the recorded sequence, the handoff, final verification and report use these commands. Run the first transfer before launching the second agent. Other call orders or missing returns require their own assessment. The check, viewer and exact findings describe this case.

```sh
python3 transfer.py "$TRIAL" maker 5 6
# The CLI visit takes place here.
python3 transfer.py "$TRIAL" heir 5 6
python3 replay.py "$TRIAL" first=parcel/world.html inherit=heir/logs/1/page-2.html final=revised/world.html
python3 orbit.py "$TRIAL" orbit first inherit final
python3 orbit.py "$TRIAL" reverse first inherit final
python3 record.py "$TRIAL"
python3 check.py "$TRIAL/results.json"
python3 pack.py "$TRIAL" "$OUTPUT"
python3 qa.py "$TRIAL" "$OUTPUT"
```

The original and revised recipes and the command arguments are in results.json. File equality and frame equality are distinct from a new independent visit. Further testing should cover other scene classes, reverse handoff and whether the existing checks can prevent an obstruction within the same allowance.
