# Character Creator

Open a named world and expand **Character Creator**. Choose Sola, Iri or Brann. The choice binds one person to the resident role for this save. To play a different person, start a separate save. Earlier worlds remain playable without a character.

**Rename** changes the person’s local name. **Wear preset** replaces the current tailoring and updates the colour swatches and the resident figure on overview maps. The figure is a map symbol. The detailed rig, wardrobe fitting and gesture controller are available under `research/1228e/character` in the source checkout. Changing appearance leaves the first-person view and the resident’s abilities unchanged.

## Continue a project

Use a new save name and the world reference recorded in your character project. This example selects Brann as Scout at Fort.

```sh
mojulo-world --studio fort import-project Brann-at-the-Fort.json pass
mojulo-world --studio fort inspect
mojulo-world --studio fort export --browser fort.json
mojulo-world --studio fort export fort.html
mojulo-world --studio back import fort.html
```

The import reads data-only project JSON. It copies the selected checkpoint and the person bound to that world’s resident slot. Keep the original project for its other worlds, cast and bindings. The new save advances independently. A project with a missing resident binding, duplicate holder, invalid body or inconsistent equipment history cannot initialize the save.

Use **Save playable HTML** after playing offline to carry the latest progress to another machine. A browser can keep later turns locally without rewriting the original file. A plain definition export starts a fresh world. Use `export --browser` for resumable JSON or `export --private` for a private native copy. Checkpoints and playable copies include practice and equipment history. Share them only with the intended recipients.

## Use the same save from an agent

Start with `prime_world` inspect. Send the current world tick and author revision on every write. The following example assumes a new harbour with Iva as resident.

```json
{"op":"character","ref":"harbour","tick":0,"revision":0,
 "change":{"op":"create","role":"Iva","base":"brann","ref":"actor-1"}}
```

The next change uses the current character revision from `state.character.record`. Both references matter. The outer reference selects the save and the inner reference selects its occupant.

```json
{"op":"character","ref":"harbour","tick":0,"revision":1,
 "change":{"op":"edit","ref":"actor-1","revision":0,"edit":{"op":"dress","fit":1}}}
```

The CLI accepts the same tick, revision and change in `mojulo-world --studio harbour character FILE.json`. Use `-` for standard input. A native session accepts `world.character(change)` and a browser session accepts `await world.character(change)`. Refresh the session after a stale write.

| Change | Effect |
| --- | --- |
| `create` with role, ref and base | Start from `sola`, `iri` or `brann` with their existing practice. |
| `bind` with role and record | Assign a validated `mojulo.character.1` record to a vacant resident role. |
| `edit` with ref, revision and edit | Use `rename` with name, `dress` with fit 0–2, `tailor` with kit, `atelier` with a converted 05C source, slot and style, or `lineage` with a Xeno founder source. |
| `hero` with ref, revision and recipeRef via Studio or MCP | Adopt or refresh the name from a named hero created by `create_character`. The source ref stays fixed. `update_character` continues to own the library recipe. The world stores a name snapshot and source ref. Geometry and animation remain in the library. |

## What changes with a turn

- Character edits advance the author revision and leave time and gas alone. Each record has a stable person reference and a separately versioned appearance. A wardrobe change preserves practice, equipment serial and custody order.
- A successful inter-region `walk` records one simulated crossing from the shared movement solver. The solver compares a performed pair of steps with rest. The record revision, practice and destination commit together. A blocked walk, forecast, inspection or camera move adds nothing.
- The runtime reserves enough history for the remaining turn budget when it accepts a character. Invalid imports and stale edits leave the previous save intact. The resident role continues to determine lessons, laws and abilities.
- Test with `node world/character.test.mjs`, `node world/studio.test.mjs`, `node world/agents.test.mjs` and `node packages/world-runtime/cli.test.mjs`. The first test runs a real exported module graph offline and compares the returned save with native play.

## A saved body in a stage

[1231 study 17](../research/1231/17/README.md) adds an experimental Node authoring path for one layered performer in one room. It requires a prepared actor and its motion. The existing Hero link carries a reference and name. Use the study compiler to carry geometry and acting data for the tested source.

Assign `performerPin(actor, skill)` to the stage recipe's `performer` before creating the world. The actor must occupy the resident role in that region. Choose a capability declared by the world. The preset character and the stage performer are mutually exclusive. Pass the same actor in `stageMotion` at export. The HTML includes the resources for offline play and saving. A native checkpoint stores references and requires the matching motion again to export.

Without the skill, the performer holds pose zero. With it, the world tick chooses the pose, including after travel and reopening. Learning later in the day joins the drill in progress. The actor appears in the bound room. This path has no combat simulation or portable wardrobe editor.
