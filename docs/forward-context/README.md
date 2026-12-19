# forward_context 4 · Study 01

Can a new caller find a possible cause, distinguish a previous finding from a current measurement and inspect a change without owning the simulation?

From this directory, run with Node 22 or newer. No install or studio required.

```sh
node cli.mjs
node cli.mjs locate "Why are there wet footprints under the roof?"
node cli.mjs inspect surface.marks
node cli.mjs trace rupa.water surface.marks
node cli.mjs recall life.contact
node cli.mjs resolve form.roof
node --test forward.test.mjs
```

The first call returns six addresses and the available operations in 497 UTF-8 bytes of compact JSON. The default response budget is 1,600 bytes. Pass a budget of at least 128 bytes to the JS function. A response that exceeds a valid budget reports the size needed. Locate matches explicit English words. Inspect shows incoming and outgoing relationships. Trace follows a shortest directed path through the documented relationships. A roof masks direct rain, yet water can arrive from elsewhere. A path alone cannot establish which cause produced a particular mark.

## Observe an existing world

The CLI is portable and disconnected. To observe, import forwardContext and compare from forward.mjs in a host with the [tidal mill](https://github.com/zombico/mojulo/tree/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala) public interface. Pause the simulation before taking precise samples.

```js
const here = () => forwardContext({op:'observe', x:5, z:3}, world);
const before = here();
// The host can now issue a transaction through world.apply.
const delta = compare(before, here());
```

Coordinates and depth are metres. Each tick is 0.05 seconds. Compare only samples from the same point in the same study. Unchanged means equal at the two observations for the returned fields only. The sole and mark counts refer to the player and whole world respectively. Resolve checks interface presence only. The reader never calls apply. Sampling copies the study state once per observation, so keep this off the frame loop.

## Reproduce the simulation check

Save the exact [Mandala.html](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html) bytes and run `node probe.mjs /path/to/Mandala.html`. The probe verifies the archived file digest and runs its simulation section in Node with UI updates stubbed. Only the test host issues edits. WebGPU rendering is outside this check.

At (5, 3), moving the roof in dry weather changed cover without changing direct rain. Moving it during coastal rain immediately exposed the cell. Wetness stayed at zero until time advanced. After 40 ticks wetness was 0.95 and depth was 6 mm. A protected-route conflict left the serialized state intact and undo restored the initial state in the dry trial.

## Boundary and next experiment

This branch leaves the installed MCP and CLI untouched. Six hand-authored addresses cover one experiment. The brief, source and saved state can remain independent of this reader. To test transfer, give a fresh caller a second study and ask which observed changes persist after the cause is removed. Track wrong turns, bytes retrieved, unsupported claims and successful edits against the existing orientation tool. Keep expected results outside the starting context.
