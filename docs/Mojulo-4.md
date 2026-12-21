# Mojulo 4.0

See the [4.0 Alpha baseline](4.0/MOJULO-4.md) for design commitments and conformance checks.

## The creator chooses what the work depends on

Mojulo has two things worth giving people. One is a way of thinking about a world. The other is an engine that can keep that world coherent as people change it.

Either can be enough.

A person should be able to borrow a few Mojulo ideas, make a complete work with an agent and leave with it. Another person should be able to entrust a world to Mojulo for years of revision. Both have finished something when they get what they came for.

### Two ways to work

**Freestyle and Engine are the two choices.** Light describes how Freestyle runs. Giving Light its own button, dispatcher or intermediate project format would recreate the split we set out to remove. An agent can work autonomously on either path. A quick game is a size of request.

Freestyle carries forward the [Cosmos composition studies](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/docs/cosmos-composition.md) and [Mandala](https://github.com/zombico/mojulo/commit/fc991e028cd77e44eb8d228dbf2994006895d4b4). One earlier assumption changes. We no longer require both paths to edit the same studio project. **One shared world means one consistent place inside a work.** It does not require two independent ways of making a work to share a database.

| Decision | Freestyle · walk | Engine · take the car |
| --- | --- | --- |
| What the creator asks for | Make the thing with me | Keep this work together as I change it |
| What the agent receives | The brief, supplied materials and a few useful ideas | The brief, project state and relevant Mojulo tools |
| Where decisions live | The artifact and its source | The saved composition and its relationships |
| Who implements behaviour | The agent writes what this work needs | The agent composes the engine's existing systems and extends them where needed |
| How the next edit happens | Open the source and change it directly | Revise the project and regenerate affected outputs |
| What counts as success | The work stands on its own and the requested change is easy | The work preserves the intended consequences of edits across systems |

Freestyle can produce an ambitious game. Engine can produce a single object. Both can ship a standalone WebGPU page. The difference becomes clearest when someone asks for the next change.

### The paths are independent

A Freestyle artifact may contain a substantial simulation or its own small game runtime. Its author takes responsibility for that source. There is no required Mojulo installation, service, project database or version to keep running. Astra is the first author we have in mind. Another capable coding agent can use the same plain-language handoff.

Engine retains the accumulated work in Rupa, geometry, materials, cameras, animation, Mana UI, studio workflows and export. It can evolve on its own terms. It has no obligation to reduce every capability to a paragraph an agent can reconstruct.

Neither path is a stage of the other. No mandatory promotion, reverse engineering, common intermediate format or automatic feedback loop. If a creator later requests a transfer, identify what can be carried across and what must be rebuilt. Leave the original intact.

### Choose before starting the studio

For new work, Freestyle takes over the invitation previously served by Autonomous and Quick Game. A request to "make a game and surprise me" can start directly. An explicit mode choice wins. When the user refers to an existing artifact, continue in its source unless asked to change paths. Ask one question only when the choice changes what the creator expects to keep.

| Same subject, different promise | Path |
| --- | --- |
| Make a little harbour game I can send tonight | Freestyle |
| Make the harbour game more difficult using the HTML I just shared | Freestyle |
| Add a harbour to my saved Mojulo campaign and preserve the crew, inventory and tide history | Engine |
| Make one gate whose damage, collision and downstream flow stay linked through the existing Rupa tools | Engine |

Autonomy remains a choice about who makes decisions. Scope remains a choice about the size of the work. Neither determines which execution path to take.

**Current code.** In control/lib/graph/gameworld/compose.js the composer creates an autonomous world. In control/lib/graph/gameworld/quick.js a short brief becomes a game world. Both feed control/lib/mcp/tools/design-game.js. Changing those branches alone would already be too late for Freestyle. Start with a choice in the host's authoring instructions, before tool discovery or runtime provisioning. Preserve explicit legacy calls and saved projects. This document changes no live routing.

### What Freestyle keeps

The agent gets an outcome in the creator’s vocabulary, a few relevant ideas and freedom to choose the order of work. A Markdown catalyst teaches judgment. The agent writes ordinary code for anything that must hold every time. The useful representation is the smallest one that lets another author see what matters and change it safely.

In Mandala the interesting part was what happened after an edit. A roof moves. Rain now reaches the old patch of ground. The new shelter stops direct rain while the ground beneath it takes time to dry. A footprint made earlier belongs to the ground. It stays where it was. A project can express that relationship with a handful of values and functions. It need not import a complete simulation to earn the name Freestyle.

Keep the image ladder as a way to inspect and revise the work. Let the agent look at the actual outcome, identify a cause and correct it. The dependency map, original compiler and earlier studies are research materials. Loading them is no part of starting a Freestyle session.

### What stays shared

The smallest useful common ground is a set of intelligible creative questions. What does the player notice first? Which fact about the world makes two things happen together? How will the creator change it later? A catalyst can offer a way to answer one of those questions. It need not become an API.

Freestyle and Engine may give completely different answers. There is no requirement to reproduce each other's pictures, code or internals.

### Optional comparison · Freestyle 00

Give a fresh author only the separate [Mojulo-Freestyle.md](Mojulo-Freestyle.md) handoff and this brief. Keep the test questions below out of its initial context.

> Make a small WebGPU game about delivering the last letter before a harbour floods. I want to understand the danger without reading a tutorial. Give me something I can keep.

After playing, ask for one change.

> Give me twice as long to cross the harbour. Keep the boat handling, route and mood.

Give the revision to a different author with only the delivered files. If the game supports resuming a crossing, take the saved boat position, elapsed time and delivered letters into the revision. Check that the extra time changes the hazard and its warning together. If the project has no resume feature, test a new run and record that limitation. Do not silently give the second author the first conversation.

Review the first playable version, then inspect what actually changed. Did the author choose a useful relationship? Could the player perceive it? Did the revision preserve unrelated choices? Record elapsed time to first play, the files and services used, and the number of edits. A complete Freestyle run starts without the studio and runs without Mojulo or the authoring model.

To learn whether the Mojulo ideas helped, give another fresh author the same brief and revision without the handoff, under the same tools and time allowance. Compare the work and the cost of changing it. If the handoff adds ceremony without observable value, shorten it. Engine has no role in this comparison.

### Engine · how to draw things

The [Engine plan](Engine-4.md) and [World Study 00](World-Study-00.md) now lead this track. The figure participates in the first world test. Freestyle remains independent.

Keep the Challenger audit as evidence. Study how different drawing methods can contribute to the same picture. Study the image as stacked values, with these separate controls.

- **Form detail** determines which physical structures are represented at a given scale.
- **Light capture** determines how much of the way light interacts with matter is resolved.
- **Art direction** chooses which values, colours and light relationships the picture emphasizes.

The proposed consistency rule is that the representation may simplify while consequential physical relationships stay true. A simplified gate can lose its rivets. If the gate is closed, collision, water and visible contact must still agree wherever those systems are represented. The Engine track investigates how Rupa can enforce that. This is a research hypothesis, independent of the Freestyle launch.
