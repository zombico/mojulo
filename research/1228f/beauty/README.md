# F07 · The Inheritance of Beauty

29 December 2026 · [Goal progress](../../../docs/4.0/1228f.md) · [Commissions](briefs.json) · [Calls and exports](visits.json) · [Browser checks](viewing.json)

Can a creator ask for a finished scene in ordinary language and see the visual capabilities that shipped with the studio? We checked what the agent chose, what the tools accepted, what the exported files contained and what became visible. Those are separate observations.

## Frozen F06E

Six fresh sessions from one model family saw only the installed CLI. Each of the three briefs ran twice. All six visits spent six calls. There were two standalone pages, three other saved projects and one unconfirmed save. A local dashboard address counted as a saved project only. The test says little about other commissions, other model families or live plugin selection.

| Brief | What the agents chose | What a recipient got |
| --- | --- | --- |
| Dusk courtyard · 04, 07 | Both sought a missing greybox manual, then exceeded the 400-box cap and simplified. Both painted a reflection with geometry. | 04 exported HTML. The maple, pavilion and lantern were recognizable. The lower stones and most of the reflection fell outside the opening frame at 640 × 400. 07 saved on call six. |
| Dawn river · 05, 08 | Both chose terrain at real-world scale. 05 lost settings for sunrise, water and rocks. 08 was refused for weather.time. | 05 exported HTML. 08's revised build received SIGKILL on the last call. Neither tried the GeoCube path. |
| Swordswoman · 06, 09 | Both chose create_character. Both asked for a nonexistent layered hero section and spent call five on a refused character. | Both saved on call six. Neither exported the requested portrait or used the fitted face route. |

No frozen visit invoked the WebGPU exporter. The character help mentions the fitting guide in its spec field. Finding the general tool did not reliably lead to the specialized operation.

## Changes under test

The [CLI opening](../../../control/lib/mcp/server.js) now points to GeoCube for scenery, Vexar for art direction, the captured and missed words, and a second, optional WebGPU export for supported paths. It keeps the real-scale terrain and custom layout routes available and states the box limit up front. For a realistic adult close-up it locates the fitting guide and silent portrait export.

The first guidance trial exposed a conflict. The fitted-face example explicitly selected a landmark head. That rejected a facial emote on the otherwise realistic hero. [The corrected example](../../../control/lib/mcp/catalysts/fit-sand-surface.md) leaves head unset so the realistic body uses its relational head. This changes guidance, with no changes to existing characters, rendering or the frozen ZIP.

### What changed in the fresh visits

| Visit | Outcome | What we could see |
| --- | --- | --- |
| 10 · courtyard | The agent used Vexar, created a GeoCube and checked the saved brief. Only pond and dusk registered. It switched to a 397-box layout and exported on call six. | The maple, lantern and screens are visible. Fixed colored marks suggest the reflection. The lower step is cropped. The switch created a second recipe. |
| 11 · river | The agent used Vexar, created a GeoCube, checked the stored brief and exported HTML and WebGPU on calls four and five. Mountain, river, grass and dawn registered. Flow and bank rocks were among the unread words. | Standard HTML opened on a dark path with a figure. WebGPU showed grass, trees, ground textures and a dawn sky. Its initial camera mostly missed the water. The river camera showed the channel and highlights. Two live samples 2.4 seconds apart were identical. Water movement remains unverified. |
| 12 · portrait | The agent found the fitting guide on call one. Its fifth call exposed the head conflict and invalid outfit overrides. It saved a fitted adult character on the last call. | No page. |
| 15 · corrected portrait | The agent found the corrected guide immediately. The fifth process died with SIGKILL after saving. The agent used its chosen reference on the sixth call and recovered a 12-second fitted listening clip. | Playback reached 12 seconds offline with visible facial movement. The export reported body false. Compared with the operator control, only the three hair tint values changed in the HTML. The requested custom light, robe and sword crest did not reach the portrait. |

### Independent checks

- 08's last command succeeded when replayed unchanged in a clean home. That establishes that the recipe could be built. No extra export call was granted. 05’s file existed, but Chromium crashed on capture. An isolated retry timed out during the screenshot. Its appearance remains unverified.
- The [operator check](control.json) added one listening emote to the corrected fitting example. The CLI accepted the hero and exported a 12-second silent fitted portrait. We pressed Play, the timer advanced and the face changed. This isolates the face path. The operator supplied neither a sword nor custom wardrobe. The create call took about 141 seconds on this machine, beyond the visit timeout. Timing depends on the environment.
- 11's WebGPU export reported one river, grass, eight textures, 4,802 instances and zero stones in its stone counter. That counter alone cannot establish the presence or absence of rocks in the image. In software Vulkan the first frame took about 38 seconds in still mode. We waited for first-frame completion before accepting the image. Add --river to observe.py to use the existing river camera with controls hidden. Add --play for either fitted portrait in a 640 × 820 window.
- The ordinary language requests never named the technology. The revised orientation did. The final portrait visit used the corrected guide and the same CLI wording as the first three follow-ups. This is evidence for discoverability through packaged instructions. The sample is too small to estimate success rates or attribute all changes to the wording. These trials leave custom lighting, physically responsive reflections, sustained animation and the rest of the research portfolio open.

## Method and limits

- Use [the F06E offline kit](../packaged/README.md), Node 24 and Python 3 on Linux x64. Verify the kit SHA-256 and the two versions. In separate empty directories put the installed kit under kit/ and copy [visit.py](visit.py) beside it. The updated directories use copies of the installed package with only the two files above replaced at the same paths below studio/node_modules/mojulo, dropping the control/ prefix. For visits 10–12 replace only server.js. For visit 15 include the corrected fitting guide. All still report the F06E base version.
- Run python3 visit.py N for free orientation. Repeat with a command after N, e.g. python3 visit.py N mojulo help create_sketch. Each agent had a new conversation, a fresh home and up to six sequential commands. Help and failures counted. Setup and the identical orientation within each condition were free. Each reply was capped at 12,000 characters. Agents could compose inline JSON. No checkout, previous conversation, example project, external assets, rendering tools or feedback from the observer. Participants used the runner by instruction. This was not an OS sandbox.
- An initial concurrent pilot (01–03) lost CLI processes to SIGKILL. We excluded the whole pilot, removed redundant scratch installations and serialized calls before the recorded run. Each command had 120 seconds after acquiring the lock. Scheduling time did not count. The summarized block arrays in visits.json carry counts and SHA-256 over compact UTF-8 JSON. The accompanying evidence archive includes the original commands. Generated references vary across replays.
- Run python3 observe.py /path/to/chromium /path/to/world.html NAME from a fresh working directory with Python Playwright and Pillow. The observer uses offline headless Chromium 143, software rendering and a 640 × 400 viewport. For a GeoCube WebGPU still add --still. It waits for the renderer's first frame where available. The initial 04 and 11 standard captures used the same defaults, with no query. A change between captures can come from the camera, a figure or lighting. It cannot by itself establish flowing water, live frame rate or hardware performance.
- Use python3 check.py in this directory to validate the records. The source changes are on the release research branch. The tracked plugins and published packages remain unchanged. Pixelizer work is separate.
