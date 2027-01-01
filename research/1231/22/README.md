# 1231 × 22 · The Freedom of Inheritance

**What should survive a change of engine?** A creator can bring a plan, an example, a half-finished object or just a wish. The agreement is about what must be true when they come back. The choice of method stays open unless the person specifies it.

## What the original prompts did

The comparison point is [v3.3.0](https://github.com/zombico/mojulo/tree/33bfcca60649096c29784ab57d3e294a92470556). I compared its public [starts and generator](https://github.com/zombico/mojulo/blob/v3.3.0/control/scripts/plugin-skills.mjs), [server instructions](https://github.com/zombico/mojulo/blob/v3.3.0/control/lib/mcp/server.js), routing cards, maker and runner, main Claude skill, CLI generator and ChatGPT skill with 1231 through [21](../21/README.md). The bundled book was unchanged. Its 59 cards include 24 recipes, 22 garments, 8 outfits, 3 parts and 2 builders. The first 54 expose JSON data. The other five remain descriptive references on the study path. This audit covers the public creative entry points. Internal development prompts and every specialized catalyst were outside its scope.

The first prompt organized the studio by what people wanted to do. Play, print, read, hear and observe were the outcomes. Workflows chained operations. Five offers became six skills because making a building and furnishing one room have different starting information. The skills held several decisions the tool schemas alone cannot express.

* Make a simple, well-specified request directly. For a personal commission use what the person brought, ask only for missing choices and respect confirmation where the workflow calls for it.
* Preserve the creator’s reference. Distinguish editing their work from consulting someone else's example. Record what was used or set aside.
* Show the consequence in the medium that matters. A game needs a playing test, an object needs dimensions, an exhibit needs defensible claims. The person owns creative approval.

The released game start began with intake. By 21 a matching quick game could skip intake. Keep that exception conditional on action, target and victory. The machine's routing suggestion remains optional. Phase 21 showed a cost to making it mandatory.

## What 4.0 can carry forward

[One table](../../../control/lib/mcp/creative-starts.js) supplies the six generated starting skills for both transports and the corresponding explicit paths on forward_context. Each entry is checked against its leading routing card. The start can go directly to the studio. The local world route is conditional on the installed operations. Read-only requests stop before any mutation.

| Start | What must stay true | 4.0 execution and its boundary |
| --- | --- | --- |
| make-character | Respect the supplied likeness, purpose and existing identity | Revise the stored body. The resident hero link currently brings over the name. Inspect a performance separately for motion and appearance. |
| design-game | Preserve the action, target, victory condition and earned progress | Inspect the save. A new collection projection can inherit distinct pickups. Check supported changes before refresh. Let the player test the level. |
| design-object | Retain units, functional fit and unchanged dimensions | Measure the original solid. A mounted object can be revised with object and world revisions. Check its anchor separately. |
| make-exhibit | The creator supplies the claims, audience and sources | Use the exhibit workflow. A pendulum can supply a timed crossing. Compare period and turn rounding. This tests one relation in the exhibit. |
| design-building | Preserve the plan and distinguish a personal commission from a direct request | A floorplan can project shared walls into traversable connections. Check the route. Keep original drawings for exact doors and construction. |
| design-interior | Preserve the specific room, openings, piece IDs and reasons for rejected placements | Keep the measured room in the studio. A stage or greybox interpretation can test what the resident sees. Verify fit in the original design. |

The main session holds the creative decision. The maker reports the change, sources and remaining visual check. The runner executes decided calls and stops on conflicts. The main Claude and ChatGPT prompts keep their existing access and handoff conventions. The CLI generator shares the same starts. The legacy release pin stays on mojulo 3.3.0. This is branch code and an installed 4.0 test overlay. No package was published.

## Contract for studying a recipe

For example, a person wants an open passage between a tower and a lamp. A night market may be worth studying even when they want a completely different place. Its lit boulevard can inform the composition without requiring its city, seed or buildings. If instead they ask to preserve that exact design, an interpretation alone cannot satisfy the request.

1. Use the existing design or world when continuing it. Use `forward_context({"path":"study"})` for help only when useful. Local `prime_world` operation `study` lists the bundled book, personal cookbook and up to 40 recent sketches. Page with `frame` or pass an exact `id`. The two books retain separate identities even when both have the same card. Builder cards are references. Reading a card never executes its builder.
2. For an existing region submit `previewStudy` with `ref`, `region` and `change`. Keep the intended concept and observable check in separate text fields. The field called `proof` records what to verify. It cannot certify a result.
3. Choose the relation to the example. No source is needed for original authorship.

| Mode | Inputs besides concept, proof and mode | Meaning |
| --- | --- | --- |
| direct | One source | Keep its supported manifest intact on a detached copy |
| revise | One source and edits with path and value | Replace existing fields on a copy |
| select | Sources, a draft and transfers in take with index, from and to | Copy selected values to distinct existing fields. Check units and meaning. |
| interpret | Sources and an authored draft | Credit references without copying their structure |
| independent | A draft alone | Author freely |

4. Check the resolved design, destination and any replacement. Adopt only an authorized proposal with `adoptStudy`, identical inputs and the returned top-level digest, tick and revision. Changed inputs or a changed save require a fresh preview. A snapshot replaces the region's recipe. Keep using `previewRefresh` and `refresh` for linked projections whose progress or dependencies must survive.
5. Reopen. Compare what changed and what should have remained. The save holds the resolved manifest, brief, requested check, mode, source IDs, digests and transfer paths. It stores no live reference to a source database. Treat those IDs and brief as part of a shared save. A digest checks consistency and does not establish authorship.

Adoption currently accepts resident-compatible stages and greyboxes. Up to four sources, 24 operations, 31,000 bytes for the proposal and the existing 32 KiB total recipe budget apply. Cards for other domains can inform a design or go through their own studio tool. No general translator or automatic aesthetic judgment is implied.

## Evidence

* [Prompt and save checks](check.mjs) verified generated CLI and MCP skills, source preservation, a learned skill retained across an author edit, changed raster bytes, matching old and new views after independent imports, rejection of an altered brief and removal of obsolete study metadata on ordinary replacement.
* [Installed checks](installed.mjs) verified 14 manual paths against actual tool schemas and packs. Both book layers, a stored stage and greybox, all five modes, preview without mutation, restricted access, malformed selections, stale source and clock conflicts were exercised.
* [Two scripted visits](visit-study.py) used the same 4.0.0-rc.4.1231.9 installation as 21 with the changed sources overlaid. Each used six calls after orientation. Create harbour, study the tram night market, preview an interpretation, adopt, learn signals from Ren, reopen. [Recorded results](proof.json) agree on design, source, study and game state. In both runs gas went from 24 to 24 after adoption and 23 after the lesson. This measures simulated turns and calls. CPU time, image quality and voluntary agent choice were not benchmarked.
* After the visits the catalogue was changed to defer reading recipe bodies until selection and the shared continuation text gained an explicit read-only stop. The installed checks and prompt checks were repeated. All 59 cards were then checked, including the added wardrobe data. The same visit proposal still resolved to the recorded study digest. A separate installed preview borrowed only the shift dress cloth colour for a workshop light. The room geometry and saved stage were unchanged. This verifies a transfer of data. It makes no claim about the colour of the rendered flame. The visit logs were replayed for the gas figures.

To reproduce on Node 24, run `node research/1231/22/check.mjs` and `node control/scripts/plugin-agents.mjs --check` from the repository. For the installed tests run `python research/1231/22/stage-kit.py <21-focus-directory> <new-run-directory>` using the [21](../21/setup.py) kit on the same filesystem, then `node research/1231/22/installed.mjs <new-run-directory>`. From that new directory run Python on this directory's `visit-study.py`. Use `--replay` only with the two existing logs.

## Regression coverage

The recipe, light, shrine and object runtime tests passed, including the isolated player. All 18 plugin generator tests passed. The manual test exceeded its 60-second setup limit and the worker exited during a longer retry. The installed checks independently loaded the tool registry and exercised each route. The broader changed and critical Vitest runs ended with exit 137 after worker shutdown timeouts. Full regression coverage is outstanding.

## Next question

Give fresh visitors the same subject with different instructions. One must preserve a provided design, another may borrow only its lighting and a third must create independently. Compare against the previous entry points at the same call budget. Check the requested consequence, source survival, continuity and creator assessment separately. The phase 21 orange flame remains a useful negative control.
