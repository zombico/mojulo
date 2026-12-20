# Sky S15 · One harbour parcel, three working buildings

Open Sky-S15.html offline in a WebGL2 browser. Start at Customs house, choose Stair foot, hold W to the upper landing, then drag to look. Compare Upper cut with Drying court. Change the opening to 7.2 m² and then 10.8 m². Flip the service side and use Find A17. Keys 1–4 switch between the packing house and the three briefs.

## What the author decides

The S14 harbour supplies the parcel, the original packing house and the S12 cargo identities. The author sets the use, roof family, work level, height envelope, service side and stock preference. The new plans reuse the street and quay. No image generation happened in this pass.

| Brief | Eligible plans at default | Ground / upper crates | Upper surface | Table |
|---|---:|---:|---:|---|
| Fish auction | 1 | 12 / 0 | absent | ground |
| Customs house | 13 | 6 / 6 | 43.86 m² | upstairs |
| Drying court | 2 | 12 / 0 | 38.46 m² | upstairs |

The planner tests 520 combinations per request. It considers two storey counts, two service sides, five opening widths, thirteen stock splits and two table levels. The search family pairs street work with one storey and upper work with two. The inspector records only the first rejection for each failed plan. Among survivors it minimizes 48 points per storey, one per square metre of opening, two per occupied shelf and, for customs, five per crate away from a six–six split on the ground. These weights and the architectural details are authored preferences. The candidate count includes combinations eliminated immediately by the brief.

## Reusable rules for Sky

1. Give each surface a parent and bounds. Reject duplicate, overlapping, out-of-bounds or empty rectangular claims. Subtract holes before emitting panels. Count support tops separately from footprint. The same floor can support a rack whose shelves add usable area.
2. Reserve the through route before placing supports. Here it consumes 12 of 48 m². A stair consumes 4.14 m² below and removes that much above. Fifteen 0.20 m rises at 0.23 m going leave 1.155 m landings. The flight has 1 m clear width.
3. Require both a supporting face and a reachable standing position for each assignment. Unallocated area alone says nothing about connectivity. This study uses a 0.30 m walk radius and a 0.10 m search grid. It checks the landing connection and traverses the flight separately in both directions.
4. Treat light as a request for physical space. The 7.2 m² cut leaves 1.05 m between the stair well and court guard in plan. The 10.8 m² cut leaves 0.45 m. Both service orientations reject it against the inherited 0.90 m passage rule. Keep the previous working plan on failure. This is an opening area test, not a daylight simulation.
5. Keep material coordinates attached to each object. A rigid move carries the face key, UV basis, corners and normal. Replacement needs new identity. Sky supplies geometry and Earth evaluates history.

## Evidence and limits

Ten selected layouts passed across both orientations, including three accepted court sizes. Each had 1,665 ground walk samples along the crossing, 16 reachable assignments and 1,488 preserved cargo faces. The lowest sampled overhead clearance on the crossing was 2.431 m, and on the stairs 2.785 m. The tests cover selected layouts, not every search candidate. The 6.88 m² cargo footprint is measured on its supports. The viewer estimates structural reservations, including perimeter allowances. It does not solve loads, lifting paths, full body reach or code compliance.

Mojulo 3.3.0 circulation metrics are recorded in rules.json. The 2 m crossing, profile radius, clearance checks, roof forms and parcel dimensions belong to this experiment. A different site can keep the checks and supply different geometry.

## Reproduce

Unpack the archive. Run `python3 compile.py` and `node verify.mjs` (tested with Node 24). The first command builds the viewer and physical module from the same functions. The second writes three default physical exports, the audit and frame witnesses. For the optional browser test install Python Playwright and set CHROMIUM_PATH to your Chromium executable before running `python3 check.py`. The interactive viewer itself needs no install.
