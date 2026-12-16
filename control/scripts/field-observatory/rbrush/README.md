# RBrush forms

An opt-in experiment for 1215-taiji-field at 957aeb0. The modifier imports the existing Taiji rotation. The original rBrush ink and fire expansion stays untouched. The Workbench interface accepts an optional brush on individual lathes and sweeps. It reuses mint_solid, update_sketch and export_model. Read get_solid_vocab with id workbench and section brush for the recipe controls. The underlying field wrapper below is a separate experiment with absolute pressure.

## Workbench comparison

Run from control with Node 24.

```sh
node scripts/field-observatory/rbrush/assets.mjs /tmp/RBrush-Workbench.html
```

This produces a self-contained rotating inspection view. It prints faces and one-shot build times to the console. Compare geometry counts, as timings vary with the machine. Three treated parts in the twelve-object colonnade cost 1,004 extra faces. Treating all twelve costs 5,160. The five lock-spine sweeps alone rose from 1,760 to 20,160 faces. This is intended for selective authored detail.

Only sweeps and lathes are supported in the Workbench recipe. The lamp is an existing room item. The Tuscan order shaft is adapted to a lathe. The hair samples use an existing solver with circular proxy strands. Skirt and tree examples operate on existing rings for inspection only. None of these changes an existing character or tree by default. No animated garment clearance test or real-time GPU benchmark has been run.

The patch includes the form study files from the previous experiment and applies to the branch head without applying an earlier patch first.

## Use in the engine

From control, in an ES module, wrap a composed local field before sampling it.

```js
import { brushSolid } from './lib/graph/effects/rbrush-form.js';
import { latheField } from './lib/graph/polygonizer/field-terms.js';

const column = latheField({
  axisFrom: [0,0,0], axisTo: [0,0,2],
  profile: [{t:0,radius:1},{t:1,radius:1}]
});
const relief = brushSolid(column, {
  load:'flute', seed:27, hand:1, turns:.42,
  pressure:.09, variation:.6, alignment:1
});
console.log(relief.d({x:1,y:0,z:1}), relief.bounds);
```

Use local Z as the brush axis. Positive turns follow the right hand rule for hand 1. Hand −1 reflects local Y before sampling. To mirror an asymmetric host, also reflect its underlying geometry. The viewer rotates the reflected pair member half a turn around Z so its reflection is visible across the screen. A different seed changes the pattern. Seeds use their low 32 bits. Alignment blends transverse rings with longitudinal grooves. Variation scales the irregularities. Pressure is an absolute distance in brushSolid. Use small values relative to the narrowest radius. The cap fade protects both ends. This is a sign field for polygonization, unsuitable for direct sphere tracing. Extreme relief can fold or intersect.

The first three studies use formBrush on parametric surfaces. Here pressure is a fraction of each local radius. Samples are printed as shaded points. The shell is an open spiral tube. Material names describe procedural motifs, without physical simulation. The exported JSON records the study controls and brush parameters. It requires the matching host profile and is not a standalone model.

## Reproduce

Run in this folder with Node 22+, Python 3.10+, NumPy, Pillow and SciPy. Extract the earlier Reference-Research.zip into a folder containing source and fixtures. Substitute its path for /path/to/reference. The result directory is created by bake.py.

```sh
node check.mjs
python -B bake.py /path/to/reference /tmp/brush-output
python build.py /tmp/brush-output
```

The archived masks.json also lets build.py run without Python packages or the fixtures. Put it in the output directory first. The viewer runs offline in browsers with DecompressionStream support.

## Evaluation

The fourth study starts from the 96³ hull built from 18 calibrated silhouettes. The same seeded wood load proposes shallow cuts in the exposed layer. The protected pass reserves a witness cell for every input foreground pixel and allows removal only if adjacent material remains locally connected. Both comparisons remove the same number of cells per subject, capped at 4%. The unrestricted control samples candidates randomly with a fixed seed. This tests the combined protection rules. It does not isolate each rule's individual effect.

RBrush-results.json lists baseline, unrestricted and protected in that order. Train and test are mean silhouette intersection over union in percent on 18 input and six withheld views, respectively. Volume is occupied-cell intersection over union with the original synthetic object. Components use six-neighbour connectivity. The protected pass retains the initial component count, including any pre-existing fragments. This does not guarantee a watertight result or unchanged holes. The original volume is used only in scoring.

| Five-object mean | Input outlines | Unseen outlines | Volume |
|---|---:|---:|---:|
| Starting hull | 100.00 | 98.46 | 84.66 |
| Free cut | 99.55 | 98.15 | 81.85 |
| Protected cut | 100.00 | 98.44 | 81.85 |

These cuts add authored texture to a synthetic reconstruction. They reduce volume accuracy on average. Keep the base and the brush separately so the artist can remove or revise the treatment.
