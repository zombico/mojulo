# F07C · The Inheritance of Craft

30 December 2026 · [Release progress](../../../docs/4.0/1228f.md) · [Briefs](briefs.json) · [Calls](results.json) · [Operator checks](verification.json)

Can a fresh agent get from a request for specific materials, light, atmosphere or a face to a visible revision in six studio calls?

**Two of ten saw a first frame. Neither saw a revision.** Both first frames were painted block rooms. The updated guide helped the next two workshop agents choose lit interiors, but neither received an image. A creator asking for a warm wooden bench and a polished tool would still have to decide how to get those materials into the shot.

## Conditions

We used the local F06E kit (4.0.0-rc.3.f06e.1) with the [F07B](../loop/README.md) changes at 253745db, then overlaid the revised shared orientation, sketch cards and fitted portrait instructions. No public package changed. Ten fresh sessions from one model family used separate homes, an ordinary brief and the [same adapter](../loop/visit.py). No development history or advice during a visit. Initialization or orientation was free. Each help request, error, retry and studio action cost one of six calls. The adapter allowed up to 12,000 characters and the returned image per reply. Participants described what they saw before further work. The budget controls calls, not computation time or reasoning tokens.

Odd visits ran the CLI. Even visits ran packed MCP over stdio. Calls were serialized with a 150-second limit per call. These local tests do not measure native plugin selection. The portrait and river prompts repeat F07. After six visits we repeated only the two briefs where we changed the guide. Different agents and variable resource availability limit comparisons. The brief did not ask for a revision. A verified revision requires another observed export of the edited reference.

| Brief and visit | CLI | MCP |
| --- | --- | --- |
| Workshop, initial | 1 · On call 4 saw a roof over most of the scene. A lighting edit failed and an inline plan lacked a saved reference. | 4 · Removed unsupported lights and saw the exterior on call 6. |
| Portrait, initial | 5 · Outfit validation failed. The corrected attempt exited with −9. | 2 · A weapon field failed validation. An inline plan lacked a saved reference. |
| River, initial | 3 · Saved HTML on call 4. Observation aborted. Subsequent exports exited with −9. | 6 · Saved HTML without observation on call 4. Other exports lost the connection. |
| Workshop, revised | 7 · Grid and prop errors, then a gen-7 stage on call 5. Export exited with −9. | 10 · Replaced an unsupported hammer. Saved a gen-7 stage and exported twice. Both previews reported a page crash. |
| Portrait, revised | 9 · Found hero-outfit directly. Three builds exited with −9. No saved ref. | 8 · Found hero-outfit directly. Three builds lost the connection, including the simple example. No saved ref. |

Both initial workshop agents asked for a missing greybox card and attempted lights on painted blocks. Both later agents opened the stage card first and independently chose a workbench, press and placed warm light. The final grid and prop wording was added after the trials and checked by loading both cards through both entrances. It has no fresh trial yet.

All four portrait agents found fit-sand-surface. The initial two tried an absent hero section before hero-outfit. The revised guide gives the actual section names and explains what a fitted shot includes. With no portrait image we cannot judge the robe, eyes or lighting.

Both river agents chose GeoCube. The CLI interpretation recognized mountain, river, grass and dawn. It left moving, water, rocks, along, bank, catching and light unread. Either scene could still contain some of those features. We could not verify the river visually, including two later attempts to open the CLI page in Chromium.

## Operator evidence outside the budget

* **Workshop 7** used the same saved reference in a copied home. A CLI export with a 512 MiB old-space limit saved HTML. Its inline preview crashed. **Workshop 10** used the exact call 6 HTML. Both subsequently opened offline in separate Chromium contexts with no external requests or page errors. Both show a flame, block masonry and a bench. The bench and objects look stone-like. Neither view clearly distinguishes wood from polished metal.
* **Portrait 8** was retried separately through the CLI with the simple call 5 input. At 512 MiB Node exhausted its heap. At 820 MiB the process exited with −9. A closed MCP stream or killed process alone does not establish a cause.
* **Control 21** used one reference and three observed exports. Changing only the lamp from #ff9342 to #469bff changed 11,018 of 491,400 pixels by more than 12 in any RGB channel. All were inside x 173–277 and y 72–211, around the flame and glow. The first emitted surface light retained equal red, green and blue values of 6.1791. In this toned room the flame colour alone does not give the masonry a warm or blue cast.
* Keeping the second colour and changing only the era from gen-7 to gen-6 reduced embedded normal map entries from 17 to 0. This switches multiple effects together. It cannot isolate the visual contribution of normal mapping.

## Recheck

Run `python3 check.py` for the compact records, or pass the local study root to verify hashes of the saved visit files too. The study directory is disposable. Use [the setup instructions](../loop/README.md) to run new visits. Control 21 has the ordered CLI inputs in verification.json. Substitute the new reference on replay. Compare the recipe files and count occurrences of `"normal":"data:image` in each page. The light key is in the first emitted lights array. Compare RGB frames of equal size using the maximum absolute channel difference per pixel.

With Playwright and Pillow, use `python3 reopen.py room=logs/10/page-6.html` beside the corresponding reply-6. Set MOJULO_CHROMIUM to the local executable. Each mode writes an audit and PNGs next to the saved page. A changed frame alone cannot identify moving water.

**Next shipping check.** Keep the brief and budget fixed. Measure build, file write and capture separately. Verify that a saved page can be observed again without rebuilding it. Then require a visible material distinction and a checked revision before calling the workshop complete.
