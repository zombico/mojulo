# E01 · The Whole of Mojulo

**Start E02 with installed Prime World.** The same save should be recognizable by Studio, the agent and the world CLI. Every later handoff depends on knowing which runtime can read it, which revision is current and which operations that runtime supports.

This is the source census for [1228e](../../../docs/4.0/1228e.md). It leaves the runtime, saved projects, exports and published manifests unchanged. [The ownership map](areas.mjs) pairs each decision with source paths and related tools. The scanner verifies those references and derives the inventories from the committed tree.

## What E02 inherits

On the opening E tree `0e2af724`, the packed `mojulo` registry listed `prime_world`. In an isolated module path the [worker](../../../control/lib/prime-world/agent.mjs) returned an error on `list`. Adding the separately packed runtime made that same call return an empty list, as expected for an empty save root. The error named alpha.17, while the runtime template selected alpha.52. The catch also covers initialization failures, so the message alone cannot diagnose a missing dependency.

The stable manifests still describe 3.3. [Candidate staging](../../../packages/recovery-candidate/stage.mjs) already pairs core, UI and runtime and sets the Node floor in a disposable tree. Use it as the installation path for 4.0. Keep the published versioning process separate.

1. Report the resolved runtime and supported operations at the [Studio bridge](../../../control/lib/prime-world/bridge.mjs). Distinguish missing, incompatible and failed loads. Preserve the existing limits on requests, responses and save locations.
2. Follow a named Studio save through the [agent](../../../control/lib/mcp/tools/prime-world.js), [dashboard](../../../control/app/prime-world/route.js) and [CLI](../../../world/cli.mjs). Preserve the distinction between revision, tick, recipe pin and preview. Keep private file operations scoped to the operator.
3. Use the existing [installation checks](../../../packages/recovery-candidate/install.mjs), [Studio tests](../../../world/studio.test.mjs) and [recipe tests](../../../world/recipes.test.mjs) for acceptance. A stale edit must fail without changing a save. A supported action must survive reopening. The E01 listing check covers discovery only.

## Character intake for E03A

The following records the E01 intake. See [the E03A result](../../../world/CHARACTERS.md) for the later C handoff and native checkpoint support.

Compare source by path before merging. At `1228c-consolidated` commit `8ec1c5b3` and E commit `0e2af724`, `research/1228c` has the same Git tree, `6922af88911b1bc2816bee1e94dc11bba4039a67`. That directory already contains the early [Iris work](../../1228c/README.md). D1 also brought [Iris 18B](../../1228d1/iris/README.md) and [Groundfall](../../1228d1/groundfall/README.md). Recheck the two tips when C closes.

The Close 01 recovery materials remain outside Git. The package inventory resolves to the stored payloads and their SHA-256 digests match. The included patch matches the separate intake patch. The production merge remains open.

| Input | E03A decision |
| --- | --- |
| `1228c-Character-Inheritance.zip` | Begin with one inhabitant. Use the 05C editor and its prior conversions for wardrobe and art direction. Fit garments on the posed surface. Keep Xeno family choices and fauna inputs explicit. The original multi-character 05D viewer remains missing. |
| `1228c-to-1228e.patch` | Applies cleanly to the opening E tree. The isolated replay describes practice, item transfers and family fixtures. A sample assignment to Ren rides in the copied HTML. Plain checkpoint JSON omits it. Keep mutable history with the world, identify the wearer explicitly and preserve a separate appearance reference. Require a JSON round trip before adopting this behavior. |
| `Character-05D2-Source.zip` | Brann's shoulder and equipment adjustments are local to that body. Keep the head, foot paths and solved joints stable. Establish the supported reach range before reusing the correction for Iris or a creator default. |

Keep `create_character` and `update_character` responsible for editable identity. E03B consumes the character reference and clip timing. Stand and Humanji determine what that body can actually do in a world. E07 must say which of those relationships survive each export. Changing style should preserve identity, item serial, event order and foot targets through project JSON, playable HTML and desktop reopening.

## Consolidation order

| Stage | Existing work to carry forward | Decision to settle |
| --- | --- | --- |
| E03B | Actor tracks, film, 2D, audio and voice | Use [approved takes](../../../world/PERFORMANCES.md) with the installed `perform`, `order2d` and `screening` commands. The animation2d development script stays in the checkout. |
| E03C | Sets, solids, products, printing, drawing and publication | Use [the mounted parts graph](../../../world/OBJECTS.md) for box assemblies. Keep the world checkpoint with each SVG or scaled STL plate. |
| E03D | Stored games, Survey, Kurotani and Visit | Read the [game receipt](../../../world/GAMES.md) for level sources or a standalone release. Return a Visit through its own game. |
| E03E | Science, engineering and robotics | Use [paired observations](../../../world/INSTRUMENTS.md) to replay registered models and compare matched inputs. The record preserves units, assumptions and sensor readings. |
| E04 | Manifestation and Virtual GPU | [Save a resident view](../../../world/MANIFESTATIONS.md) and verify the same scene and player information across local detail budgets. |
| E05 | Stand, Star Platinum and MAHORAGA | [Preview a route](../../../world/GUIDANCE.md), check an earlier diagnosis and authorize one current step. Each turn or edit invalidates the previous execution request. |
| E06 | Package tests, world tests and Engineering 01–04 | [Route verification](../VERIFICATION.md) through existing runners. Separate saved readings from new checks. Verify the Survey input clock through a paused Visit. |
| E07 | Exports and recovery | [Check the next action](../../../world/EXPORTS.md) for definitions, public moments, Visits and private saves. Verify paired web and desktop targets before distribution. Engine assets carry no playable turn. |
| E08 | Preservation and removal | [Trace the shipped inputs](../PRESERVATION.md) to their readers. Keep the installed task guide separate from development history. Include the Studio renderer preload. |
| E09 | Installed candidate and adapters | [Check installed workflows](../INSTALLED.md) and distinguish local profiles from live client verification for the [1228f](../../../docs/4.0/1228f.md) handoff. |

## Rebuild the census

Use a trusted checkout, Node 24, npm, Git and tar. Install the locked dependencies once. Run from the root, choosing a fresh output directory outside the repository.

```sh
(cd control && npm ci --ignore-scripts)
node research/1228e/census/scan.mjs ../mojulo-e01
```

Open `Mojulo-E01.html` offline or query `Mojulo-E01.json`. In Files, search `research/ @runtime` to see the research inputs in the runtime package. Use `@browser` to inspect the player bundle and `@core` to inspect the main tarball. The source links open the scanned Git revision on GitHub.

- The scanner archives HEAD. Package hooks and builds run in a temporary directory with the checkout's locked Node dependencies. It uses an empty save root. The packed tool views select the server's standard and Claude plugin profiles locally. This does not test a live host, a registry installation or a full UI build.
- Package lists come from the archives and the browser module list comes from the no-bell player build. File targets use path matches, including the runtime manifest template. Generated or unmatched paths are listed separately. Package membership alone says nothing about whether a workflow is callable.
- Imports cover literal relative and `@/` ECMAScript imports in JS, MJS, CJS and JSX files. Group edges count occurrences between directories. Check labels use filenames. Computed loads, CommonJS require calls, data reads and other languages need separate review. Unresolved specifiers can include build outputs and optional modules.
- The Copies view groups identical Git blobs with a JS, Python or WGSL member. Cosmos status comes from its catalogue. Neither measure authorizes deletion or certifies behavior.
