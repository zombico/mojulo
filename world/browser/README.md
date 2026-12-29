# Prime World in the browser · Phase 24B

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

## Route guide

Choose a destination and select Find route. Reserve sets the turns you want to keep after arrival. Take one step applies only the first action. Save note preserves the route for Check note. Save playable HTML separately to keep your progress.

## Resident views

Save view records the camera, tint and player information. Open view checks the current turn, author revision and scene before moving the camera. Save PNG captures the display. Save playable HTML separately to keep progress. Change the surface budget under the canvas without spending a turn.

## Moving a save

In the local studio choose Browser checkpoint, or use the alpha.3 CLI

    mojulo-world SAVE export --browser NEW.json

Choose a fresh name and Import JSON. A constitution starts a new world.
A checkpoint preserves identity, edits, skills, travel, review and desk state.
Download checkpoint before clearing browser data or changing origins.
Storage belongs to this browser profile and exact scheme, hostname and port.
Private windows can lose saves on close. A checkpoint is a separate continuation.
It contains public game progress and no SQLite files or host credentials.
It can be edited and carries no authority. Phase 06F can resume it as a new native save.
Copies evolve independently. There is no live synchronization or automatic merge.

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

## Standalone HTML · Phase 06E

The studio and the local browser player both offer **Save playable HTML**.
The CLI equivalent is `mojulo-world SAVE export World.html`. Apply any
constitution edits first. The studio and CLI export the committed save.
The local browser player exports the last turn in the open view.

Open the downloaded file directly in a current browser. No other files,
server or network connection are needed. The player includes the constitution,
resident progress, laws, regional services and renderer. Bellwater geometry
is included only when the constitution contains Bellwater. The file contains
public progress, so share it only with people who should see those details.
As with any executable file, only open HTML from a trusted source.

A file never silently rewrites itself. When local storage and Web Locks are
available the browser autosaves under an identifier unique to that export.
Open the same file in the same browser profile to resume. File storage policies
vary. Duplicate files can share a save if the browser gives them the same
storage area. Reload after a stale view warning. When storage is blocked or
Web Locks are absent the player displays a temporary-session warning.

Use **Save playable HTML** again to embed the current turn in a new independent
file before moving devices, clearing storage, closing a temporary session or
sharing new progress. Sending the original file sends its original snapshot.
The JSON checkpoint download remains available for import into the hosted player.

Run `node world/browser/standalone.test.mjs` from source to execute the HTML's
inline loader and blob modules under Node 24 with a DOM adapter and no network.

## Returning to the studio · Phase 06F

1. In standalone play, apply any draft edits. Choose **Save playable HTML**
   or **Download checkpoint**. The original HTML retains its original turn.
2. In Prime World enter a fresh lowercase save name such as harbour-return.
   Choose **Import world** and select the latest HTML or checkpoint JSON.
3. Check the displayed turn, revision and skills. Continue playing, edit the
   constitution or export another playable copy. Existing saves stay separate.

The studio picker reads files up to 16 MiB as text and sends only the extracted
checkpoint through the existing operator route (64 KiB request limit). It never
executes the imported scripts. For larger checkpoints use the library or CLI.
A standalone file from Phase 06E works too. Use a trusted player to open HTML.

An import creates a fresh native save with new host credentials. The public
snapshot must survive validation, regional reconstruction and read-back before
the new directory appears. It preserves the resident, turn, constitution,
author revision, learned skills, Bellwater review, Violet route and guided
step count, and the latest RIVER desk and reports. Installed rules govern the
next action. An import cannot authenticate past play. Private history, individual
guided-step labels, camera position and transient projection traces are absent
from the portable format. There is no automatic reconciliation with a source save.

## Phase 07 · Living settlement

Create a Living settlement or open its standalone file. Compare Wait and
Start Kiln under Zawarudo. Start the kiln, walk to Kilnhouse, learn glazing
and walk back to Quay. At dusk Bea takes the watch. Check the Market signal
and wait until dawn to see Ren return. The kiln counts Sun pulses and the
bench counts active kiln pulses. An inactive clock holds its count.
Opening previews, rotating and inspecting the constitution spend no turns.
Save playable HTML to carry the local clocks and current turn into the studio.

## Phase 08 · River school

Create River school. Have Ren observe Flow, teach Iva and let Iva teach Bea.
Turn the water west. Check Current beliefs before asking Iva to observe again.
Have Iva teach Bea the correction. The West gate now opens because its law
requires Bea to believe the water is west. Compare By question and By original
witness. The old lesson is still there. Export playable HTML to continue the
same history elsewhere. The inspector shows the operator all records.

## Phase 09 · Wharf

Choose Wharf, learn signals from Ren and review the screen at B. Walk to V.
Try Short, OneHand and Full. Compare the measured reach and the pilot button.
Ring as Iva with each fit at Slip and inspect the echo before spending another
turn. Pilot with Full. Save playable HTML with any fit to bring the training
and current body back into the studio. All inhabitants are fictional.

## Ferry watch

Create Ferry watch and choose **Let Iva decide**. Her plan changes from
investigating Flow to walking East. Turn the water west and offer to W,
then let her decide again. Her second reading opens West. Ren independently
values Keeper. Save the HTML and import it to resume with the remaining
budget, evidence and KAR history. The Studio and standalone pages are
operator views. Use `w.perspective('Iva')` for just Iva's plan.

## Mill commons

Create Mill commons and choose **Step one turn**, **Run up to 6 turns**
or **Run until rest**. The commons shows balances, the next proposal,
other offers and the five latest contributions. The full history is in
the inspection view. Save after six turns and import to continue from
the same balances and practice. An idle world uses no gas. A batch needs
a new request to resume after rest, a limit or a change in conditions.

## Open market

Step once to see Iva try water for Ren's fatigue. Step again to see the
first supplier relationship form. Run until rest to see which needs arise
from work and which products address them. Export midway to preserve
successful and failed trials, learned remedies and supplier relationships.

## Workshop

Choose **Run up to 6 turns**. Look for Iva's discovery and Bea's lesson.
Save the HTML, reopen it and choose **Step one turn**. Bea's count advances
from zero to one when she applies the method. The inspection view preserves
the whole experiment and lesson history.

## Material inheritance

Step once in Material inheritance to see Iva create P1. Move Iva from
Mill to Harbour in the definition and apply. Save the file and return
to it. Step again to let Bea make P2. Split P2 to recover its inputs
or step again to serve Ren. The inspection view shows all objects and
the separate list of live lots.

## Native harbour rendering

Select the reciprocal harbour and look above the canvas for the active backend. WebGPU needs an available adapter and a secure browser context. If the browser declines access, compilation fails, or the device is lost, the current resident frame is drawn with the CPU. Reload to try WebGPU again. Open the console for a failure reason. A map or a region without a resident camera uses the existing CPU overview.

Compare with CPU asks the active WebGPU device to draw again and reads the same frame back. It reports mean absolute RGB channel error on a 0–255 scale and the percentage of pixels with any channel differing by more than eight. This manual comparison costs an extra draw and a CPU render. It consumes no world turn. Small differences can occur at triangle edges, texel boundaries and coplanar surfaces. Returning from the map restores the resident backend.

The harbour uses the recovered Stillwater field and a fixed Rill season. These are visual inputs only. The browser still runs the saved simulation locally. Save playable HTML to transfer that history.
