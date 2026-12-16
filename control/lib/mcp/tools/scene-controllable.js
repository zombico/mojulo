/**
 * create_controllable_world — mint a LIVE, INTERACTIVE world from a tiny recipe (the unified
 * "control a thing in a world" primitive; see control/lib/graph/controllable-world.plan.md).
 *
 * Fractal-generation philosophy, same as create_fractal_city: the operator passes a recipe (a stage +
 * a list of ENTITIES); the substrate stores ONLY that recipe (`kind: 'controllable'`) — no geometry,
 * no baked figure frames. The full traversable world is regenerated deterministically on render at
 * `/api/sketches/<ref>/world` (figure bodies are baked from their spec at resolve time).
 *
 * An entity = a transform + a RULE that updates it each frame + a BODY. The CAMERA is just an entity.
 * Rules: glide (free flight) · walk (ground-locked, tank-steer, drives a gait) · follow (chase camera)
 * · clock (autonomous frame playback) · static. Bodies: the list in worlds/controllable/body-types.js
 * (BODY_TYPES); any other type is refused at mint.
 *
 * Stored manifest: { kind:'controllable', entities, camera?, figures?, ground?|faces?, worldFraming?, … }
 */

import { SketchRepository } from '@/lib/db/repositories/sketches';
import { assembleControllableScene } from '@/lib/graph/worlds/controllable-world';
import { applyMapRef } from '@/lib/graph/worlds/map-ref';
import { composeMatchLevel, lightenMatchLevel, MATCH_MODES } from '@/lib/graph/worlds/match-modes';
import { synthesizeLevel } from '@/lib/graph/game/level-synth';
import { validateLevelContract } from '@/lib/graph/game/level-contract';
import { bodyTypeErrors, heroRefError } from '@/lib/graph/worlds/controllable/body-types';

// 'ai' is the engine's autonomous-combatant rule (seat brains — target policy, boost/juke); the
// match-mode builders author it and an operator may hand-place one beside their pilotable bodies.
const KNOWN_RULES = new Set(['glide', 'walk', 'platform', 'drive', 'fly', 'follow', 'clock', 'static', 'ai', 'mover']);

export function mintControllableWorld({ title, entities, camera, figures, faces, textures, ground, worldFraming, viewBox, bg, game, mapRef, match, lock, ref, folderRef } = {}) {
  if (match == null && (!Array.isArray(entities) || entities.length === 0)) {
    throw new Error('compose_world({ base: "controllable" }) requires a non-empty `entities` array (or a `match` channel, which authors the seats)');
  }
  // mapRef (worlds/map-ref.js): mint a LIGHT level that INHERITS terrain from a stored map world
  // instead of carrying faces of its own — the way to mint N level variants over ONE map (one map
  // row, N light levels; the arena's mode × map matrix is the worked example). The stored manifest
  // keeps only this level's own keys + the ref; world-scene.js merges the map underneath at resolve.
  let mapManifest = null;
  if (mapRef != null) {
    if (typeof mapRef !== 'string' || !mapRef.trim()) throw new Error('`mapRef` must be a sketch ref string');
    const src = SketchRepository.getByRef(mapRef);
    if (!src?.manifest) throw new Error(`mapRef '${mapRef}' does not exist — mint the map world first`);
    if (src.manifest.kind !== 'controllable') {
      throw new Error(`mapRef '${mapRef}' is kind '${src.manifest.kind}' — terrain inheritance needs a stored controllable world`);
    }
    mapManifest = src.manifest;
  }
  let manifest;
  if (match != null) {
    // match channel (match-modes.plan.md M4): mint this world AS a scored match level — the mode
    // builder (worlds/match-modes.js) authors the seats (every pilotable roster body as a pilot
    // option + the mode's AI combatants), the match layer (killTarget / respawn ring / drop-in /
    // fire-guard) and the level contract, all derived from the MAP's own roster. Stored in the
    // light form (mapRef + the mode's output).
    if (typeof match !== 'object' || typeof match.mode !== 'string') {
      throw new Error(`\`match\` must be an object naming a \`mode\` — one of: ${Object.keys(MATCH_MODES).join(', ')}`);
    }
    if (!mapManifest) throw new Error('`match` requires `mapRef` — the mode authors its seats from the map\'s pilotable roster');
    if (!ref) throw new Error('`match` requires an explicit `ref` — the synthesized level contract names it (levelRef)');
    const clash = Object.entries({ entities, game, figures, faces, ground, camera })
      .filter(([, v]) => v != null).map(([k]) => k);
    if (clash.length) {
      throw new Error(`\`match\` authors the level itself — drop: ${clash.join(', ')} (seats, contract and camera derive from the mode + the map)`);
    }
    const { mode, space = false, killTarget, rivals, teamNames, allyCount, foeCount, side } = match;
    const full = composeMatchLevel(mode, mapManifest, {
      ref, title: title || `${mode} · ${mapManifest.title || mapRef}`, space,
      killTarget, rivals, teamNames, allyCount, foeCount, side,
    });
    manifest = lightenMatchLevel(full, mapRef);
  } else {
    manifest = {
      kind: 'controllable',
      ...(mapManifest ? { mapRef } : {}),
      entities,
      ...(camera && typeof camera === 'object' && camera.rule ? { camera } : {}),
      // target lock (target-lock.plan.md): `lock: true | { range, cone, release, aimRate, los, pitch }`;
      // pair with `camera.lockTrack` so the follow camera frames pilot + target.
      ...(lock === true || (lock && typeof lock === 'object' && !Array.isArray(lock)) ? { lock } : {}),
      ...(figures && typeof figures === 'object' ? { figures } : {}),
      ...(Array.isArray(faces) && faces.length ? { faces } : {}),
      // custom face-texture atlas ({ key: dataURL }) that pairs with faces carrying `texture:'<key>'` + `uv`.
      // world-scene.js merges this into payload.textures; scene-three emits it as TEXTURES. Procedural
      // surface-textures.js keys self-resolve via collectFaceTextures and need no entry here — this is the
      // channel for CUSTOM PNG tiles (image-worker bound / hand-authored dataURLs). Absent → untouched.
      ...(textures && typeof textures === 'object' && Object.keys(textures).length ? { textures } : {}),
      ...(ground && typeof ground === 'object' ? { ground } : {}),
      ...(worldFraming && typeof worldFraming === 'object' ? { worldFraming } : {}),
      ...(viewBox && typeof viewBox === 'object' ? { viewBox } : {}),
      ...(bg ? { bg } : {}),
      ...(title ? { title } : {}),
      ...(game && typeof game === 'object' ? { game } : {}),
    };
  }

  // validate the recipe is renderable (no geometry persisted beyond the recipe itself). A mapRef
  // level validates in its MERGED form — the stage and any figure references may live on the map.
  const effective = mapManifest ? applyMapRef(manifest, mapManifest) : manifest;
  assembleControllableScene(effective, {});   // throws if the stage is malformed

  // GAME channel (game-mechanics.plan.md M1/M4): a level = a world minted WITH its contract.
  // Mechanics-authored channels lower through the same synthesizeLevel seam world-scene uses at
  // render/resolve (throws on malformed verbs); hand-authored contracts validate structurally.
  // The store isn't known here — create_game re-validates the contract against the actual store.
  if (manifest.game) {
    if (Array.isArray(manifest.game.mechanics) && manifest.game.mechanics.length) {
      synthesizeLevel(manifest);
    } else {
      const v = validateLevelContract(manifest.game);
      if (!v.ok) throw new Error(`game channel is invalid:\n${v.errors.join('\n')}`);
    }
  }
  const figNames = new Set(Object.keys(effective.figures || {}));
  for (const e of manifest.entities) {
    if (!e || typeof e !== 'object') throw new Error('each entity must be an object');
    const rt = e.rule && e.rule.type;
    if (rt && !KNOWN_RULES.has(rt)) throw new Error(`entity '${e.id || '?'}' has unknown rule '${rt}' (known: ${[...KNOWN_RULES].join(', ')})`);
    // a body in two forms (controllable/forms.js): two or more forms, each with a rule the engine knows
    if (e.forms !== undefined) {
      const F = e.forms && typeof e.forms === 'object' && !Array.isArray(e.forms) ? Object.entries(e.forms) : [];
      if (F.length < 2) throw new Error(`entity '${e.id || '?'}' forms names two or more forms, each { rule, camera? } ({ robot: { rule: { type: 'platform' } }, vehicle: { rule: { type: 'fly' } } })`);
      for (const [k, f] of F) {
        const ft = f && f.rule && f.rule.type;
        if (!ft || !KNOWN_RULES.has(ft)) throw new Error(`entity '${e.id || '?'}' form '${k}' needs a rule the engine knows (known: ${[...KNOWN_RULES].join(', ')})`);
      }
    }
  }
  // a body the page cannot draw is refused, naming the types it can (worlds/controllable/body-types.js): an unknown
  // type used to mint ok:true and play an invisible hero
  const bodyErrors = bodyTypeErrors(manifest.entities);
  if (bodyErrors.length) throw new Error(bodyErrors.join('\n'));
  for (const e of manifest.entities) {
    const bt = e.body && e.body.type;
    // a figure body draws the figures{} entry it names; a loadout body draws its loadout's figures instead
    const loadout = Array.isArray(e.rule && e.rule.loadout) && e.rule.loadout.length;
    if ((bt === 'figure-frames' || ((bt === 'figure-rig' || bt === 'polygomer') && !loadout)) && !figNames.has(e.body.figure)) {
      throw new Error(`entity '${e.id || '?'}' references figure '${e.body.figure}' which is not declared in figures{} (declared: ${[...figNames].join(', ') || 'none'})`);
    }
  }
  // a stored hero must be one that pilots (a hero or a mascot), checked here as the render would, so it never mints
  // a world whose /world link then fails
  for (const [name, spec] of Object.entries(effective.figures || {})) {
    if (!spec || typeof spec !== 'object' || typeof spec.heroRef !== 'string') continue;
    const refused = heroRefError(name, spec.heroRef, SketchRepository.getByRef(spec.heroRef), { walker: spec.walker === true });
    if (refused) throw new Error(refused);
  }
  if (camera && camera.target && !manifest.entities.some((e) => e.id === camera.target)) {
    throw new Error(`camera target '${camera.target}' is not an entity id`);
  }

  const sketch = SketchRepository.create({ title: title || manifest.title || 'controllable world', manifest, ref, folderRef: folderRef ?? null });

  const enc = encodeURIComponent(sketch.ref);
  return {
    ok: true,
    ref: sketch.ref,
    worldUrl: `/api/sketches/${enc}/world`,
    url: `/sketches/${enc}`,
    recipe: manifest,
    stats: {
      entities: manifest.entities.length,
      rules: manifest.entities.map((e) => e.rule && e.rule.type).filter(Boolean),
      camera: manifest.camera && manifest.camera.rule ? manifest.camera.rule : (camera && camera.rule ? camera.rule : null),
      figures: [...figNames],
      ...(match ? { match: { mode: match.mode, killTarget: manifest.match.killTarget, seats: manifest.entities.map((e) => e.seat).filter(Boolean) } } : {}),
      ...(manifest.mapRef ? { mapRef: manifest.mapRef } : {}),
      nonBakeable: true,
    },
  };
}

export async function createControllableWorldHandler(input) {
  if (!input || typeof input !== 'object') throw new Error('compose_world({ base: "controllable" }) requires a recipe object');
  const { title, entities, camera, figures, faces, textures, ground, worldFraming, viewBox, bg, game, mapRef, map_ref, match, lock, ref, folder_ref: folderRef } = input;
  return mintControllableWorld({ title, entities, camera, figures, faces, textures, ground, worldFraming, viewBox, bg, game, mapRef: mapRef ?? map_ref, match, lock, ref, folderRef });
}
