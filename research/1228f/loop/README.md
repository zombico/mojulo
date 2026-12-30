# F07B · The complete creative loop

30 December 2026 · [Goal progress](../../../docs/4.0/1228f.md) · [Briefs](briefs.json) · [Visit records](results.json)

Can an agent make a 3D page, see what a creator will open, decide what to change and check the same design again within six calls?

## What changed in the studio

`export_model` already owns the page bytes. Passing `observe:true` sends those bytes to local Chromium with external requests blocked. The reply carries a SHA-256 of the page, the viewport and an opening PNG. The CLI writes the image and reports its path. MCP carries an image block beside the text receipt. Neither route requires an extra inspection tool. A failed preview leaves the saved page and its delivery data intact, with `captured:false`. No browser is downloaded. A frame can still show a poor composition.

The creation and revision tools share a saved reference. An ordinary sequence is `create_sketch`, `export_model`, `update_sketch`, `export_model`. Set observation on both exports. In packed MCP the first and third calls go through `pack_diagram`, the others through `pack_world`. Keep the first page separately if you need both versions. Exporting a revision normally replaces the file at that reference.

## What the visits showed

Seven fresh sessions from one model family used isolated homes. They saw the installed orientation and their own tool replies. The courtyard brief is unchanged from F07. The harbour explicitly requests a second look. We counted help, errors and retries. Initialization and viewing the image in a reply were free. Each reply exposed up to 12,000 text characters plus its image. Participants reported their first observation and intended change before the next call. They received no feedback. The equal budget covers studio calls. It does not equate elapsed time, reasoning tokens or GPU work.

In visits 1–3 every participant chose a GeoCube. Both courtyard attempts missed the required title on their first call. The scene interpreter read pond and dusk for the courtyard, rocky and island for the harbour. The large HTML pages saved but the initial ten-second canvas wait expired. The two CLI users made replacement block scenes and saw them only on call six. The MCP user tried a missing inspection tool, received no decodable WebGPU reply and retried HTML. No visit completed a verified same-reference revision. A missing response is recorded with a null exit.

We kept those results. We changed the guide to include the title, separate broad terrain from placed landmarks, and share the same edit and observation instructions across both entrances. Observed GeoCube exports include their stored interpretation when available. A preview uses the authored canvas dimensions where declared, lowers sample density, and allows longer for readiness. Several changes landed together, so these visits cannot isolate the effect of any single change.

| Revised visit | Surface | What the participant saw and changed | Observed calls |
| --- | --- | --- | --- |
| 4 · Bramble Shoal | MCP | A clipped roof prompted a shorter tower and a shift of the island and pier. The finial came into view. | 3 and 5 |
| 5 · Buttercup Bay | CLI | The flag and water met the edges. The second view fits both and includes a buoy. | 3 and 6 |
| 6 · Embers on the Water | MCP | Sparse banks, two stray posts and a detached reflection prompted a closer composition with fuller banks. It clips the maple crown. | 4 and 6 |
| 7 · Ember Pond | CLI | A bare edge and small lantern prompted bamboo and a larger lantern. The browser crashed on call six. The saved revision opened in a separate operator check. | 3 only |

All four revised visits changed the same design after seeing it. Three agents saw the result again within budget. The operator recovery for visit 7 does not count as an agent observation.

The agents built stylized scenes with painted boxes. The amber reflections stay fixed as the camera moves. The edits demonstrate decisions based on a visible result. A better camera fit can coexist with a new crop. The studio suggested the workflow, the agents chose the changes. This small set cannot establish a general success rate, unprompted tool selection outside the studio, or the quality of every renderer.

## Verification and boundaries

We retained the first page before re-export, checked the digest of every returned frame's source page and reopened the files independently with offline Playwright in Chromium 143. We compared RGB pixels at the reported viewport. A changed pixel means a channel differed by more than 12 levels. This threshold ignores small raster differences. It cannot score a design. All nine images returned to participants matched the offline check at that threshold, with no external requests or script errors. The offline replay of visit 3 needed a retry after a browser target crash during another render. The first WebGPU attempt in visit 2 ended before an MCP reply could be decoded. Its process exit is unknown.

The matched CLI and packed stdio control used the same two-block recipe. The original and revised page hashes agreed across transports. The control also tested default export, explicit false, preview without writing, and an edit by JSON Pointer. The contract checks cover failed capture, blank centre, script error, local browser unavailable, format guards and tool payloads. Separate early capture probes returned images for an existing fitted portrait and a small WebGPU page. They are outside the fresh trials. The roughly 21 MB GeoCube courtyard crashed the renderer on one replay. After we cleared temporary compilation caches, the identical page rendered in isolation. Its opening showed a dark path and a figure. The requested courtyard landmarks were absent from that view. Visit 7’s last page also rendered in the separate check. Neither recovery is counted as an in-budget observation. The timing alone cannot identify the crash cause. Browser reliability under load and native plugin delivery remain open.

## Replay

Use the [F06E offline installation](../packaged/README.md) on Linux x64 with Node 24, Python 3 and local Chromium. Put the installed kit under `kit/` in a scratch directory. Copy this branch's `control/lib/mcp/server.js`, `tools/sketches.js`, `tools/sketch-model-export.js` and `tools/visual-observation.js` into the corresponding locations under `kit/studio/node_modules/mojulo/lib/mcp/`. Keep the F07 fitted portrait catalyst. The installed package version remains 4.0.0-rc.3.f06e.1. These are local overlays. No live channel changed.

Copy the scripts beside `kit/`, set `MOJULO_CHROMIUM` to the executable and use a disposable home. For example, run the following from that scratch directory.

```sh
export MOJULO_HOME="$PWD/state" MOJULO_SEMANTIC_INDEX_DISABLED=1 MOJULO_UI_NO_FETCH=1
node contract.mjs
node --import ./no-browser.mjs contract.mjs --no-browser
python3 smoke.py
```

For a fresh visit run `python3 visit.py N` once. Odd numbers take CLI arguments after N, even numbers take `call TOOL JSON` for packed stdio. The adapter opens a fresh process per call and allows 150 seconds after acquiring the shared lock. Use a new number for every visit. The first three used the earlier overlay. The last CLI visit also had a browser crash listener added during setup. It did not change the successful response format. For saved HTML with images, run `python3 replay.py N` with Playwright and Pillow. In this repository `python3 check.py` validates the compact records without a browser. References and hashes can differ between runs.
