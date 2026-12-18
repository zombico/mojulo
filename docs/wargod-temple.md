# Wargod and the Temple practice room

Use the practice rig to review stance, timing and weapon orientation before binding an actor. From control, run

```sh
node scripts/mcp-stdio.mjs call design_game --json '{"rehearse":{"study":"temple","temple":{"rail":"ebon-spirits"}}}'
```

The same payload works with the design_game MCP tool. The response includes a report and a local HTML outcome. Drag to orbit, scrub the timeline or slow playback. No sketch is saved. See the rehearsal-studio schema from get_motion_vocab. Choose one inner temple recipe.

* `{"discipline":"hands","student":"Duelist","instructor":"Sentinel","rank":1}` runs an eight-beat trial. Other disciplines are sword (shield drills), spell (Archmage) and seal (Sage). Conqueror and Dancer round out the schools. The report records move, contact frame, planted toe drift and capsule overlap. A passing trial only describes sampled poses.
* `{"weapon":"axe"}` shows one solo gesture. Also try sword, katana, warhammer or spear. The gold marker identifies eligible contact samples. Eligibility is a direction check. There is no opponent in this view.
* `{"rail":"ebon-spirits"}` rehearses three light inputs at the earliest cancels with a static practice target 2030 mm away. Also try fable-of-artesia or fallen-angel. The report uses a 60 Hz clock sampled twice per frame. Misses and contact points depend on reach. Target reactions and hit stop are disabled.

## Integration

The action room accepts `practiceRoomOf(world, 'practice', {temple: recipe})` for a discipline trial. The optional bindHero callback receives the manifest and plan for an owned hero. The caller supplies the retargeter. Existing room calls retain their manifest. The standalone tool uses practice rigs throughout.

* egocube/wargod-avatar chooses the school and rank. versus/wargod samples existing compiled traditions. gameworld/temple-room generates the pose bank on demand. No stored capture is required.
* Groundfall, 3D sparring and pressure work in local millimetres, +Y forward and +Z up. Authored travel in the game manifest is in metres. Pressure is a gameplay heuristic.
* weapon-motion offers ten authored gestures. Surface mode is opt-in for five. Vajra solves hand spacing on a shared shaft. strike-surface projects working geometry through adjacent frames. Single-edged return cuts need authored chambering.
* rail-swings reads the game's light chain and clones its timing for weighted trials. resolveSwings scores at most once per swing per target. Use successive samples, in the same world frame, with a unique swing index. The defender capsule is evaluated at the current sample. Very fast relative motion or thin targets can require finer sampling.
* Untagged poses keep their legacy solid capsule checks. The authored greatsword chain under scripts/wargod is a regression example. It uses the old clearance path. The manifest continues to own gameplay input, cancels and damage. This change does not retune shipped campaign combat.

## Verification

From control on Node 22 or later

```sh
node --test --test-concurrency=2 scripts/wargod/*.check.mjs
npx vitest run lib/graph/gameworld/practice.test.js lib/mcp/tools/rehearsal.test.js
```
