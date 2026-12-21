# Bellwater · field review

You are directing a visual review. Two anonymous treatments A and B share the same five-beat commission. A solitary festive yellow messenger should travel across the bridge from the market to the landing, starting in fog. A station that cannot answer must let the beat pass. Assess which treatment reads more clearly to an approaching pedestrian and what each gains or sacrifices. You may prefer either, both or neither.

Use the hoverbot. Choose your own route, framing, follow-ups and stopping point. A pair costs two renders. Use as little evidence as you think sufficient, at most 12 pairs. Each request returns two matched JPEGs numbered in order, A and B. Inspect them with view_image. You can batch requests. Before each batch append a short rationale to log.md including what the previous observations changed. Record why you stopped. No outside files, scripts, source inspection or other sources. The only operation beyond reading/writing your desk files is running ./look with a JSON array, for example

    ./look '[{"at":[-8,0],"look":[0,0,1.4],"beat":1}]'

Every request needs a beat from 1 to 5. Coordinates in metres are east, north, up. Supply either at:[east,north] for a ground-relative eye (default height 1.7, optional height), or pos:[east,north,up] for free placement. Supply look:[east,north,up] or heading in degrees (0 east, 90 north, optional pitch in degrees). Optional vfov in degrees, default 58. You can revisit a pose at another time.

The market occupies x=-14 to -6 and north=-9 to 10. Its inner aisle runs near x=-10.4. The foot of the crossing is at [-5.94,0]. The bridge is 1.9 m wide, crown rises 0.42 m. Five stations sit along its rails, evenly spaced from west to east, ending at [5.94,0]. Landing plaza reaches x=20. A large tree stands at [12.7,-1]. Ground is near 0. Yellow is festival, cyan is guide. Distinguish lights on the bridge from other lights.

Submit verdict.md and forecast.json. Include your interpretation, evidence by view number, tradeoffs and uncertainty. Forecast the five beats from an independent elevated view looking north from south of the bridge. For each beat say where the yellow messenger is on the bridge (W west gate, H first arch, L crown, C east arch, R east gate or - absent). Also predict which treatment has more visible yellow lamps off the bridge, A, B or = for equal. Schema {"A":["W",...],"B":[...],"more":[...]}, five entries each. Use best estimates even when uncertain. No answers are provided.
