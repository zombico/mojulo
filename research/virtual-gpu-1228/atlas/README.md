# Spatial Atlas 01 · The maple at the crossing

Open Atlas-Descent-01.html offline. Use the wheel, slider or seven stops. The first 23 seconds of the film descend continuously. The last nine replay three fixed viewpoints with M17 standing, felled and restored. The interactive viewer also has a separate fork-pruning control. The buttons simulate changes only in the current tab.

## Scope

A new illustrative Kurotani river valley demonstrates one spatial hierarchy. This is a standalone SQLite snapshot exported to an offline canvas renderer. There is no connection to a production World Tree or to the older software-component atlas. The scene uses metre-based authored coordinates, a tilted map projection and layered 2D artwork. The terrain is shaded relief, not simulated elevation or real geography. The grove sprites derive from Flora 01, the branch from Flora 03B's depth field under directional light and the leaf from Flora 03. The earlier fork is grafted onto the maple. The untracked twigs and decorative leaves within those images are not individually modeled.

## Connectivity

The path is A / V / G / M17 / F2 / L8. The viewer sums local offsets into world positions. Pruning F2 hides its descendant L8 but keeps the maple and its shadow. Felling M17 replaces its crown with a stump and hides the fork and leaf. Map labels report the resulting status. Terrain, bridge and other site records do not change. Reversing an edit needs no new imagery.

The camera uses a designed path. Widths are horizontal spans in the model. Background layers transition from overhead terrain to a side-view illustration. Distant views omit the branch drawing. Context controls what is drawn. The HTML preloads all image assets and scans site records, so this does not establish selective streaming, CPU speedup or GPU cost parity.

## Rebuild and test

Copy the atlas directory into scratch first. In that directory run the following commands on Linux with GCC, OpenMP and libwebp.so.7. The four overhead maps are generated from terrain.cpp. The SQLite source is a text dump, loaded in memory.

```sh
g++ -O3 -std=c++17 -fopenmp terrain.cpp -l:libwebp.so.7 -o bake
./bake
python3 rebuild.py
CHROMIUM=/usr/bin/chromium python3 audit.py
```

The last step uses Python Playwright. It tests parent visibility and camera controls in the standalone page one directory up. It writes evidence.json. Use bash movie.sh with CHROMIUM set to record the descent with FFmpeg.
