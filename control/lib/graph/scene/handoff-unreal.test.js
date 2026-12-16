/**
 * The handoff's Unreal adapter (scene/handoff-unreal.js): a handoff as an Unreal Engine 5 project. The pack carries the
 * GLB, the level record and each material's height map in handoff.json, the layered ground's layers each its own image,
 * a white sky for the SkyLight, the page's fragments as HLSL, the importer, the probe and the render script, the same
 * bytes twice; mojulo/ is written whole every time and the developer's project files kept. With MOJULO_UNREAL (the
 * UnrealEditor-Cmd binary; local and advisory: CI has no Unreal job): the importer runs headless and the probe finds what
 * it built in the developer's level held to handoff.json (materials, markers, seats, the sun, the lamps, the ambient,
 * the tone and haze, a camera, the terrain's and the sea's materials bound, collision), with no Python, importer or
 * shader error in the log; a re-handoff rebuilds mojulo's sublevel and keeps what the developer added to theirs.
 */
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

import { resolveHandoff, listedRepeats, streetLamps, HANDOFF_STREET_LAMP, STONES_BY } from './handoff.js';
import { copyList, handoffJson, HANDOFF_GLOWS } from './handoff-common.js';
import { geocubeMoonlitOf } from '../era/geocube.js';
import { handoffUnrealFiles, writeHandoffUnreal, handoffUnrealCommands, whiteHdr, HANDOFF_UNREAL_VERSION, HANDOFF_UPROJECT, HANDOFF_UNREAL_PATHS, HANDOFF_UNREAL_INI, HANDOFF_UNREAL_PLUGIN, HANDOFF_UNREAL_PLUGIN_SOURCES, HANDOFF_UNREAL_TOOLSET } from './handoff-unreal.js';

const UNREAL = process.env.MOJULO_UNREAL;
// (MOJULO_HANDOFF_KEEP=<dir>: the Unreal legs write their projects there, kept, to open in the editor and look at)
const KEEP = process.env.MOJULO_HANDOFF_KEEP;
const packDir = (name) => { if (!KEEP) return mkdtempSync(path.join(os.tmpdir(), `mojulo-handoff-unreal-${name}-`)); const d = path.join(KEEP, `unreal-${name}`); mkdirSync(d, { recursive: true }); return d; };
const box = { type: 'mesh', shape: 'box' };
const COUCH = { ref: 'sk_couch', title: 'couch', manifest: { kind: 'controllable', title: 'couch', faces: [{ corners: [[-10, -10, 0], [10, -10, 0], [10, 10, 0], [-10, 10, 0]], fill: '#a0b0c0', group: 'floor' }],
  figures: { hero: { hero: { cast: 'male', head: 'none', register: 'lowpoly' } } },
  entities: [{ id: 'p1', pilotable: true, rule: { type: 'walk' }, body: { type: 'figure-rig', figure: 'hero' }, transform: { pos: [0, 0, 0.5] } }, { id: 'p2', pilotable: true, rule: { type: 'walk' }, body: box, transform: { pos: [3, 0, 0.5] } },
    { id: 'grunt', rule: { type: 'ai' }, body: box, transform: { pos: [6, 2, 0.5] } }],
  seats: { bodies: ['p2'], lives: 3 }, camera: { rule: 'side', target: 'p1', dist: 11 }, game: { levelRef: 'couch', mechanics: [{ kind: 'reach-exit', at: [8, 0, 0] }] } } };
const TRAIL = { ref: 'sk_trail', title: 'trail', manifest: { kind: 'geocube', cube: 'island-noon', show: 'trail', seed: 1 } };
// (a painted stage, no form land: its grass and its clouds are cut-out cards, and it has no field)
const MEADOW = { ref: 'sk_meadow', title: 'meadow', manifest: { kind: 'stage', kit: 'isekai-meadow', seed: 5, trail: { run: 14 } } };
const BAY = { ref: 'sk_bay', title: 'bay', manifest: { kind: 'stage', kit: 'bay-military', rooms: [{ id: 'low', x: 0, y: 0, w: 6, d: 8, h: 3.5 }] } };

const fileOf = (files, name) => files.find((f) => f.file === name);
const pngSize = (b) => [Buffer.from(b).readUInt32BE(16), Buffer.from(b).readUInt32BE(20)];
const glbJson = (bytes) => { const b = Buffer.from(bytes); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')); };
// (the materials whose every primitive carries COLOR_0: the ones the importer switches the vertex colour in on)
const coloured = (h) => {
  const j = glbJson(h.exported.bytes), on = new Map();
  for (const m of j.meshes ?? []) for (const p of m.primitives) if (Number.isInteger(p.material)) on.set(p.material, (on.get(p.material) ?? true) && 'COLOR_0' in p.attributes);
  return [...on.values()].filter(Boolean).length;
};
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

// (Unreal headless over the pack: the importer, then the probe, each its own editor; their logs read back)
const unreal = (dir, script, extra = []) => {
  const log = path.join(dir, `${path.basename(script, '.py')}.log`);
  const r = spawnSync(UNREAL, [path.join(dir, HANDOFF_UPROJECT), '-run=pythonscript', `-script=${script}`, '-unattended', '-nosplash', ...extra, `-abslog=${log}`], { encoding: 'utf8', timeout: 1_800_000 });
  return { status: r.status, text: existsSync(log) ? readFileSync(log, 'utf8') : `${r.stdout}\n${r.stderr}` };
};
const ERRORS = /LogPython: Error|\[mojulo-handoff\] ERROR|Material\.ush:\d+:\d+: error|Failed to compile Material/;
const importer = (dir) => unreal(dir, path.join(dir, 'mojulo', 'import_handoff.py'), ['-AllowCommandletRendering', '-RenderOffscreen']);
const probe = (dir) => {
  const imp = importer(dir);
  const run = unreal(dir, path.join(dir, 'mojulo', 'handoff_probe.py'), ['-nullrhi']);
  const all = `${imp.text}\n${run.text}`;
  const line = run.text.split('\n').find((l) => l.includes('LogPython: [mojulo-handoff-probe] '));
  return { line: line ? JSON.parse(line.slice(line.indexOf('[mojulo-handoff-probe] ') + '[mojulo-handoff-probe] '.length)) : null, status: imp.status,
    errors: all.split('\n').filter((l) => ERRORS.test(l)), log: all.split('\n').filter((l) => /mojulo-handoff|Error/.test(l)).slice(-60).join('\n') };
};

describe('the handoff as an Unreal project', () => {
  it('carries the GLB, the level record and each dressed face\'s height, the importer, probe and HLSL, the same bytes twice', async () => {
    const h = await resolveHandoff(BAY), files = handoffUnrealFiles(h);
    expect(fileOf(files, 'mojulo/level.glb').data.equals(Buffer.from(h.exported.bytes))).toBe(true);
    const H = JSON.parse(fileOf(files, 'mojulo/handoff.json').data);
    expect(H.version).toBe(HANDOFF_UNREAL_VERSION);
    expect(H.paths).toEqual(HANDOFF_UNREAL_PATHS);
    expect(H.level).toEqual(JSON.parse(JSON.stringify(h.level)));
    // (every dressed face's material its height map, a file of the pack, by the material's name in the GLB)
    const names = new Set(glbJson(h.exported.bytes).materials.map((m) => m.name));
    const named = Object.entries(H.materials);
    expect(named.length).toBeGreaterThanOrEqual(Object.keys(h.materials).length);
    for (const [name, m] of named) {
      expect(names.has(name), name).toBe(true);
      expect(fileOf(files, `mojulo/${m.height}`), m.height).toBeDefined();
      expect(m.depth).toBeGreaterThan(0);
    }
    expect(fileOf(files, 'mojulo/import_handoff.py').data).toContain('def build():');
    expect(fileOf(files, 'mojulo/handoff_probe.py').data).toContain('[mojulo-handoff-probe]');
    expect(fileOf(files, 'mojulo/handoff_render.py').data).toContain('take_high_res_screenshot');
    expect(fileOf(files, 'mojulo/handoff_tone.hlsl').data).toContain('0.76');
    expect(fileOf(files, 'mojulo/handoff_sky.hlsl')).toBeDefined();
    // (a room without land: no ground or sea to port)
    expect(fileOf(files, 'mojulo/handoff_terrain.hlsl')).toBeUndefined();
    expect(fileOf(files, 'mojulo/handoff_sea.hlsl')).toBeUndefined();
    // (the developer's project files, written once; the rest is mojulo's folder)
    expect(files.filter((f) => f.keep).map((f) => f.file)).toEqual([HANDOFF_UPROJECT, 'Config/DefaultEngine.ini']);
    expect(files.filter((f) => !f.keep).every((f) => f.file.startsWith('mojulo/') || f.file.startsWith(`${HANDOFF_UNREAL_PLUGIN}/`))).toBe(true);
    // (mojulo's plugin: content only, the registry an optional dependency, its toolset named as the registry names it)
    const plug = JSON.parse(fileOf(files, `${HANDOFF_UNREAL_PLUGIN}/Mojulo.uplugin`).data);
    expect(plug.Modules).toBeUndefined();
    expect(plug.Plugins.find((p) => p.Name === 'ToolsetRegistry')).toMatchObject({ Enabled: true, Optional: true });
    for (const name of HANDOFF_UNREAL_PLUGIN_SOURCES) expect(fileOf(files, `${HANDOFF_UNREAL_PLUGIN}/Content/Python/${name}`), name).toBeDefined();
    const [mod, cls] = [HANDOFF_UNREAL_TOOLSET.split('.').slice(0, -1).join('/'), HANDOFF_UNREAL_TOOLSET.split('.').pop()];
    expect(fileOf(files, `${HANDOFF_UNREAL_PLUGIN}/Content/Python/${mod}.py`).data).toContain(`class ${cls}(unreal.ToolsetDefinition)`);
    expect(fileOf(files, `${HANDOFF_UNREAL_PLUGIN}/Content/Python/mojulo_toolset/__init__.py`).data).toContain(`NAME = '${HANDOFF_UNREAL_TOOLSET}'`);
    expect(JSON.parse(fileOf(files, HANDOFF_UPROJECT).data).Plugins.map((p) => p.Name)).toEqual(['PythonScriptPlugin', 'ToolsetRegistry']);
    expect(fileOf(files, 'Config/DefaultEngine.ini').data).toBe(HANDOFF_UNREAL_INI);
    const again = handoffUnrealFiles(h);
    expect(again.map((f) => f.file)).toEqual(files.map((f) => f.file));
    for (const [i, f] of files.entries()) expect(Buffer.from(again[i].data).equals(Buffer.from(f.data)), f.file).toBe(true);
  }, 300_000);

  it('the engine\'s look: named in handoff.json, the project lit by Lumen; absent, the pack is the page\'s byte for byte', async () => {
    const h = await resolveHandoff(COUCH), page = handoffUnrealFiles(h), eng = handoffUnrealFiles(h, { look: 'engine' });
    expect(JSON.parse(fileOf(page, 'mojulo/handoff.json').data)).not.toHaveProperty('look');
    expect(JSON.parse(fileOf(eng, 'mojulo/handoff.json').data).look).toBe('engine');
    expect(fileOf(eng, 'Config/DefaultEngine.ini').data).toContain('r.DynamicGlobalIlluminationMethod=1');
    expect(fileOf(page, 'Config/DefaultEngine.ini').data).toContain('r.DynamicGlobalIlluminationMethod=0');
    // (all else the same files, the same bytes: the look is the importer's to read)
    const same = (f) => !['mojulo/handoff.json', 'Config/DefaultEngine.ini'].includes(f.file);
    expect(eng.filter(same).map((f) => f.file)).toEqual(page.filter(same).map((f) => f.file));
    for (const f of page.filter(same)) expect(Buffer.from(fileOf(eng, f.file).data).equals(Buffer.from(f.data)), f.file).toBe(true);
    for (const [i, f] of handoffUnrealFiles(h, { look: 'page' }).entries()) expect(Buffer.from(f.data).equals(Buffer.from(page[i].data)), f.file).toBe(true);
    expect(() => handoffUnrealFiles(h, { look: 'film' })).toThrow(/look is one of/);
    expect(fileOf(eng, 'mojulo/import_handoff.py').data).toContain('def engine_environment(env):');
  }, 300_000);

  it('a layered ground: each layer of its atlases its own image, its dice and mask as written; the sea\'s depth map', async () => {
    const h = await resolveHandoff(TRAIL), files = handoffUnrealFiles(h), H = JSON.parse(fileOf(files, 'mojulo/handoff.json').data);
    const parts = h.instances.filter((x) => x.terrain), T = parts[0].terrain;
    expect(H.terrain.parts).toEqual(parts.map((x) => x.name));
    expect(H.terrain.read).toEqual(JSON.parse(JSON.stringify(T.read)));
    expect(H.terrain.hlsl).toBe('handoff_terrain.hlsl');
    for (const k of ['base', 'normal', 'orm']) {
      // (a slice of the importer's Texture2DArray each: a cell of the atlas, square)
      expect(H.terrain.layers[k]).toHaveLength(T.read.atlas.cells.length);
      const [W] = pngSize(Buffer.from(T.atlases[k].split(',')[1], 'base64'));
      for (const f of H.terrain.layers[k]) expect(pngSize(fileOf(files, `mojulo/${f}`).data), f).toEqual([W / T.read.atlas.grid, W / T.read.atlas.grid]);
    }
    for (const k of ['dice', 'path']) expect(fileOf(files, `mojulo/${H.terrain.images[k]}`).data.equals(Buffer.from(T.atlases[k].split(',')[1], 'base64')), k).toBe(true);
    expect(H.sea).toMatchObject({ part: 'form:sea', image: 'terrain/sea_depth.png', hlsl: 'handoff_sea.hlsl' });
    expect(H.sea.read).not.toHaveProperty('depth');
    for (const f of ['mojulo/terrain/sea_depth.png', 'mojulo/handoff_terrain.hlsl', 'mojulo/handoff_sea.hlsl']) expect(fileOf(files, f), f).toBeDefined();
  }, 300_000);

  it('a white sky for the SkyLight: every texel 1.0 (RGBE 128, 128, 128, 129), run-length scanlines', () => {
    const b = whiteHdr(), head = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 32 +X 64\n';
    expect(b.subarray(0, head.length).toString('latin1')).toBe(head);
    const row = b.subarray(head.length, head.length + 12);
    expect([...row]).toEqual([2, 2, 0, 64, 192, 128, 192, 128, 192, 128, 192, 129]);
    expect(b.length).toBe(head.length + 32 * 12);
  });

  it('writes mojulo/ whole every time and keeps the developer\'s project files', async () => {
    const h = await resolveHandoff(COUCH), dir = mkdtempSync(path.join(os.tmpdir(), 'mojulo-handoff-unreal-'));
    const first = await writeHandoffUnreal(h, dir);
    expect(first.kept).toEqual([]);
    expect(first.written).toContain(HANDOFF_UPROJECT);
    // (the developer's project, their config and their own files; a stale file of mojulo's)
    writeFileSync(path.join(dir, HANDOFF_UPROJECT), '{"mine":true}');
    writeFileSync(path.join(dir, 'Config', 'DefaultEngine.ini'), '; mine');
    mkdirSync(path.join(dir, 'Content'), { recursive: true });
    writeFileSync(path.join(dir, 'Content', 'Level.umap'), 'theirs');
    writeFileSync(path.join(dir, 'mojulo', 'stale.png'), 'left over');
    writeFileSync(path.join(dir, HANDOFF_UNREAL_PLUGIN, 'stale.py'), 'left over');
    const second = await writeHandoffUnreal(h, dir);
    expect(second.kept).toEqual([HANDOFF_UPROJECT, 'Config/DefaultEngine.ini']);
    expect(readFileSync(path.join(dir, HANDOFF_UPROJECT), 'utf8')).toBe('{"mine":true}');
    expect(readFileSync(path.join(dir, 'Config', 'DefaultEngine.ini'), 'utf8')).toBe('; mine');
    expect(readFileSync(path.join(dir, 'Content', 'Level.umap'), 'utf8')).toBe('theirs');
    expect(existsSync(path.join(dir, 'mojulo', 'stale.png'))).toBe(false);
    expect(existsSync(path.join(dir, HANDOFF_UNREAL_PLUGIN, 'stale.py'))).toBe(false);
    expect(existsSync(path.join(dir, HANDOFF_UNREAL_PLUGIN, 'Mojulo.uplugin'))).toBe(true);
  }, 120_000);

  it.skipIf(!UNREAL)('in a headless Unreal: the couch\'s cast, markers and seats; a re-handoff keeps the developer\'s own (MOJULO_UNREAL)', async () => {
    const h = await resolveHandoff(COUCH), dir = packDir('couch');
    await writeHandoffUnreal(h, dir);
    const { line, log, errors, status } = probe(dir);
    expect(line, `${dir}\n${log}`).toBeTruthy();
    expect(status, log).toBe(0);
    expect(errors, log).toEqual([]);
    expect(line.ok, log).toBe(true);
    expect(line.handoff).toBe(HANDOFF_UNREAL_VERSION);
    expect(line.level && line.streamed, log).toBe(true);
    // (every slot on mojulo's lit master, its vertex colour as base where every primitive on it carries COLOR_0)
    expect(line.materials, log).toBeGreaterThan(0);
    expect(line.lit + line.translucent).toBe(line.materials);
    expect(line.vertex_colour).toBe(coloured(h));
    expect(line.markers).toBe(h.level.markers.length);
    expect(line.seats).toBe(h.level.seats.rows.length);
    // (each marker and seat its record, and the seats' own)
    expect(line.marker_records).toBe(line.markers + line.seats + 1);
    // (no sun of its own: the default, its lux the record's; the ambient the background's, as Blender's World; the tone)
    expect(line.sun && line.sun_default && line.sun_shadow, log).toBe(true);
    expect(line.sun_lux).toBeCloseTo(h.level.environment.sun.intensity, 4);
    lin(h.level.environment.background).forEach((v, i) => expect(Math.abs(line.ambient[i] - v), 'ambient').toBeLessThan(0.002));
    expect(line.tone && line.exposure_manual, log).toBe(true);
    expect(line.haze).toBeNull();
    expect(line.cameras).toBe(h.level.markers.filter((m) => m.kind === 'camera').length);
    // (the cast: the hero its skeletal mesh with its clips, the second seat's body and the foe their meshes)
    expect(line.skeletal, log).toBeGreaterThan(0);
    expect(line.anims, log).toBeGreaterThan(0);
    expect(line.entity_meshes, log).toBe(2);
    expect(line.blocking, log).toBeGreaterThan(0);
    expect(line.developer).toBe(0);
    // (the developer adds an actor to their level; a re-handoff rebuilds mojulo's sublevel and keeps theirs)
    const mine = path.join(dir, 'mine.py');
    writeFileSync(mine, `import unreal\nunreal.get_editor_subsystem(unreal.LevelEditorSubsystem).load_level('${HANDOFF_UNREAL_PATHS.map}')\na = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).spawn_actor_from_class(unreal.TargetPoint, unreal.Vector(0, 0, 0))\na.set_actor_label('my_door')\nunreal.get_editor_subsystem(unreal.LevelEditorSubsystem).save_current_level()\n`);
    const add = unreal(dir, mine, ['-nullrhi']);
    expect(add.status, add.text.slice(-2000)).toBe(0);
    await writeHandoffUnreal(h, dir);
    const re = probe(dir);
    expect(re.errors, re.log).toEqual([]);
    expect(re.line.developer, re.log).toBe(1);
    expect(re.line.objects).toBe(line.objects);
    expect(re.line.markers).toBe(line.markers);
    expect(re.line.streamed).toBe(true);
  }, 3_600_000);

  it.skipIf(!UNREAL)('in a headless Unreal: mojulo\'s toolset registered, its tools answering the level record and what is built (MOJULO_UNREAL)', async () => {
    const h = await resolveHandoff(COUCH), dir = packDir('toolset');
    await writeHandoffUnreal(h, dir);
    // (before any import: the registry holds the toolset, read_level answers from the pack, status says to import; each
    // tool called as Python and once through the registry, as Unreal MCP calls it)
    const check = path.join(dir, 'toolset_check.py');
    writeFileSync(check, `import json\nimport unreal\nout = {'ok': False}\ntry:\n    from toolset_registry._registry_interface import get_toolset_registry\n    from mojulo_toolset.handoff import MojuloHandoff\n    R = get_toolset_registry()\n    out['available'] = bool(R.is_available())\n    out['registered'] = bool(R.is_toolset_registered('${HANDOFF_UNREAL_TOOLSET}'))\n    out['level'] = json.loads(MojuloHandoff.read_level())\n    out['status'] = json.loads(MojuloHandoff.status())\n    r = R.execute_tool('${HANDOFF_UNREAL_TOOLSET}', 'status', '{}')\n    out['via_registry'] = {'complete': bool(r.is_complete), 'error': str(r.error) if r.error else None, 'value': str(r.value)[:4000]}\n    import mojulo_toolset\n    out['skill'] = mojulo_toolset.skills is not None\n    out['skill_error'] = mojulo_toolset.SKILLS_ERROR\n    out['ok'] = True\nexcept Exception as e:\n    import traceback\n    out['error'] = traceback.format_exc()\nprint('[mojulo-toolset-check] ' + json.dumps(out, sort_keys=True))\n`);
    const run = unreal(dir, check, ['-nullrhi']);
    const raw = run.text.split('\n').find((l) => l.includes('[mojulo-toolset-check] '));
    expect(raw, run.text.split('\n').filter((l) => /mojulo|LogPython|ToolsetRegistry/.test(l)).slice(-40).join('\n')).toBeTruthy();
    const line = JSON.parse(raw.slice(raw.indexOf('[mojulo-toolset-check] ') + '[mojulo-toolset-check] '.length));
    expect(line.ok, line.error).toBe(true);
    expect(line.available && line.registered).toBe(true);
    expect(run.text).toContain(`[mojulo-toolset] registered ${HANDOFF_UNREAL_TOOLSET}`);
    // (the level record as Unreal holds it: every marker its actor's label and its place in centimetres, y the other way)
    expect(line.level.handoff).toBe(HANDOFF_UNREAL_VERSION);
    expect(line.level.level.ref).toBe(h.level.ref);
    expect(line.level.level.markers.map((m) => m.actor)).toEqual(h.level.markers.map((m) => m.name));
    const m0 = h.level.markers.find((m) => m.at), v0 = line.level.level.markers.find((m) => m.actor === m0.name);
    expect(v0.at_cm).toEqual([m0.at[0] * 100, -m0.at[1] * 100, m0.at[2] * 100].map((v) => Math.round(v * 1000) / 1000 + 0));
    expect(line.level.level.seats.rows).toHaveLength(h.level.seats.rows.length);
    // (the contract's places in centimetres: the exit the couch reaches)
    const exit = h.level.contract.mechanics.find((k) => k.kind === 'reach-exit'), exitCm = line.level.level.contract.mechanics.find((k) => k.kind === 'reach-exit');
    expect(exitCm.at).toEqual([exit.at[0] * 100, -exit.at[1] * 100 + 0, exit.at[2] * 100]);
    expect(JSON.stringify(line.level)).not.toContain('-0.0');
    // (nothing imported yet: no sublevel, and the next move the import)
    expect(line.status).toMatchObject({ handoff: HANDOFF_UNREAL_VERSION, sublevel: false, map: false, current: false, next: 'import_level' });
    expect(line.via_registry.error).toBeNull();
    expect(line.via_registry.value).toContain('import_level');
    expect(line.skill, line.skill_error).toBe(true);
    expect(run.text.split('\n').filter((l) => ERRORS.test(l))).toEqual([]);
  }, 1_800_000);

  it.skipIf(!UNREAL)('in a headless Unreal: a dressed face\'s normal, ORM and height; the room lit by its lamps (MOJULO_UNREAL)', async () => {
    const h = await resolveHandoff(BAY), dir = packDir('bay');
    await writeHandoffUnreal(h, dir);
    const { line, log, errors } = probe(dir);
    expect(line?.ok, log).toBe(true);
    expect(errors, log).toEqual([]);
    expect(line.normal, log).toBeGreaterThan(0);
    expect(line.orm, log).toBeGreaterThan(0);
    expect(line.height, log).toBeGreaterThan(0);
    expect(line.height_ratio).toBe(0);
    // (lit by its lamps at the page's strength, the glTF intensity in candela: no sun; the solve's ambient)
    const lights = glbJson(h.exported.bytes).extensions.KHR_lights_punctual.lights;
    expect(line.sun, log).toBe(false);
    expect(line.points).toBe(lights.length);
    // (the room's lamps found by handoff.json's list: every one unshadowed)
    expect(line.lamps, log).toBe(h.lamps.length);
    expect(line.point_cd).toBeCloseTo(lights.reduce((a, l) => a + l.intensity, 0), 2);
    h.level.environment.ambient.forEach((v, i) => expect(Math.abs(line.ambient[i] - v), 'ambient').toBeLessThan(Math.max(0.002, v * 0.02)));
    // (what is see-through takes no collision: the bay's sun patch, panes and wiring)
    expect(line.no_collision, log).toBeGreaterThan(0);
    expect(line.cameras).toBeGreaterThan(0);
  }, 3_600_000);

  it.skipIf(!UNREAL)('in a headless Unreal: the layered ground and the sea on their materials, under the sky, sun and haze (MOJULO_UNREAL)', async () => {
    const h = await resolveHandoff(TRAIL), dir = packDir('trail');
    await writeHandoffUnreal(h, dir);
    const { line, log, errors } = probe(dir), parts = h.instances.filter((x) => x.terrain);
    expect(line?.ok, log).toBe(true);
    expect(errors, log).toEqual([]);
    // (every layered part on the terrain's material, every layer a slice of its arrays, the trail's mask)
    expect(line.terrain, log).toBe(parts.length);
    expect(line.terrain_layers, log).toBe(parts[0].terrain.read.atlas.cells.length);
    expect(line.terrain_path, log).toBe(true);
    // (the sea on its own, its depth bound, casting no shadow and taking no collision; the cube's sky, its sun at the
    // hour, the solve's ambient, the haze)
    expect(line.sea, log).toBe(1);
    expect(line.sea_depth && line.sea_shadow === false, log).toBe(true);
    const env = h.level.environment;
    expect(line.sky && line.sun, log).toBe(true);
    expect(line.sun_default, log).toBe(false);
    expect(line.sun_lux).toBeCloseTo(env.sun.intensity, 4);
    env.ambient.forEach((v, i) => expect(Math.abs(line.ambient[i] - v), 'ambient').toBeLessThan(Math.max(0.002, v * 0.02)));
    expect(line.haze).toBeCloseTo(env.haze.density, 5);
    // (the stones and plants take no collision; the land blocks)
    expect(line.no_collision, log).toBeGreaterThan(0);
    expect(line.blocking, log).toBeGreaterThan(0);
    expect(line.cameras).toBe(h.level.markers.filter((m) => m.kind === 'camera').length);
    // (a still from the island's camera, offscreen in the full editor: it is drawn, not blank)
    const shots = path.join(dir, 'shots.json'), out = path.join(dir, 'island.png');
    const cam = h.level.markers.find((m) => m.kind === 'camera');
    writeFileSync(shots, JSON.stringify({ settle: 15, shots: [{ out, w: 320, h: 180, at: cam.at, look: cam.look, yfov: cam.yfov }] }));
    const ed = UNREAL.replace(/-Cmd$/, '');
    spawnSync(ed, [path.join(dir, HANDOFF_UPROJECT), '-RenderOffscreen', '-unattended', '-nosplash', '-nosound', `-ExecCmds=py ${path.join(dir, 'mojulo', 'handoff_render.py')}`, `-abslog=${path.join(dir, 'render.log')}`],
      { encoding: 'utf8', timeout: 1_800_000, env: { ...process.env, MOJULO_SHOTS: shots } });
    expect(existsSync(out), readFileSync(path.join(dir, 'render.log'), 'utf8').split('\n').filter((l) => /mojulo-handoff-render|Error/.test(l)).join('\n')).toBe(true);
    expect(statSync(out).size).toBeGreaterThan(20_000);
  }, 3_600_000);
  it('land: field: the heights and the grounds in the pack, the land script and its plugin with them; the default pack has none', async () => {
    // (the form render's land, gen-7: the trail's)
    const h = await resolveHandoff(TRAIL, { land: 'field' }), files = handoffUnrealFiles(h, { title: 'trail' });
    const J = JSON.parse(fileOf(files, 'mojulo/handoff.json').data);
    expect(J.field).toMatchObject({ version: 'land-field/1', rows: 'north-first', height: 'field/height.png', colour: 'field/colour.png', nx: h.field.nx, ny: h.field.ny });
    expect(pngSize(fileOf(files, 'mojulo/field/height.png').data)).toEqual([h.field.nx, h.field.ny]);
    expect(pngSize(fileOf(files, 'mojulo/field/colour.png').data)).toEqual([h.field.nx, h.field.ny]);
    for (const G of J.field.grounds) {
      expect(pngSize(fileOf(files, `mojulo/${G.weights}`).data)).toEqual([h.field.nx, h.field.ny]);
      for (const k of ['base', 'normal', 'orm']) expect(pngSize(fileOf(files, `mojulo/${G.layer[k]}`).data)).toEqual([G.layer.size, G.layer.size]);
      expect(['map', 'own']).toContain(G.tint);
    }
    expect(J.field.grounds.map((G) => G.id)).toContain('path');
    // (the rock a field cannot hold is in the GLB still, the ground it stands for is not)
    const nodes = glbJson(h.exported.bytes).nodes.map((n) => n.name || '');
    expect(nodes.some((n) => n.startsWith('form:land:cliff'))).toBe(true);
    expect(nodes.some((n) => n.startsWith('form:land:soil'))).toBe(false);
    expect(fileOf(files, 'mojulo/handoff_land.py')).toBeTruthy();
    // (and its command, the full editor's; a pack without a field has none)
    expect(handoffUnrealCommands('/p', '/ue/UnrealEditor-Cmd', { field: true }).land).toContain('handoff_land.py');
    expect(handoffUnrealCommands('/p', '/ue/UnrealEditor-Cmd').land).toBeUndefined();
    expect(JSON.parse(fileOf(files, HANDOFF_UPROJECT).data).Plugins.map((p) => p.Name)).toContain('LandscapePatch');
    // (a bare island has no grass to scatter: no PCG asked of the project)
    expect(JSON.parse(fileOf(files, HANDOFF_UPROJECT).data).Plugins.map((p) => p.Name)).not.toContain('PCG');
    expect(String(fileOf(files, 'Config/DefaultEngine.ini').data)).toContain('bShowDialogForAutomaticLayerCreation=False');
    const plain = handoffUnrealFiles(await resolveHandoff(TRAIL), { title: 'trail' });
    expect(JSON.parse(fileOf(plain, 'mojulo/handoff.json').data).field).toBeUndefined();
    expect(fileOf(plain, 'mojulo/handoff_land.py')).toBeUndefined();
    expect(plain.some((f) => f.file.startsWith('mojulo/field/'))).toBe(false);
    expect(JSON.parse(fileOf(plain, HANDOFF_UPROJECT).data).Plugins.map((p) => p.Name)).not.toContain('LandscapePatch');
  }, 240_000);
  it('a cut-out leaves as a cut-out: a painted stage\'s grass and clouds are glTF\'s MASK, so an engine draws the blade and not its card', async () => {
    const M = glbJson((await resolveHandoff(MEADOW)).exported.bytes).materials, cut = M.filter((m) => m.alphaMode === 'MASK').map((m) => m.name);
    expect(cut.some((n) => /:blades-/.test(n))).toBe(true);
    expect(cut.some((n) => /:cumulus-/.test(n))).toBe(true);
    expect(M.filter((m) => /:blades-/.test(m.name)).every((m) => m.alphaMode === 'MASK' && m.alphaCutoff === 0.5)).toBe(true);
  }, 240_000);

  it('a green field asks the project for PCG, and carries its grass map and one tuft', async () => {
    const h = await resolveHandoff({ ref: 'sk_valley', title: 'valley', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1 } }, { land: 'field' });
    const files = handoffUnrealFiles(h, { look: 'engine' });
    expect(JSON.parse(fileOf(files, HANDOFF_UPROJECT).data).Plugins.map((p) => p.Name)).toContain('PCG');
    expect(files.some((f) => f.file.endsWith('field/grass.png'))).toBe(true);
    expect(JSON.parse(files.find((f) => f.file.endsWith('handoff.json')).data).field.grass).toMatchObject({ cover: 'field/grass.png' });
    expect(glbJson(h.exported.bytes).nodes.some((n) => /^form:grass:tuft/.test(n.name ?? ''))).toBe(true);
  }, 240_000);

  it('a forest hands off one tree a root: the painted trees\' stamps leave with the painted trees, the form render\'s plants stand', async () => {
    const h = await resolveHandoff({ ref: 'sk_forest', title: 'forest', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1, biocube: 'forest' } });
    const names = glbJson(h.exported.bytes).nodes.map((n) => n.name ?? '');
    expect(h.payload.repeats.some((r) => /^isekai:trees:/.test(r.group))).toBe(true);
    expect(names.some((n) => /^isekai:trees:/.test(n))).toBe(false);
    expect(names.some((n) => /^form:flora:/.test(n))).toBe(true);
  }, 240_000);

  it('leaves: a crown\'s clumps stand that many times over, the wood and the trees\' places as they were', async () => {
    const sk = { ref: 'sk_forest', title: 'forest', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1, biocube: 'forest' } };
    const one = (await resolveHandoff(sk)).instances.filter((x) => /^form:flora:/.test(x.name)), four = (await resolveHandoff(sk, { leaves: 4 })).instances.filter((x) => /^form:flora:/.test(x.name));
    expect(four.map((x) => x.name)).toEqual(one.map((x) => x.name));
    for (let i = 0; i < one.length; i++) {
      expect(four[i].transforms).toEqual(one[i].transforms);
      expect(four[i].positions.length).toBe(one[i].positions.length * (/:crown$/.test(one[i].name) ? 4 : 1));
      if (/:crown$/.test(one[i].name)) expect(four[i].colors.every((v) => v <= 1)).toBe(true);
    }
    await expect(resolveHandoff(sk, { leaves: 0 })).rejects.toThrow(/leaves/);
  }, 240_000);

  it('budget: the plants grown within their budget that many times over, more of a crown and no tree moved', async () => {
    const sk = { ref: 'sk_forest', title: 'forest', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1, biocube: 'forest' } };
    const flora = (h) => h.instances.filter((x) => /^form:flora:/.test(x.name)), crown = (L) => L.filter((x) => /:crown$/.test(x.name)).reduce((a, x) => a + x.positions.length, 0);
    const one = flora(await resolveHandoff(sk)), same = flora(await resolveHandoff(sk, { budget: 1 })), four = flora(await resolveHandoff(sk, { budget: 4 }));
    expect(same.map((x) => [x.name, x.positions.length])).toEqual(one.map((x) => [x.name, x.positions.length]));
    expect(four.map((x) => x.name)).toEqual(one.map((x) => x.name));
    for (let i = 0; i < one.length; i++) expect(four[i].transforms.length).toBe(one[i].transforms.length);
    expect(crown(four)).toBeGreaterThan(crown(one) * 1.3);
    await expect(resolveHandoff(sk, { budget: 0 })).rejects.toThrow(/budget/);
    await expect(resolveHandoff(sk, { budget: 1.5 })).rejects.toThrow(/budget/);
  }, 240_000);

  it('copies: \'list\' carries a set\'s copies beside the GLB, a row a copy, and the GLB one node a set', async () => {
    const sk = { ref: 'sk_forest', title: 'forest', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1, biocube: 'forest' } };
    const nodes = await resolveHandoff(sk), list = await resolveHandoff(sk, { copies: 'list' });
    const scattered = (h) => glbJson(h.exported.bytes).nodes.filter((n) => /^form:(stones|flora):/.test(n.name ?? ''));
    const sets = nodes.instances.filter((x) => /^form:(stones|flora):/.test(x.name) && x.transforms.length > 1);
    expect(sets.length).toBeGreaterThan(0);
    expect(list.listed).toEqual(sets.map((x) => x.name));
    // (the GLB: a node a copy as it was; listed, each set's first copy alone)
    const all = nodes.instances.filter((x) => /^form:(stones|flora):/.test(x.name));
    expect(scattered(nodes).length).toBe(all.reduce((a, x) => a + x.transforms.length, 0));
    expect(scattered(list).map((n) => n.name)).toEqual(all.map((x) => `${x.name}:0`));
    // (the pack: copies.bin, every copy's place, rotation and scale in the order the record names)
    const files = handoffUnrealFiles(list, { look: 'engine' }), bin = fileOf(files, 'mojulo/copies.bin').data;
    const rec = JSON.parse(fileOf(files, 'mojulo/handoff.json').data).copies;
    expect(rec).toMatchObject({ file: 'copies.bin', stride: 10 });
    expect(rec.sets.map((s) => [s.name, s.n])).toEqual(sets.map((x) => [x.name, x.transforms.length]));
    expect(bin.length).toBe(sets.reduce((a, x) => a + x.transforms.length, 0) * 10 * 4);
    const last = rec.sets.at(-1), t = sets.at(-1).transforms.at(-1), row = Array.from({ length: 10 }, (_, k) => bin.readFloatLE(((last.at + last.n - 1) * 10 + k) * 4));
    expect(last.at + last.n).toBe(bin.length / 40);
    [...t.translation, ...(t.rotation ?? [0, 0, 0, 1]), ...(t.scale ?? [1, 1, 1])].forEach((v, k) => expect(row[k]).toBeCloseTo(v, 3));
    // (unlisted: no list in the pack, no record of one)
    const plain = handoffUnrealFiles(nodes, { look: 'engine' });
    expect(fileOf(plain, 'mojulo/copies.bin')).toBeUndefined();
    expect(JSON.parse(fileOf(plain, 'mojulo/handoff.json').data).copies).toBeUndefined();
    await expect(resolveHandoff(sk, { copies: 'some' })).rejects.toThrow(/copies/);
  }, 240_000);

  it('stones: \'scatter\' leaves the stones to the engine: a mesh a set, and the field\'s maps say where (the scree, the trail\'s verge, no steep face, no claimed ground)', async () => {
    const sk = { ref: 'sk_forest', title: 'forest', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1, biocube: 'forest' } };
    const placed = await resolveHandoff(sk, { land: 'field', copies: 'list' }), strewn = await resolveHandoff(sk, { land: 'field', copies: 'list', stones: 'scatter' });
    const stones = (h) => h.instances.filter((x) => x.name.startsWith('form:stones:'));
    const n = stones(placed).reduce((a, x) => a + x.transforms.length, 0), S = strewn.field.stones, F = strewn.field;
    expect(n).toBeGreaterThan(stones(placed).length);
    expect(placed.field.stones).toBeUndefined();
    // (each set leaves as its first stone, and is no listed set: the list is the plants')
    expect(stones(strewn).map((x) => [x.name, x.transforms.length])).toEqual(stones(placed).map((x) => [x.name, 1]));
    expect(strewn.listed.some((name) => name.startsWith('form:stones:'))).toBe(false);
    expect(strewn.ledger.scattered).toEqual({ stones: n });
    // (the record: every stone the page stood is in one class, by what it lies by and its size; a class's density is
    // its stones over its map)
    expect(S).toMatchObject({ ground: 'scree', n });
    expect(Object.keys(S.maps)).toEqual([...STONES_BY]);
    expect(S.classes.reduce((a, C) => a + C.n, 0)).toBe(n);
    expect(new Set(S.classes.map((C) => C.by))).toEqual(new Set(STONES_BY));
    expect([...new Set(S.classes.flatMap((C) => C.sets.map((x) => x.name)))].sort()).toEqual(stones(placed).map((x) => x.name).sort());
    const whole = (by) => (S.maps[by].reduce((a, v) => a + v, 0) / 255) * F.dx ** 2;
    for (const C of S.classes) {
      expect(C.sets.reduce((a, x) => a + x.n, 0)).toBe(C.n);
      expect(C.per_m2).toBeCloseTo(C.n / whole(C.by), 2);
      expect(C.r[0]).toBeLessThan(C.r[1]); expect(C.lift).toBeGreaterThan(0); expect(C.lift).toBeLessThan(C.r[1]);
    }
    // (the maps: a point is the scree's or the rubble's, never both; the rubble lies by the trail, where the scree's
    // own weights are thin; none on a face too steep, none in ground a plant has claimed)
    const N = F.nx * F.ny, at = (i, j) => F.z0 + (F.heights[Math.max(0, Math.min(F.ny - 1, j)) * F.nx + Math.max(0, Math.min(F.nx - 1, i))] / 65535) * (F.z1 - F.z0);
    let both = 0, steep = 0, rubbleOffScree = 0;
    for (let k = 0; k < N; k++) {
      const i = k % F.nx, j = (k - i) / F.nx, on = S.maps.scree[k] || S.maps.rubble[k];
      if (S.maps.scree[k] && S.maps.rubble[k]) both++;
      if (on && 1 / Math.hypot((at(i + 1, j) - at(i - 1, j)) / (2 * F.dx), (at(i, j + 1) - at(i, j - 1)) / (2 * F.dx), 1) < S.steep) steep++;
      if (S.maps.rubble[k] && F.weights.scree[k] < S.maps.rubble[k]) rubbleOffScree++;
    }
    expect(both).toBe(0); expect(steep).toBe(0); expect(rubbleOffScree).toBeGreaterThan(0);
    const claims = strewn.payload?.plants?.clear ?? [];
    for (const [x, y] of claims.slice(0, 50)) { const k = Math.round((y - F.y0) / F.dx) * F.nx + Math.round((x - F.x0) / F.dx); if (k >= 0 && k < N) expect(S.maps.scree[k] + S.maps.rubble[k]).toBe(0); }
    // (the pack: the record in handoff.json's field, each map an image beside it, and PCG asked of the project)
    const files = handoffUnrealFiles(strewn, { look: 'engine' }), J = JSON.parse(fileOf(files, 'mojulo/handoff.json').data).field.stones;
    expect(J).toEqual({ ...S, maps: Object.fromEntries(STONES_BY.map((by) => [by, `field/stones_${by}.png`])) });
    for (const by of STONES_BY) expect(fileOf(files, `mojulo/field/stones_${by}.png`).data.length).toBeGreaterThan(0);
    expect(JSON.parse(fileOf(files, HANDOFF_UPROJECT).data).Plugins.some((P) => P.Name === 'PCG')).toBe(true);
    // (by a field's scree: no field, no scatter)
    await expect(resolveHandoff(sk, { stones: 'scatter' })).rejects.toThrow(/land: 'field'/);
    await expect(resolveHandoff(sk, { stones: 'some' })).rejects.toThrow(/stones/);
  }, 240_000);

  it('a listed repeat: every stamp\'s place as a set\'s copies are, a name of its own though its group is another\'s too', () => {
    const tpl = [{ corners: [[0, 0, 0], [1, 0, 0], [1, 1, 0]], fill: '#808080' }];
    const reps = [
      { group: 'city:window', template: tpl, transforms: [{ pos: [1, 2, 3] }, { pos: [4, 5, 6], rotZ: Math.PI / 2, scale: 2 }] },
      { group: 'city:lamp', template: tpl, transforms: [{ pos: [0, 0, 0] }] },
      { group: 'city:window', template: tpl, transforms: [{ pos: [7, 8, 9] }, { pos: [7, 8, 12] }, { pos: [7, 8, 15] }] },
    ];
    const L = listedRepeats(reps);
    expect(L.map((x) => [x.name, x.of, x.transforms.length])).toEqual([['city:window:set0', 0, 2], ['city:window:set1', 2, 3]]);
    expect(L[0].transforms[0]).toEqual({ translation: [1, 2, 3], rotation: [0, 0, 0, 1], scale: [1, 1, 1] });
    const q = L[0].transforms[1];
    expect(q.translation).toEqual([4, 5, 6]);
    expect(q.rotation[2]).toBeCloseTo(Math.SQRT1_2, 6);
    expect(q.rotation[3]).toBeCloseTo(Math.SQRT1_2, 6);
    expect(q.scale).toEqual([2, 2, 2]);
    expect(listedRepeats(null)).toEqual([]);
    // (and the pack's list carries them after the sets, the record naming each)
    const C = copyList({ copies: 'list', listed: [], instances: [], repeated: L.map(({ name, transforms }) => ({ name, transforms })) }, 'copies.bin');
    expect(C.record.sets).toEqual([{ name: 'city:window:set0', at: 0, n: 2 }, { name: 'city:window:set1', at: 2, n: 3 }]);
    expect(C.data.length).toBe(5 * 10 * 4);
    expect(C.data.readFloatLE((4 * 10 + 2) * 4)).toBe(15);
    expect(copyList({ instances: [] }, 'copies.bin')).toBeNull();
  });

  it('a night of a cube\'s own says its key is a moon, and the record names the groups that are a night\'s lights', async () => {
    const cube = (c, more = {}) => ({ kind: 'geocube', cube: c, ...more });
    expect(['city-night', 'gothic-night', 'valley-morning', 'island-noon'].map((c) => geocubeMoonlitOf(cube(c)))).toEqual([true, true, false, false]);
    expect(geocubeMoonlitOf(cube('city-night', { show: 'room' }))).toBe(false);
    expect(geocubeMoonlitOf({ kind: 'stage' })).toBe(false);
    // (the level's record: no hour written, the key said; a written hour says for itself)
    const env = async (m) => (await resolveHandoff({ ref: 'sk_n', title: 'n', manifest: m }, { what: 'level' })).level.environment;
    const own = await env({ kind: 'geocube', cube: 'gothic-night', show: 'trail', seed: 1 });
    expect(own.hour).toBeUndefined();
    expect(own.key).toBe('moon');
    const day = await env({ kind: 'geocube', cube: 'island-noon', show: 'trail', seed: 1 });
    expect(day.key).toBeUndefined();
    const set = await env({ kind: 'geocube', cube: 'gothic-night', show: 'trail', seed: 1, hour: 12 });
    expect(set.hour).toBe(12);
    expect(set.key).toBeUndefined();
    expect(JSON.parse(handoffJson({ ledger: {}, level: null }, 'v', { materials: {} })).glows).toEqual([...HANDOFF_GLOWS]);
    expect(HANDOFF_GLOWS).toContain(':night-window');
  }, 240_000);

  it('a street\'s lamps leave as lights: one under each lit lens, in the lamp\'s colour, at a strength that lights the ground under it', () => {
    const lens = (x, y, z, fill = '#ffd9a0') => ({ corners: [[x - 0.2, y - 0.2, z], [x + 0.2, y - 0.2, z], [x + 0.2, y + 0.2, z], [x - 0.2, y + 0.2, z]], group: 'geocity:lamp-glow', fill });
    const L = streetLamps([lens(10, 20, 8), { corners: [[0, 0, 0], [1, 0, 0], [1, 1, 0]], group: 'geocity:walk', fill: '#808080' }, lens(30, 40, 4, '#ffffff'), null]);
    expect(L.map((l) => l.name)).toEqual(['form:lamp:street:0', 'form:lamp:street:1']);
    expect(L[0]).toMatchObject({ type: 'point', range: HANDOFF_STREET_LAMP.range });
    expect(L[0].position[0]).toBeCloseTo(10, 4);
    expect(L[0].position[1]).toBeCloseTo(20, 4);
    expect(L[0].position[2]).toBeLessThan(8);
    expect(L[0].position[2]).toBeGreaterThan(7.5);
    expect(L[0].intensity).toBeCloseTo(Math.PI * HANDOFF_STREET_LAMP.level * HANDOFF_STREET_LAMP.reach ** 2, 2);
    expect(Math.max(...L[0].color)).toBe(1);
    expect(L[0].color[2]).toBeLessThan(L[0].color[0]);
    expect(L[1].color).toEqual([1, 1, 1]);
    expect(streetLamps(null)).toEqual([]);
  });

  it('a trail\'s colour is the same at every hour: the hour\'s light is the engine\'s to cast, not the ground\'s to wear', async () => {
    const at = async (hour) => (await resolveHandoff({ ref: 'sk_forest', title: 'forest', manifest: { kind: 'geocube', cube: 'valley-morning', show: 'path', seed: 1, biocube: 'forest', ...(hour === null ? {} : { hour }) } })).payload.form.land.layers;
    const own = await at(null), night = await at(23);
    expect(night.pathBase).toEqual(own.pathBase);
    expect(night.clayBase).toEqual(own.clayBase);
  }, 240_000);

  it('a planned map hands off ONE field, and a zone\'s field is the same land: joined segments are one Landscape', async () => {
    const plan = { size: 3, rows: ['A B'], route: ['A', 'B'], key: { A: { name: 'near' }, B: { name: 'far', rise: 2 } } };
    const map = (more) => ({ ref: 'sk_map', title: 'map', manifest: { kind: 'map', level: { geocube: 'valley-morning', seed: 5, grid: { tile: 24, plan }, ...more } } });
    const W = (await resolveHandoff(map({}), { land: 'field' })).field, B = (await resolveHandoff(map({ zone: 'B' }), { land: 'field' })).field;
    // (both segments' tiles on the one field, on the map's own frame)
    expect([(W.nx - 1) * W.dx, (W.ny - 1) * W.dx]).toEqual([144, 72]);
    expect(B.x0).toBeGreaterThan(W.x0);
    const at = (f, x, y) => f.z0 + (f.heights[Math.round((y - f.y0) / f.dx) * f.nx + Math.round((x - f.x0) / f.dx)] / 65535) * (f.z1 - f.z0);
    let worst = 0;
    for (let y = B.y0 + 4; y < B.y0 + (B.ny - 1) * B.dx - 4; y += 4) for (let x = B.x0 + 4; x < B.x0 + (B.nx - 1) * B.dx - 4; x += 4) worst = Math.max(worst, Math.abs(at(W, x, y) - at(B, x, y)));
    expect(worst).toBeLessThan(0.1);
  }, 240_000);

  it('clouds: false leaves the painted clouds out, and the ledger says so: an engine draws its own sky', async () => {
    const h = await resolveHandoff(MEADOW, { clouds: false }), M = glbJson(h.exported.bytes).materials;
    expect(M.some((m) => /:cumulus-/.test(m.name))).toBe(false);
    expect(M.some((m) => /:blades-/.test(m.name))).toBe(true);
    expect(h.ledger.left.clouds).toBeGreaterThan(0);
    expect(handoffUnrealFiles(h, { look: 'engine' }).find((f) => f.file.endsWith('handoff.json')).data).toContain('"left"');
  }, 240_000);

  // (the full editor, offscreen: the importer makes the level from the Open World template, the land script lays the
  // field on its Landscape as a patch and reads the ground back against the field)
  it.skipIf(!UNREAL)('land: field in Unreal: the Landscape stands at the field\'s heights, in a patch layer of its own; laid again, the patch is kept', async () => {
    const dir = packDir('field'), h = await resolveHandoff(TRAIL, { land: 'field' });
    await writeHandoffUnreal(h, dir, { title: 'trail', look: 'engine' });
    const imp = importer(dir);
    expect(imp.status).toBe(0);
    expect(ERRORS.test(imp.text)).toBe(false);
    expect(imp.text).toContain('from /Engine/Maps/Templates/OpenWorld');
    const lay = () => {
      const log = path.join(dir, 'handoff_land.log');
      const r = spawnSync(UNREAL.replace(/-Cmd$/, ''), [path.join(dir, HANDOFF_UPROJECT), '-RenderOffscreen', '-unattended', '-nosplash', '-nosound', `-ExecCmds=py ${path.join(dir, 'mojulo', 'handoff_land.py')}`, `-abslog=${log}`], { encoding: 'utf8', timeout: 900_000 });
      return { status: r.status, text: existsSync(log) ? readFileSync(log, 'utf8') : '', report: existsSync(path.join(dir, 'mojulo', 'land_report.json')) ? JSON.parse(readFileSync(path.join(dir, 'mojulo', 'land_report.json'), 'utf8')) : null };
    };
    const a = lay();
    console.log('[handoff-land]', JSON.stringify(a.report));
    expect(a.report).toBeTruthy();
    expect(a.report.error).toBeUndefined();
    expect(a.report.patch).toBe('made');
    expect(a.report.layers).toContain('LandscapePatchEditLayer');
    expect(a.report.measured.points).toBeGreaterThan(50);
    expect(a.report.measured.missed).toBe(0);
    // (the Landscape's points are the field's: the ground is the field's to a few centimetres; under a cliff's face,
    // where the field steps from the ground at its foot to the ground at its top, by as much as the step)
    expect(a.report.measured.median_m).toBeLessThan(0.1);
    expect(a.report.measured.p90_m).toBeLessThan(0.5);
    const b = lay();
    expect(b.report.error).toBeUndefined();
    expect(b.report.patch).toBe('kept');
    expect(b.report.measured.median_m).toBeLessThan(0.1);
  }, 3_600_000);
});
