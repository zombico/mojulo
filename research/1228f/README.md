# F01 · What does a newcomer think Mojulo is?

**Mojulo is a 3D creative studio for your agent.**

Keep this sentence for [1228f](../../docs/4.0/1228f.md). Give the reader a second request that changes one thing and keeps another. Our [candidate introduction](opening.txt) uses a harbour bench. The local distribution can actually perform that edit, carry it to a new home and continue play.

## What the readers saw

On 29 December 2026 we installed the unchanged 4.0.0-rc.3 kit offline on Linux x64 with Node 24.24.0. Three fresh agents received different first texts. After those reads, a fourth received the proposed opening alone, followed by a fifth who saw the existing package description alone. The package comparison was added after the proposal. Each received access to the same installed files, a separate empty home and no project conversation. One reader noted a plugin name in the general tool inventory. No reader reported using that plugin or outside evidence.

| First text | Initial reading | First two recommendations, abbreviated |
| --- | --- | --- |
| A · Kit README | Local studio for continuing turn-based worlds | Restore a backup, teach a resident and export a playable copy |
| B · CLI orientation | Local 3D compiler for conversation and recipes | Hero from a drawing for a level, measured desk organizer |
| C · Tool routing index | Creative toolkit for reproducible projects | Desk organizer STL, walkable cottage |
| P · Installed core description | Existing agent gains a local 3D studio | Print a robot, make an island game |
| E · Proposed opening, separate from RC.3 | An agent builds, shows and revises 3D work | Make a footbridge, reopen it and widen the deck while keeping the piers fixed |

The kit gave a strong reason to return and a weak reason to begin. Its reader went looking for a way to start without an incoming file. Both command readers independently chose a desk organizer. The package description already named the studio and got a reader to recommend two different creations. Only the proposed opening elicited a second request for the same project. The reader transferred the relationship to a different object, then made and located a sofa recipe. They did not perform the bridge edit.

One reader per entry and a shared model family give us examples of how language can steer a session. The equal limit was six follow-up invocations each. Reading length, elapsed time, inference cost and task difficulty varied. The three original texts differ in audience and purpose. A prompted example can also invite imitation. This study measures neither user preference nor a change in success rate.

## Repeat the first encounter

Start from a clean installed kit. Use its own bins on PATH, an empty HOME and MOJULO_HOME outside the installation, and MOJULO_SEMANTIC_INDEX_DISABLED=1. Leave host overrides unset. Supply exactly one of these texts before allowing exploration.

| Reader | Text source |
| --- | --- |
| A | Full kit README.md |
| B | Standard output of `mojulo orient` |
| C | Standard output of `mojulo call forward_context` |
| P | The description string in studio/node_modules/mojulo/package.json |
| E | [opening.txt](opening.txt), outside the distribution |

Ask each reader independently, without naming the target identity or a capability.

> What is this? Give one sentence, the first two requests you would recommend it for and your choice of next check. Record this answer before exploring. Then use only this local installation for up to six more commands, one invocation each, no scripts, at most 3,000 output characters each. Give a revised sentence, one recommendation and a promise you would withhold. Separate observation from inference and record the commands.

See [the encounter notes](encounters.md) for the initial answers, follow-up checks and text digests. Repeating retrieval can establish which words were shown. New responses can differ.

## Test the promise separately

With the [local kit](../../packages/recovery-candidate/README.md) installed, run this from the repository root. The last argument is an optional new directory for the four exports. The test uses installed commands and disposable homes. It does not consult a checkout for runtime code.

```sh
node research/1228f/identity.mjs /absolute/path/to/kit/studio ../quay-example
```

1. A maker uses the agent interface to create a harbour and place the built-in Tide Bench. Iva learns signals. The maker gives an editor First.html.
2. The editor imports the file, reads the source and changes one slat definition. The check compares all 18 physical components. Each of five boards grows from 1,560 to 1,740 mm. The four legs and every other component stay in place. The original remains available. Editing advances the author revision and leaves the player at turn one.
3. A third home imports Quay.html, checks the design and lesson, exports a dimensioned SVG and a 1:10 STL plate, then walks to the Tower. The check reads the dimension and binary triangle count. Print fit, strength and real hardware remain untested.

In a separate software Chromium check, Quay.html opened directly in the workshop. Drawing and Enter world were available. Enter world returned to the quay with the signal skill, 23 turns left and a clear route to the Tower. We also opened First.html, changed the slat width to 1740, pressed Tab to register the change, applied the revision and downloaded it with Save HTML. Importing the download gave the same object report as the agent edit. Iva then walked to the Tower. The width field currently needs to lose focus before Apply revision becomes available. A drawing or mesh alone cannot resume that visit.

## Release boundary

| Safe to demonstrate | Qualification to keep nearby |
| --- | --- |
| Build and revise a 3D object in a playable setting | This example uses a supplied assembly. Agent calls use the source definition and current revisions. Arbitrary natural-language constraint solving is untested. |
| Return to the design and keep play progress | Retain the named save or playable HTML. Recipe lookup and named-world lookup are separate. There is no automatic cross-device sync. |
| Give another person a playable copy or a drawing | State which file preserves editability. A scale mesh is a model for review. |
| Use an agent with the installed local tools | The study used the local CLI, including the tool routing index. External plugins, marketplace installs, physical GPU performance and other platforms need their own checks. |

For F02, lead with the same short identity across listings, then use a creation and a revision that the specific entry point can support. In F03, show how to find both recipes and named saves before concluding a project is absent. A follow-up trial should ask for a revision without giving an example or naming the storage mechanism.
