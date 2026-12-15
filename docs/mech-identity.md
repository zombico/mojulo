# Mech visual identity

Start with a question the player needs answered in motion. Which machine is leading me? Which one can close the gap? Which belongs to the rival crew? Give each answer a cue that survives the chase camera.

## Try a cast

From the repo root, run

```sh
node control/scripts/mech-roster.mjs --list
node control/scripts/mech-roster.mjs --example > survey-level.json
node control/scripts/mech-roster.mjs level.json cast.json > styled-level.json
```

The example styles the opening Warlords campaign recipe. Copy [the cast](../control/lib/graph/assault-frame/survey-cast.json) and use the IDs from your own operation. Output is level JSON. Warnings go to stderr. The helper clones the input and rejects keys outside the visual fields. In JS use `styleMechLevel(level, cast)` and `reviewMechLevel(level)` from [roster.js](../control/lib/graph/assault-frame/roster.js).

When composing a level directly through a recipe editor or MCP, put these fields on existing rows. The cast file is input to the helper only.

| Recipe location | Example | What the player sees |
| --- | --- | --- |
| airspace.frame | `{"profile":"survey","palette":"foundry"}` | Compact industrial shoulders, orange bands on dark steel |
| goal.operation.allies[] | `{"profile":"command","palette":"signal"}` | High asymmetric equipment, red body and light shoulder caps visible from behind |
| goal.operation.groups[] of kind frame | `{"profile":"pursuit","palette":"cobalt"}` | Narrow shoulders and a low rack |
| Another frame group | `{"profile":"bulwark","palette":"cobalt"}` | Same faction, wide shoulder mass and leg stripes |
| Non-frame group | `{"livery":"cobalt"}` | Light hull for space, blue secondary plates for sunlit rock, amber sensor |

## Choose the cue before the detail

- Establish the silhouette with the shoulder envelope, gaps and backpack skyline. Give a mentor more visible equipment than the rookie. Check that it clears the head and leaves motion readable. A visual rack adds no equipment to the loadout.
- Group paint into broad connected shapes. Keep joints dark so the limbs separate. Let the sensor be the brightest small feature. Reserve bright effects for changes of state. If a bolt or decal vanishes at combat distance, spend that contrast on a larger plate.
- Carry faction colours across chassis and drones. In the survey example Cole's Spartacus wears signal red and the rival machines share cobalt. Treat those choices as casting. A player inheriting Spartacus can retain command and repaint it. Change the pilot and team separately. HUD contacts follow allegiance even if everyone uses the same paint.
- Keep the build, camera, pose and light fixed while comparing alternatives. Check the front quarter, rear chase and a distant pass against black space and bright rock. Repeat in grayscale with labels hidden. If the rival roles merge, change the outer contour first. If an ally disappears, change the light/dark grouping. Review radar with labels restored. The helper flags shared colours and profiles but cannot judge a render.

## Extend the vocabulary

Edit [identity.js](../control/lib/graph/assault-frame/identity.js) for named profiles or shared liveries. Shoulder and left are multipliers, rack controls height and bands controls leg markings. Keep names role-based. The body builder draws on existing bones and the garage reuses the profile. Omitting profile keeps stock geometry. Leave pilot names and story in the recipe. No generated imagery is required.

From control, preview with `node scripts/render-frame.mjs --frames vanguard --profile command --palette signal`. Run `npx vitest run lib/graph/assault-frame/identity.test.js lib/graph/assault-frame/kernel.test.js` and check the rendered game before accepting a new design.
