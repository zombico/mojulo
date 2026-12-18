process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { it, expect, vi, beforeAll, afterAll } from 'vitest';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { forgeMotionHandler, getMotionVocabHandler } from './motion.js';
import { designGameHandler } from './design-game.js';

let output;
beforeAll(async () => {
  output = await mkdtemp(join(tmpdir(), 'mojulo-rehearsal-'));
  vi.stubEnv('MOJULO_OUTCOMES_DIR', output);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  if (output) await rm(output, { recursive: true, force: true });
});

it('keeps rehearsals and direction separate from writes', async () => {
  await expect(designGameHandler({rehearse:{study:'movement'},run:true})).rejects.toThrow(/alone|own/);
  await expect(forgeMotionHandler({direct:{moments:[]},film:{}})).rejects.toThrow(/alone/);
  const a=await forgeMotionHandler({direct:{moments:[{type:'intent'},{type:'release'},{type:'reaction'}]}});
  expect(a.saved).toBe(false);
  expect((await forgeMotionHandler({direct:a.direct})).plan).toEqual(a.plan);
});

it('delivers the detailed schemas with their manuals', async () => {
  for(const [id,key] of Object.entries({cinematography:'intent',dramaturgy:'moments',shoot:'cinema',
    'movement-profiles':'traversal','rehearsal-studio':'study','interactive-explainer':'cuts'})){
    expect((await getMotionVocabHandler({id})).schema.properties).toHaveProperty(key);
  }
});

it('scouts an actor in a live world and commits only on explicit apply', async () => {
  const ref='practice_stage';
  const manifest={kind:'controllable',entities:[{id:'hero',pilotable:true,rule:{type:'walk',speed:2,eye:1.6},
    body:{type:'mesh',shape:'box',size:[.5,.4,1.7]},transform:{pos:[0,0,0],heading:0}}],
    camera:{rule:'follow',target:'hero'},faces:[]};
  SketchRepository.create({ref,title:'Stage',manifest});
  const subject={world_ref:ref};
  const result=await forgeMotionHandler({subject,direct:{intent:'action',subjects:['entity:hero'],seed:91,preview:false}});
  expect(result.saved).toBe(false);
  expect(SketchRepository.getByRef(ref).manifest.shoot).toBeUndefined();
  const review=await designGameHandler({ref,rehearse:{study:'cinematography',direct:result.direct}});
  expect((await stat(review.preview.path)).size).toBeGreaterThan(100);
  expect(review.plan).toEqual(result.plan);
  await forgeMotionHandler(result.apply);
  expect(SketchRepository.getByRef(ref).manifest.shoot.shots).toHaveLength(3);
});
it('renders a stored actor in the practice room without changing its record', async()=>{
  const {heroRecord}=await import('./layered.js');
  const {readFile}=await import('node:fs/promises');
  const {hero}=JSON.parse(await readFile('scripts/spikes/jericho/cast.json','utf8'));
  const ref='sk_practice_actor';
  SketchRepository.create({ref,title:'Practice',manifest:{kind:'layered',hero:heroRecord(hero.mint.spec,{staleScale:true})}});
  const before=SketchRepository.getByRef(ref).manifest;
  const review=await designGameHandler({rehearse:{study:'movement',actor:ref}});
  expect(review.actor).toBe(ref);
  expect(review.rig).toBe('practice proxy');
  expect((await stat(review.path)).size).toBeGreaterThan(10000);
  expect(SketchRepository.getByRef(ref).manifest).toEqual(before);
},90000);

it('rehearses a Temple recipe without sketch writes or campaign mutation', async () => {
  const rehearse={study:'temple',temple:{rail:'ebon-spirits'}};
  const result=await designGameHandler({rehearse});
  expect(result.saved).toBe(false);
  expect(result.report.frames).toBe(124);
  expect((await stat(result.path)).size).toBeGreaterThan(1000);
  await expect(designGameHandler({rehearse,ref:'hero'})).rejects.toThrow(/practice rig/);
  await expect(designGameHandler({rehearse:{study:'temple',temple:{weapon:'unknown'}}})).rejects.toThrow(/Temple/);
  await expect(designGameHandler({rehearse:{study:'movement',temple:{}}})).rejects.toThrow(/Temple/);
});
