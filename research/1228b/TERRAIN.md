# 1228b · Virtual GPU and terrain

A player crossing a ridge needs the same ground under the mech when they switch cameras or lower the detail budget. In The Survey the one-metre height field supplies the ground. The [surface planner](../../world/render/surface-budget.mjs) decides where extra triangles and shading will be most useful. WebGPU and WebGL 2 draw the result. A change in the view can move those resources. It cannot move the ridge.

## What to inherit

| Question | Implementation | Boundary |
| --- | --- | --- |
| Where should the renderer spend work? | [Earth 05](../virtual-gpu-1228/earth-05) compares three levels of detail on the early terrain studies. [Earth 06](../virtual-gpu-1228/earth-06) prices another inspection. | The game uses the planner. The pricing study replays its own trace. |
| What might be left out? | [World Tree](../virtual-gpu-1228/dormancy) compares selective traversal with a full reference across 100,000 lots. [Atlas](../virtual-gpu-1228/atlas) follows one branch of a tree from a valley to a leaf. | A reflected house can affect a picture even when the camera faces away from it. |
| How does a surface change? | [Digital Sand](../virtual-gpu-1228/sand) and [contact](../virtual-gpu-1228/contact) track transfers. [Earth 07](earth-07) measures a footfall. [Earth 08](earth-08) runs six histories from matching initial conditions. | The contact experiments supply reference cases. The asteroid has its own landing and material rules. |
| Is this still the same bank? | [Earth 09](earth-09) starts with a watershed, saves a river, bank and sediment key to SQLite, then checks the same point at 26 scales. | The local adapter uses the original uncoloured atlas and fails if a Studio palette is requested. |
| Can the river follow the land? | [Earth 10](earth-10) proposes a channel on the same 769 × 769 survey. A strictly descending path through wet cells reaches 769 rows, compared with 188 originally. | The local outlet misses the surrounding atlas in position and height. Keep this patch local until adjoining terrain agrees. The test establishes connectivity only. |
| Can another renderer inherit the terrain? | [Inheritance 01](inherit-01) reads a fixed bed and a second bed from the same survey. It keeps the camera poses and compares eight cumulative passes. | This is an offline CPU comparison. It establishes neither GPU frame rate nor transfer to unrelated biomes. |

## Repeat the checks

Run from the source root. Node 24 runs the focused 1228b suite. The second command adds a native reference replay on Linux. It uses Bash, GCC with C++17 and OpenMP, ImageMagick with `convert`, gzip, Python 3 with NumPy and SciPy, and standard GNU utilities.

```sh
node docs/4.0/check.mjs --1228b
bash research/1228b/check-terrain.sh
```

The native command uses a temporary directory. It reruns the Earth 05 planner, checks recorded Earth 06 choices and prices, recomputes the Earth 07 and 08 measurements, and rebuilds both riverbeds from the atlas. It checks the survey against the original fingerprint and the two new terrain files against the saved Inheritance 01 fingerprints. It renders the middle pose of each of four shots at all eight stages, plus four views of the second terrain. The comparison checks the control pixels and requires each added pass to make a difference in at least one view. It skips the long films.

These comparisons are strict. A compiler, machine or numerical library change can affect the last digits. Inspect any differences before accepting new references. To make the full films use the individual build instructions in a scratch copy. The original jobs can overwrite generated data in their own folders.

## Provenance

The GitHub comparison of [1228-virtual-gpu](https://github.com/zombico/mojulo/commit/cc0b302572b04158d29d31e590b5715744b8be27) with [1228b-consolidated](https://github.com/zombico/mojulo/commit/95ffb6f181ea65cb13f157b46cf8526c76f55cfa) found 180 later commits on 1228b and zero on the other side. The 1228b baseline already contains the Virtual GPU directory, the watershed and survey calculations and Inheritance 01.

This supplement restores the Earth 07 and 08 sources, the Earth 09 and 10 presentation code and the reference measurements from the original study archives. The 07 and 08 checks retain only the parts of the initial grid they compare. The 09 loader isolates the optional colour imports for its own atlas instance. Media scripts for 09, 10 and Inheritance 01 write locally. The game rules, player pages and terrain kernel are unchanged.
