# Humanji 08 · Inside out

Open Humanji-08.html offline. Select Elbow test, then toggle the guide at the same angle. Drag to rotate. The collision ring marks the projected nearest point on the tube centreline. Millimetres are fictional model units.

Run in order on Node 20+ from this folder, with no packages required.

    node run.cjs
    node sheet.mjs
    node verify.cjs

run.cjs scans the 9 × 9 guide grid, checks forearm length, selected attachments, the common fork and sample bone agreement. It writes audit.json. The sparse score is minimum clearance across the five sample poses. Ties prefer smaller total offset and guide parameter. The exact per-pose check measures centreline segment to bone sphere distance minus both radii. A nonnegative minimum passes. Neither test establishes biomedical validity. The preview compares the recorded selected parameters against the matched fixed guide. If changing the design, update the numeric commentary and selected values in index and ui.js after the sweep.

sheet.mjs emits body-sheet.json and builds the self-contained reader. verify.cjs exercises view and test switching with a stand-in DOM and real raster buffers. It does not launch a browser.

## Coverage

The illustrative adult écorché uses 97 named structures or structure groups, including repeated names, proxy forms and individually labelled ribs. Names do not count individual anatomical parts. Coordinates and route control points are authored. model.js samples variable-radius polylines with overlapping spheres plus some ellipsoids. draw.js projects and shades the depth field in software. This borrows a brush principle and does not call the rBrush runtime. No skin, external likeness, texture, tissue response, flow, clinical inference or anatomical reconstruction is included.

The relation table labels seven connections and eleven trait families. The torso, head, hands, feet and all other untested territories are incomplete. Muscle sheets overlap and routes can float, cross, end abruptly or intersect outside checked structures. Left and right arm poses differ. The split view removes positive-x muscle samples. Links to the reference texts are in the reader.
