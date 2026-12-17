---
{
  "id": "local-current",
  "name": "Swirl dust, bend a fountain or stir fabric with a local gust",
  "summary": "Place a spinning current in a scene, move it along a path or follow a character. Taiji can drive existing banners, grass, flames, water and debris.",
  "when": "\"spiral dust around the gate\", \"a whirlwind following the hero\", \"make the flags twist in a gust\", \"bend the fountain spray sideways\", \"split a rising plume into two curls\", \"blow the torch flames to the left\", \"lift dust without gathering leaves\"",
  "entry": "compose_world",
  "form": "world"
}
---
→ `compose_world({base, overrides:{taijiFields:[{id:'gate',at:[0,0,0]}]}})`. Read Independent Taiji currents in `get_view_vocab({id:'weather'})`. Try `preset:'rising-embers'`, `'falling-petals'` or `'dust-devil'`. Tune `appearance` for color, shape, size and glow. Default tracers are dust only. To move existing scenery alone set `dust:0, leaves:0` and a positive gain such as `influence:{fountain:1}`. The world must supply the receiver. Choose `fountain` for jets, `water` for surface ripples. Use `branches` to fork the current. For rain or a regional storm use `overrides.weather`. A solid spiral belongs to the sculpted-form card. Tools → `get_creative_toolset({ form: 'world' })`.
