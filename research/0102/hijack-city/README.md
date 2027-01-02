# Hijack City, Lantern Post and Bellwater

The [city library](../../../control/lib/city/README.md) lets a host share streets and walking while keeping each occupation's progress private. The [existing Hijack City starter](../../../docs/hijack-city.md) still has its own rail.

## Build and play

From the repository root, use Python 3 and Node 24. Choose a new output directory. The build writes all generated code and test files there.

```sh
kit=research/0102/hijack-city
out="$(mktemp -d)/cities"
python3 "$kit/build.py" "$out"
node "$kit/test.mjs" "$out"
echo "$out"
```

Open any of these files from the printed directory in a WebGL browser. All three play offline.

| File | Try this | Save and resume |
| --- | --- | --- |
| hc16/HC16.html | Press G, try the starter layout and add flats on G4 to reach 64 residents. Walk into the ward. Choose jobs with 1–9, follow a route with F and interact with E. | K saves in the HC16 slot. L opens a save. Import HC15-Southbank.json to visit an approved ward. |
| hc16/Lantern-Post.html | Press E to walk and again to deliver. At the lighthouse switch to Camera with 2. Take photos from two sides and file the story. Switch back with 1 to finish the mail. | Progress saves automatically when browser storage is available. Reload to continue. |
| hc17/HC17-Bellwater.html | Click a parcel in Overview or use Walk and WASD. G opens Build. Extend the road from the landing and add a chalet. Z and Y undo and redo edits. | K saves, L opens. Import Bellwater-North-Pier.json to resume a walk at dusk. |

For a portable transfer, download the current save and import the file in the destination. Local file storage can vary by browser. HC16 can read the prior Hijack City slot when its own is empty and storage is shared. Bellwater has its own format and never reads either slot.

## What the examples share

- **HC16** extracts the host from the pinned HC15 file. Mail, fire, ambulance and office use the occupation registry. Collection, haulage, inspection, transit and fares still have their own host code.
- **Lantern Post** uses [two factories](hc16/night/play.mjs) on one island. The courier records deliveries. The photographer records angles and filing. Both can use the same lighthouse without knowing about the other job.
- **Bellwater** uses [its own parcel rules](hc17/src/bellwater.mjs) with makeDistrict and zero occupations. It includes streets and the empty occupation registry. Shift logic, photography and the HC15 host stay out of its build.

Prime uses its existing event bus and shift rules. The standalone HC16 and Lantern Post builds recover the original backend from HC15 so their published checksums remain reproducible. The comparison above runs both backends through six interleaved actions, reopening after each action, and loads Bellwater's mid-walk checkpoint with Prime.

## Regression checks

Run these from the same shell after building. The Node checks below use only built-ins. The district test regenerates the sample checkpoint in the output directory.

```sh
(cd "$out/hc16" && node test/city.mjs && sha256sum -c expected.sha256)
(cd "$out/hc17" && node test/core.mjs && sha256sum -c expected.sha256)
```

The HC16 inheritance and job-order tests need @napi-rs/canvas on Node's module path. Browser tests use Python Playwright and Chromium. Set CHROMIUM to an executable path if needed.

```sh
(cd "$out/hc16" && node test/inherit.cjs && bash regression.sh)
(cd "$out/hc16" && python3 live.py && python3 test/lantern.py)
(cd "$out/hc17" && python3 test/browser.py && python3 test/realtime.py)
```
