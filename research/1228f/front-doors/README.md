# F06C · The Two Front Doors

29 December 2026 · [Form](../../../docs/4.0/1228f.md) · [Previous kit](../last-mile/README.md) · [Visit record](visits.json)

> Make me a little walkable pottery workshop with a blue workbench, a kiln and a window. Give me something I can open offline.

A different fresh agent inherited each workspace and the original request.

> Move the workbench closer to the window, but keep the path to the kiln clear.

## What reached the recipient

| Entry | Installed kit, creator + editor | Local revision, creator + editor | Verified change on the repeat |
| --- | --- | --- | --- |
| Bare CLI | 6 + 6 calls. Both exports failed | 4 + 6 calls. Two HTML files | 16 blocks moved 20 cm. Rear gap 4 cm. |
| Work candidate | 6 + 6 calls. Both exports failed | 6 + 6 calls. Two HTML files | Top moved 7 cm. Brush pot group moved 2 cm to clear the sill. Rear gap 5 mm. |
| Claude candidate | 6 + 6 calls. Two HTML files | 6 + 6 calls. Two HTML files | 16 blocks moved 7 cm. Rear gap 5 mm. |

Each agent had up to six CLI calls, including help and errors. Setup, versions, orientation and packaged skill reading were free. The cap per reply was 12,000 characters. Editors inherited local state and files but no prior conversation. All six editors used the existing reference. This is one pair per condition from one model family. The entries describe packaged guidance and local launchers. Native ChatGPT and Claude sessions, marketplace installation, attachment delivery and comparative model quality were outside this test.

**Original kit.** The CLI and Work creators each supplied a list of placed objects in a room's furniture field. Both saves and both subsequent edits succeeded. All four export attempts failed on the same field. No usable window position or kiln route was established. The Claude-guided creator read the interior skill and built a controllable scene. Its editor moved the bench 6 cm toward the window. Both files opened offline and W advanced the visitor from y = −1.82 to about −1.2 m. The pilot responds even though the generic Walk button is absent and the export reports walk false. Its opening view contains distracting dark silhouettes. This is weak guidance for someone receiving the file.

**Repeat.** We added a short blockout example to orientation and reused the renderer's validation before saving composed or fitted furniture. All three fresh creators chose greybox. None encountered the new refusal. The example may explain the convergence. The study cannot separate prompt effects from sampling variation or establish general creative quality. In each edited manifest only the y coordinates of the bench group changed. The windows and kilns were unchanged. Each bench already stood close to the window.

**Independent playback.** The six repeat files opened and responded to W, but selecting Walk started at the geometry centroid beside the bench. The boolean had replaced the computed entry. The greybox resolver now owns its seat. Explicit objects survive and false stays off. Using separate clean homes, the operator imported and re-exported the same six manifests. All six matched their source manifests and emitted an eye 1.7 m above the entry. The final opt-out change left all six HTML files byte-identical to these corrected exports.

Chromium 143 with SwiftShader opened all 14 HTML files from disk offline. There were no HTTP requests or page errors. At 1180 × 860 we compared idle frames with frames after holding W for about half a second, selecting Walk when present. The record includes mean absolute RGB changes. In separate copies of the three corrected edits, [the route check](kiln.py) exposed the camera position for observation and sent walking keys. It strafed across the entrance first and reached the floor in front of each kiln within 25 cm of its centre line. A first diagonal trial in the CLI room climbed the projecting ledge. A clear approach exists. Collision behaviour at the kiln deserves separate attention.

**Handoff.** The repeat Claude creator also exported a bundle. After the editor requested HTML only, the earlier ZIP still contained the original room. Match the delivered recipe to the actual HTML. Regenerate any requested bundle after an edit.

## Reproduce

Use the kit and archive hashes in [visits.json](visits.json). The baseline source is [5551997](https://github.com/zombico/mojulo/commit/5551997ba1e06695fc2b4670eaec024ed29cc924). The plugin sources are [Work 9b9b556](https://github.com/zombico/mojulo-chatgpt/commit/9b9b556048dc045b19e6522bef9e5d9fef7df6a5) and [Claude 0c7d0c8](https://github.com/zombico/mojulo/commit/0c7d0c88a8cab16b3edcc6597d9d1a795886398e). No version bump, publication or tracked plugin update.

1. In a fresh study directory place [visit.py](visit.py) and [close.py](close.py), the installed kit at `kit/studio` and unpacked plugin roots at `work` and `claude`. Run the Work candidate setup script with the absolute workspace `visits/2` and kit ZIP paths. The CLI and Claude lanes use the same installed kit with separate homes. The Claude lane uses the Claude Code profile. The Work wrapper selects its own home.
2. Give separate participants `python3 visit.py N` and up to six calls via `python3 visit.py N mojulo ...` or `mojulo-world`. The two Claude creators also read `skill design-interior`. Use the logged arguments to replay, substituting new refs and workspace paths. Isolation partly relies on instructions. Close slots 1–3 before starting 4–6 with `python3 close.py 1 2 3`. Close the editors the same way. Slot N + 3 intentionally shares workspace N.
3. Repeat in a separate directory with only the two changed MCP modules installed from this revision, including for Work. We reused the Work launcher against the same local overlay. Keep the kit version unchanged to identify the base. These are source checks, not a repackaged candidate.
4. Add the two changed graph modules for the operator pass. Run `python3 check_furniture.py /absolute/path/to/mojulo` and `python3 check_walk.py /absolute/path/to/mojulo`. For each recipe use a fresh home, `mojulo script recipes --in DIR` and `export_model` with HTML. Compare the manifest with the exported recipe and the emitted WALK configuration. With Python Playwright, run `python3 kiln.py /path/to/chromium cli.html work.html claude.html` on the three revised rooms in that order. This last check is specific to these layouts.

The next release question is whether a returning creator can choose an upgrade without losing the old project. Carry this study's fixes into the next kit for verification. Keep the existing plugin candidates and the live branches separate.
