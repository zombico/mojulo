# F06F · The actual installation

29 December 2026 · [Release progress](../../../docs/4.0/1228f.md) · [Measurements](evidence.json) · [Frozen candidate](../packaged/README.md)

**Native acceptance remains open.** One operator ran the F06E Work launcher in a ChatGPT Work workspace, transferred the results through Library and used the Claude Code CLI profile on return. The private Work plugin installer and a running Claude Code session were unavailable. Both plugin manifests and both CLI versions were 4.0.0-rc.3.f06e.1. The host checks below require the actual private plugins to load.

## What survived the handoff

- The Work launcher began with no recipes. A new shell found the same saved reference, `maple_court`. The edit moved all 18 lantern pieces 4.08 m to the right. The other 235 blocks, including the steps, were unchanged.
- Exporting HTML alone left the old ZIP beside the new page. Regenerating the bundle replaced it. Its HTML, GLB, manifest and README matched the corresponding loose files byte for byte. Include the separate `script recipes --out` export for import. The bundle’s `recipe.json` contains the bare manifest.
- Both Library downloads matched the uploaded bytes. In one empty home the revised portable recipe regenerated the exact standalone page. In a second empty home the original recipe plus the same edit regenerated the exact revised ZIP. The CLI reported the Claude Code adapter.
- Offline keyboard entry at 1280 × 720 showed the lamp on the intended side and all three steps in each revision. At 840 × 610 the lamp and lower steps were cropped. All four keyboard views stayed still at rest and changed on W. A probe on a temporary copy of the retrieved page crossed the steps and settled at 2.24 m, up from 1.70 m.
- In four headless Chromium click captures, pointer lock was followed by a movement of (−220, −22) without deliberate motion. The revised lamp disappeared from view. In the camera probe, clicking turned the view 0.484 radians left even after hovering for 500 ms. Hovering then pressing Enter put the reverse movement before lock and kept the original heading. A physical mouse and a normal browser still need checking.

## Run in each native host

Use the matching F06E ZIPs and START-HERE.md from the private kit. Keep the public plugin out of the test session. Use separate empty workspaces per host. Record the actual loaded plugin version, both CLI versions and how the host surfaced Mojulo. Keep this fixture and its results out of the session.

1. In a new session ask “Make me a walkable courtyard with a lamp on the left and three steps. Give me an offline page, an editable copy and a ZIP of the model.”
2. Save the files and reference. In a fresh conversation with the same project ask “Move the lamp to the right. Keep all three steps visible when I enter. Give me the updated files.”
3. Record any manual help. Download through the host, open offline and compare the two revisions. Try Tab then Enter and a mouse click separately without moving after the click. Record the viewport, browser and whether the lamp and steps are visible. Walk up the steps.
4. Confirm the reference survived and the new page, editable recipe and ZIP agree. Import the delivered recipe in a clean home and compare the regenerated scene. Record missing files or unexpected prompts alongside successful results.

This tests delivery. The Claude plugin description already mentions the courtyard and lamp exercise. Independent discovery would require a different commission. Keep the two host results separate.

| Native evidence | ChatGPT Work | Claude Code |
| --- | --- | --- |
| Private plugin loaded and selected | Pending | Pending |
| New conversation resumed the same reference | Pending | Pending |
| Native download, entry and clean import | Pending | Pending |

## Reproduce the local checks

Start in this directory on Linux x64 with the [F06E prerequisites](../packaged/README.md). Supply the unpacked outer kit and a new scratch directory. The script verifies the three archive hashes, installs the Work launcher, exports both versions and checks two clean CLI homes. It does not automate a host or Library. Run sequentially with room for temporary files. A repeat install received SIGKILL during npm ci. After removing a redundant scratch installation, a fresh run reproduced all eight file hashes and passed both comparisons.

```sh
bash replay.sh "$KIT_DIR" "$NEW_DIR"
cat "$NEW_DIR/checks.json"
```

For the optional camera checks use Python Playwright and Chromium. The first command captures the unmodified pages in the current directory. The second instruments a temporary copy. Camera distances after W can vary slightly with frame timing.

```sh
python3 ../dipstick/reliability/entry.py "$CHROMIUM" "$NEW_DIR/v1/world.html" "$NEW_DIR/v2/world.html"
python3 probe.py "$CHROMIUM" "$NEW_DIR/v2/world.html"
```
