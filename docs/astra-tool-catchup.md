# Astra tool catch-up

Audit baseline: `1129-rc` at `5100851`, including PRs #203 and #204 (visuals,
vehicle registry and its Mana UI/side-map ancestry, Game Bible Studio and
audio). This is an inventory of merged work, not a feature list for npm
3.3.0. PR #205 was open at the audit baseline and is not part of this pass.
The CLI's `mojulo call` and MCP dispatch through the same registry. Prefer
the existing tool plus a focused vocabulary card over a second entry point.

| Merged feature | Tool path | Audit and correction |
| --- | --- | --- |
| Street signs and polished frontages | `compose_world`, base `city` | **Fixed:** the legacy/fractal path dropped `streetSigns` and `streetDetail`. Both now validate and persist in legacy city units. For the native city-plan path the existing fields remain inside `overrides.plan`, in metres. |
| GeoCity street polish, walk highlights and building families; GeoTown profiles and shop interiors | `create_sketch` / `update_sketch`, `kind:'geocube'` | Already accepted by the recipe. The `geocube` sketch card now explains the separate paths, destination, seeds, and furnished shops. Interior finishes are inherited from tenant cards, not an independent renderer switch. |
| GeoCity highway connections, gantries and traffic polish; family vehicle shapes, city ride and chase | Existing `geocube`/vehicle recipes and driving runtime | Automatic refinements on the supported profiles. Keep known highway and ride controls; do not invent switches for the revised ramp or follow camera. |
| Hijack City shifts, queues, office/photo workflow and Dispatch layout | Existing city opening and `design_game`/`create_game` interface | City-specific game logic, not generic MCP actions. UI art and Dispatch are existing recipe keys; picture slots now documented in the interface card. |
| Hard-surface bevels, per-part finish and lighting | `mint_solid` (Workbench/code), `update_sketch` | Already connected through the finish fragment of the Workbench card. No standalone tools for individual edge or material dials. |
| Physical signs, repeat posters, graffiti and mural mesh | `mint_solid` Workbench; mesh manifest batches | Already connected; documented in the Workbench card with `update_sketch` IDs. The stand-alone SVG scripts are source-side workflows, not advertised as portable MCP exporters. |
| Inlaid floor borders | Rectangular room `create_sketch` / `update_sketch` (`scene.floorBorder`) | Already accepted; the two-point room card now documents the opt-in. Not a general floor-plan control. |
| Fine rain, local rain lights and stable impact positions | `compose_world` (`overrides.weather`), or a stored manifest's `weather` | Style and light fields were accepted but missing from the weather card. Ground anchoring is automatic. |
| Reflective puddles and the Rain Market lighting setup | Existing wet-plane emitters; named lights in the scene | Live reflection is automatic on emitted wet polygons. Surface selection, mirror override and the demo's authored lighting are not a universal World-tool recipe. **Remaining:** a portable way to mark supported puddle surfaces and choose sky-only reflection without editing a payload. Do not confuse rain with a puddle authoring control. |
| Directed dungeon bays, burial fit and new starter rooms | `get_view_vocab` `stage/<kit>` → `create_sketch` of the starter | Already connected through generated stage cards. This is distinct from `compose_world`'s organic chamber `dungeon` base. Keep the measured opening/room envelope on the authored kit. |
| Side-map guard stations, gantries, panoramas, combat effects and workbots | `create_sketch` of a geocube side map; game's side-map rail | Zone options now discoverable in the geocube card. The inherited animation and effects respond to play; they aren't separate controls. Local panorama art still needs a shipped image. |
| Game Bible Studio, themed front and localized title art | `design_game`, `create_game` / `export_game` for play UI | **Fixed:** Studio now reports its eligible companion URLs in `bibleStudio.books`, from the same rules as HTML. Classic responses retain their shape. Existing UI and title art authoring keys are now in the game vocabulary. |
| Score Book, exhibit ambience and boss sound | Score Book from `design_game`; `create_exhibit` `tour.soundtrack`; existing SFX recipes | Existing recipe paths, including the tour card. A Score Book JSON decision is distinct from mastered audio. The added boss fallback cues use the existing SFX resolution. |
| Beats lengths, locks, probability-aware duck, phrase timing and note transcription | `create_beats` / `update_beats` / `export_beats` | **Fixed:** `export_beats` now exposes `format:'score'` for editable grid transcription. Existing WAV and MIDI are unchanged. Pattern fill authoring and direction/transformation helpers still live in source; transcript warnings name live articulation to revisit. |
| Sample packs, ensemble casting, six-note development, local mix rendering | `mojulo sounds status/prepare/coverage/cast/develop/arrange/render` | Available on the CLI; installed instruments are machine-local. **Remaining:** any MCP equivalent should use asset refs or a scoped handoff, not expose arbitrary workstation file paths. |

## Regression checks for future merges

When a feature has an authoring decision, prove it survives mint and edit via
the public tool, then verify the renderer or export receives it. Add the recipe
shape to its existing vocabulary card. For output-only changes, test the
existing path without adding a toggle just to list the feature. Keep opt-ins
absent from stock recipes and keep `tools/list` under the existing cap. Do
the same audit on PR #205 only after its contents land.
