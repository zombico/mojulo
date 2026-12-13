# PR #205: authoring catch-up

Scope: [PR #205](https://github.com/zombico/mojulo/pull/205), the changes from
`5100851` to its merge `2f38529` on `1129-rc`. Demo studies are evidence,
not proof that a feature ships through Mojulo's public recipe.

| Capability | Before catch-up | First pass / remaining gap |
| --- | --- | --- |
| Side-map zones, guard stations, deck profiles, moving and fragile gantries, relay hazards | Composable in `design_game.world.levels.<id>.sidemap`; validators, layout and playable export already share the zone data. The game course card advertised side-scrollers but primarily described the other `course` recipe. | Course card now routes to the zone recipe, bounded revision and procedural panorama. Layout derives routes' clearances, checkpoints and arena gates. The Bible reports zones and measured laws; a compact gantry/timing summary is still missing. |
| Bosses and encounters | A roster boss can be placed with `mini` or `sidemap.boss`. The [Galaxy Boy & Astro Girl study](https://github.com/zombico/galaxy-boy-astro-girl-mojulo-demo/tree/1212-astra-ui) opts into its timed Bulwark and Drake behavior separately. | Extract one reusable missed-attack recovery/weak-point window independent of a boss's art before promising a generic phase editor. Keep standard boss behavior unchanged. |
| Campaign progression | `sideCampaign()` projects selection, rewards and fortress state from stable IDs. The demo has a separate campaign JSON; the public gameworld recipe rejects a top-level `campaign`. | First make an opening plus a roster of unbuilt worlds representable in the recipe and Bible. Then connect built worlds, shared completion and rewards to the exported flow, not a second registry. |
| Mana UI and presentation | The public interface already has theme/language and the front stage has optional localized title art. Pilot HUD, session behavior and live-controller fixes go through runtime code, not new controls on every front. | Lead with the existing paths. Inventory what can be authored for loading cards, mission art and pilot HUD separately before promising portable controls. Artwork is optional; keep text/procedural fallbacks. |
| Juice and Rupa | Existing Juice and Play Elements drawers expose creative intent; the merge added effect/contact rendering, motion and material responses below those surfaces. | Inspect each effect's trigger before claiming it is recipe-addressable. E.g. Kokusen is still not a manifest sprite verb. Leave simulation-driven contact, wake, debris and secondary motion automatic where appropriate. |

## First public acceptance case

Use `mojulo call get_game_vocab --json '{"id":"gameworld-course"}'` for the
recipe path. Pass a world with `id`, `name`, `camera:"side"` and a named
level to `mojulo call design_game --json`. For a relay zone, use
`{run:"across",screens:3,teach:"meet",open:true,deckProfile:"relay",panorama:{theme:"relay"}}`
with these ordered spans under `gantry`:

```json
[
  {"start":26,"end":31,"rise":1.96},
  {"start":33,"end":37,"rise":3.55,"shuttle":{"travel":3,"seconds":1.65,"dwell":1.1}},
  {"start":42,"end":46,"rise":3.55,"pulse":{"offset":1.5,"width":1.25,"rest":2,"warning":1,"active":0.55,"cool":0.65}}
]
```

The CLI accepted this recipe on #205, rejected a warning of 0.1 seconds,
and rejected a top-level `campaign` on the same valid world. This is a
public recipe check, not a playtest or a claim that a bespoke boss,
recovery pickup or illustrated presentation exports from this fixture.

Next acceptance target: one short relay level made through public tools,
with a safe lower route and a readable warning/recovery cycle. Get that into
the Bible and playable export before generalizing the campaign or the study
bosses. Keep the demo source branch and `1129-rc` untouched.
