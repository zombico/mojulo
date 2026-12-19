# Mandala · field notes

Open Mandala.html offline in a WebGPU desktop browser. Wait for window.ready, then use window.world. Pause with pause(true) before precise work. state() returns an independent JSON object. load(object) resumes that save. apply(array) accepts one atomic transaction, returns {ok:true} or {ok:false,reason}. undo() restores the snapshot before the last successful transaction. The import button accepts the same array in a JSON file. Operations run in order with no implicit time.

```json
[
 {"op":"rain","region":"coast","on":true},
 {"op":"soft","region":"inland","value":0.45},
 {"op":"wait","ticks":16},
 {"op":"boot","x":5,"z":0},
 {"op":"pour","x":-5,"z":0,"volume":0.25},
 {"op":"move","id":"pavilion","x":6,"z":-12},
 {"op":"walk","key":"KeyW","ticks":20}
]
```

Use either region for rain or soft (sand only, 0–1). Boot is a single surveyed contact at the exact point, sharing the player's sole. Pour adds m³ to one cell (0 < volume ≤ 10). Walk holds KeyW/A/S/D relative to the current heading. Blocked motion stops or slides. Time is integer ticks of .05 s (1–12000 per operation). advance(ticks, optionalKey) steps directly while paused. view(name) selects approach, overhead, tracks or shelter. sample(x,z) returns index, height, cover, collision, rain, wetness, depth, material, region, softness and clay.

Metres, +Y up, east +X, north −Z. Grid spans [−24,24) in X,Z. Cell index i = floor((z+24)*2)*96 + floor((x+24)*2), centre half a cell from each edge. Inland z<0, coast z≥0. Pavilion anchor is the centre of its 6×5 m cover. Use integer anchors on clear dry terrain. Keep clear of the protected north-south path and the player. Try (6,−12) or (6,11), conflict (0,0). Original shelter (5,3), tidal pool (−5,1), stone crossing near z=−8, runoff head near (−5,−20). Survey the path at (0,±5) for stone and (1.5,±5) for sand.

Save keys
- version, seed, tick, player {x,z,yaw,pitch,T,stride,foot}. Angles in radians, yaw zero north and positive east, pitch positive up. T is sole moisture, stride is metres since last step, foot ±1.
- pavilion {x,z}, route, regions {coast,inland} each {rain,soft}, marks [{x,z,yaw,foot,strength,transfer,life,left}]. Life in seconds, left is a fraction.
- grid {n,l,h,material,clay,blocked,W,d,q}. n=96, l=.5 m. Arrays indexed by i. Ground elevation h and water depth d in m. W is exposure memory. q in m³/s at 4*i+[0,1,2,3] for east, west, south, north.
- metadata lists anchor examples. Use operations for edits and preserve all fields when passing saves back.

Use ?paused in the file URL to start at tick zero on a fresh copy. Field notes → Save HTML embeds the current JSON and opens paused. P toggles time and H toggles the interface. Presets relocate the player except overhead, a temporary survey camera. Mill, channel and sunset are also available as lowercase names. Approach starts (1.5,15). Tracks starts (1.5,6) facing north, with (1.5,4.7) in the near foreground and (1.3,4.1) beyond it. Try a boot in the pool then one on the path for a sole transfer. The post centres are offsets (±2.5,±2) from the anchor. A move must keep the entire roof footprint on unobstructed sand within .09 m of .04 m elevation and clear of route and player. Standing water is preserved. Movement speed is 2.8 m/s. Use only the operation fields shown. Numeric inputs are numbers, rain is Boolean. Undo retains up to 16 transactions, cleared on load. Import one array at a time.
