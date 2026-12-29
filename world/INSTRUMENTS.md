# One Instrument, Many Observations

The World Runtime can carry a scientific or engineering comparison from a checkout to a clean Node 24 installation. It keeps the reference, the trial, what changed, the unit system, the coordinate frame and the assumptions together. Each record contains the original `investigation/1` pair. The outer `mojulo.observation/1` record adds a source digest and, for Willowmere, the machine and its sensor history.

## Read a record

Run these commands with the installed binary. In a checkout, substitute `node world/cli.mjs` for `mojulo-world`. The commands work outside a saved world and spend no world time. Outputs require fresh paths.

```sh
mojulo-world --instrument list
mojulo-world --instrument measure hydro water.json
mojulo-world --instrument replay water.json
mojulo-world --instrument notebook Notebook.html
mojulo-world --instrument notebook Water.html water.json
```

Open the notebook offline. Pick a record and use **Save record** to get its JSON. The diagrams read recorded values. The decision slider steps through a machine's inputs before each command. The final outcome remains visible. Grey Grove cells are unknown, green cells were seen clear and dark cells were seen blocked. A trace stops when that run ends. The CLI recomputes both sides when it replays a record or builds a notebook from files.

Applications can import `instrumentList`, `measure`, `replayObservation` and `compareObservations` from `@mojulo/world-runtime/instruments`. The library and CLI use the same catalogue and rejection checks.

## Make a comparison

Use the request shown by `list` as a starting point. The request can be a JSON file or standard input. A text `prediction` is optional. Store new observations alongside earlier ones.

```sh
echo '{"base":{"head":60,"inflow":100,"turbine":20,"spill":80},"change":{"turbine":40,"spill":60}}' |
  mojulo-world --instrument measure hydro - routed.json
mojulo-world --instrument compare water.json routed.json
```

The two trials produce the same modeled power. The first draws 1,200 m³ from storage over a minute. In the second, less water bypasses the turbine. Both trials start with the same reference. The comparison names the input that differs between the trials.

| Instrument | What may change | What the reading covers |
| --- | --- | --- |
| hydro | Head, inflow, turbine discharge or spill, including joint changes | One minute of storage balance and modeled electrical output |
| bridge | Lock to Shore at the same mass and X | Static game inspection and east support reserve. A missing contact gives a null reserve |
| light | Lamps with the same protection setting | Detail allocation from archived probes at a fixed camera and budget |
| step | Transfer with the same actor and time | Groundfall pelvis and foot coordinates in millimetres |
| lever | Effort arm at fixed load, travel, load arm and efficiency | Machina force, distance and work accounting |
| arm | Bin position at the same pickup | Planar sorting trajectory, endpoint residual and joint samples |
| laundry | Receiver availability | Five packet transfers and a stack-depth proxy |
| leaves | Rebinding on first release | Conservation of 60 model units on six strips |
| grove | Canopy over the upper route | A code reading from the available sight line on a 9 × 11 grid |

A replay refuses changed measurements, unsupported versions or changed model source. Comparison requires two replayable records for the same instrument and reference inputs. A simultaneous change is labelled joint. A single recorded pair can already compare Lock with Shore. Changing the mass in that pair would confound the comparison.

## Carry a controller

```sh
mojulo-world --instrument measure grove original.json
echo '{"body":"after/a","controller":"before/a"}' |
  mojulo-world --instrument measure grove - transferred.json
mojulo-world --instrument compare original.json transferred.json
mojulo-world --instrument notebook Grove.html original.json transferred.json
```

The job and intervention stay fixed. The same controller runs in both bodies from a fresh memory. Body and controller selectors refer to six reviewed Willowmere submissions, `before/a` through `before/c` and `after/a` through `after/c`. A submission supplies its build function or its policy. The recorded body includes the simulated kit. Its drawing has an arbitrary scale and contributes no collision evidence. A tick counts one decision with no conversion to seconds. Controller memory resets for each condition. Code from a record never runs. Changing both selectors is reported as a joint change.

## Older results and limits

Replay accepts supported legacy investigation pairs, including the archived Willowmere and Crossing pairs. A hydro widget with `version: "hydro-split/1"`, `base` and `trial` supplies inputs only. Pass an additional new JSON path to save the reconstructed record. Legacy data lacks the new source digest. Its readings are checked against the installed model wherever supplied. Preserve the original files. Matching digests identify source bytes and reproducible readings. They cannot authenticate an author, a prediction or its date.

These instruments run reduced simulations or use saved probes. They do not certify structural capacity, hardware performance or safety. Use the full design, exhibit or verification tools for their separate tasks.
