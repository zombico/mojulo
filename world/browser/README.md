# Prime World in the browser · Phase 06D

From the extracted folder containing index.html, run

    python3 -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000 in a current browser with JavaScript modules, JSON imports,
Web Locks, Web Storage and gzip DecompressionStream support. Any static HTTPS server
with JavaScript and JSON MIME types works too. Opening index.html via file URLs can
block module imports. The server only serves assets. All play, rendering and saves
run on the device. Keep this origin dedicated to trusted code.

Choose Harbour, create a save, learn signals from Ren and walk to Tower.
Learn dispatch from Bea before using the Desk. Expand Constitution to edit laws.
Open a saved world to resume or refresh after another tab changes it.
In Prime, review at B, walk to V and pilot one step at a time. Travel to R
from the slip or after winning. The resident has 24 turns.

## Moving a save

In the local studio choose Browser checkpoint, or use the alpha.3 CLI

    mojulo-world SAVE export --browser NEW.json

Choose a fresh name and Import JSON. A constitution starts a new world.
A checkpoint preserves identity, edits, skills, travel, review and desk state.
Download checkpoint before clearing browser data or changing origins.
Storage belongs to this browser profile and exact scheme, hostname and port.
Private windows can lose saves on close. A checkpoint is a separate continuation.
It contains public game progress and no SQLite files or host credentials.
It can be edited, carries no authority and can only be resumed by this browser runtime.
There is no live synchronization or write-back to the studio, CLI or MCP.

## Embedding from the built static directory

    import {createWorld, openWorld, restoreWorld, harbour} from './world/browser/runtime.mjs'
    const w = await createWorld('port', harbour)
    await w.act({op:'learn',from:'Ren',skill:'signals'})
    const {world,view,w:width,h,rgb} = await w.render({angle:32})
    const copy = await restoreWorld('copy', w.checkpoint())
    const resumed = await openWorld('port')

Use await for look(), act(), edit() and render(). Read current, constitution,
revision and propagation directly. RGB rows begin with a zero filter byte.
Each successful write replaces one localStorage value under a Web Lock.
Stale sessions must look again. The browser shares turn, law, INDRA, Bifrost,
RIVER, Earth, Sky and CPU raster code. Bellwater supports the installed private
review and pilot using generated seed inputs and geometry. It does not run
arbitrary Python programs or preserve private regional audit history.

## Rebuilding

With Node 24 from the repository root run
`node world/browser/build.mjs ./prime-browser` or use the installed
`mojulo-world-browser ./prime-browser`. Choose a new output directory.
Run `node world/browser/test.mjs` from source for Node/browser parity tests
with the native runtime prerequisites installed.
