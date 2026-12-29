# 1228c × CLOSE 03 · Character Identity

Candidate for E03A on zombico/mojulo 1228e-consolidated at 9be01384471969ccb0e8f73e28f62ce3b177f76d. This directory depends on CLOSE 01 and 02. All changes are additive research code. The CLI, installed creator, database, published game and production save schema remain unchanged.

## Contract

- A character has a stable ref. Its revision increments on edits, including practice and custody. The appearance has its own ref and revision. The name, anatomical base, costume, slot and role can coincide across people. Use the character ref for identity.
- The body stores the physical and performance inputs. Decoded heads and meshes stay in the trusted runtime. The current adapter uses the three recovered head bases and a shared rig. Use materializeCharacter to get the head slot, person, kit, authored art and replayed item. Bind a new body after an edit. The viewer's three finishes deliberately override the display material.
- Practice records actual observations. The slow and fast responses are rebuilt by the Character 03 functions. TP–07 is replayed from its Character 04 events with an observation and holder ref at each event. A legacy who value selects the old physical response. The holder field identifies the custodian. The example gives Iri the case by a zero-trip handoff from the last recorded courier. This additional event is a demonstration assignment.
- A project stores character definitions once, plus one binding per character and one checkpoint per world. A move rebinds to an empty local slot. Permissions, knowledge, position, inventory belonging to the world and the progress of its local roles stay there. The native game still operates its own resident. The roster in High Pass displays the binding. Assigning a courier does not replace the game's player controller, render a body there or award physical practice for a world action.
- The project revision protects local edits. Check the character revision as well for character edits and both character revisions on handoff. Single-character import requires a newer revision and compatible appearance and history for an existing ref. A full project open restores a snapshot, including older snapshots. Keep a saved copy before switching projects. This is a single-writer file workflow. Conflicting offline branches need a future merge policy.
- For portable play, attachProject omits the active checkpoint from the project inside the bundle. The regular game save supplies the authoritative copy. recoverProject puts that copy back. An ordinary checkpoint JSON by itself has no character sidecar. Use Save playable copy to carry the project. Runtime actions advance the native tick, independently of project revisions.
- The code checks the binding envelope. The native runtime validates the full checkpoint. Only use trusted builds and compatible saves. A 05C import takes an explicit wardrobe slot and art index. Viewer timing and camera settings stay local. A Xeno 08 founder can supply inherited traits through the lineage edit. This version supports one serial and at most 256 equipment events and 512 practice samples per person. No alternate species controller is included here.

## Running from the patched repository

Use Node 24. The optional heads and ready-made example are in the offline source kit. From the repository root run

```sh
node research/1228e/character/identity/check.mjs
node research/1228e/character/identity/check.mjs /path/to/heads.json /tmp/new-project.json
python3 research/1228e/character/identity/native.py /path/to/Westward-Harbour-1228e.html /tmp/new-project.json
```

The optional native test uses Python Playwright and Chromium. Set CHROMIUM to the executable when needed. The first world uses the original Harbour client and runtime. High Pass is a second constitution made with the same runtime. Its small client has no river desk dependency. The test takes one lesson in each, downloads playable copies and checks both in fresh browser contexts.

## Integration boundary

Preserve these replay checks during E03A. Map durable creator refs and revisions through the installed storage adapter before making this the default. The next motion review should compare Brann's reach and guard before reusing the shoulder adjustment for strikes. These tests establish file continuity and posed geometry, with no claim of live gameplay retargeting.

Modified Mojulo sources and fixtures, 29 December 2026. See the repository license and notices.
