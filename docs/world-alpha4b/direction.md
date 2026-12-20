# Bellwater · A light left on

The first panel gives the arcade enough warmth to show through the blue hour. The light thins from south to north across the cloth. It reaches as far as the bridge, where someone watching from the span can see the market keeping its hours.

At the signal the same stone goes cool. Under the awnings the light and the fine movement both fall away. A little light on the ascent leads to the brightest point of the evening, the belfry.

The river takes up the colour of the bell. A trace reaches the water stair and a single low glow returns to the arcade. The bridge stays out of the celebration.

## How the direction was chosen

The initial proposal lights the three sources in turn and quiets the town for the signal. It leaves the span without a visible opening or ending. The shared bridge, plaza, bank and stair let those moments reach beyond the source. The market view cannot see the belfry, so the withdrawal of the opening light has to tell that part of the story.

Each trial spends one allowance across all three panels. A seeded search varies the strength of nine groups of edits. It compares estimated changes in brightness, red versus blue and detail, weighting by the square root of visible area so a small tower can still matter. Both change from the original scene and change from the preceding panel count. The weakest view and the weakest of the three main cues have extra weight. Lower allowances reduce the targets as well as the edits.

Run `node selftest.mjs` to check repeatability, cost, locks, visible coverage of the selected ensemble and the ordering of the lights. With seed 41 and 128 trials the first proposal costs 7.8358 and the selected one costs 7.9999982. The estimates use supplied surface averages. Pixel-level contrast and the appearance of grain still need a rendered viewing.
