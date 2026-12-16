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

## Directing a frame level

Set `airspace.frame.direction` to `"cinematic"` for a piloted chase camera with momentary rear view (V or D-pad down). Acceleration blur requires an assault boost at 50 m/s or faster with more than 28 m/s² of acceleration along the flight path. The camera respects reduced motion.

Use a scripted walk on an ally frame to cue a powered skate. The movement follows its authored marks and duration without draining energy. Speeds over 15 m/s produce stronger exhaust. Enemy actors can still follow their scripted routes while their attack channels are suspended. Incoming hostile rounds clear at scene entry.

Use `goal.operation.allies[].wear` to choose `factory`, `used` or `battered`. Profile, paint and wear can be changed independently of the pilot and loadout.

The `"another-rock"` direction includes the cinematic controls and the Survey-specific opening. It expects the Survey field, player and Cole, a scene named `opening`, a three-second setup and nineteen-second traverse. Use `"cinematic"` for other layouts.

From `control/`, run `node scripts/survey-preview.mjs survey.html` to generate a standalone preview from the default campaign. Use a new file name each time. Append `--capture` to drive its simulation with the automated capture API.

### Survey equipment

Use `airspace.frame.kit = "survey"` to pair the industrial cockpit with the survey cutter and Rock Hydra drone shells. Warlords opts in for all four missions. Direction is independent of equipment. Use `direction = "another-rock"` for the authored Survey route with Cole and its embedded 22-second opening score.

- The stock Hornet and Mortar pair shares one cutter. Either shoulder activates it. Simultaneous input never doubles the burn. A custom rack in either position keeps the chosen loadout, including after a hangar refit.
- A cold cutter lasts four seconds. A partial burn cools from full in 2.5 seconds. A trip takes three seconds to vent and requires trigger release. The cockpit shows heat only while relevant, leaving the centre clear for aiming and the lower band for boost.
- The scan dial reads the current objective and its configured duration. Drone shells change the visual rig only. Encounter timing, targeting bounds and routes stay with the mission.
- Check the available options with `node scripts/mech-roster.mjs --list` in control. Run `node scripts/survey-preview.mjs survey.html` to build a new file directly from the default campaign.
