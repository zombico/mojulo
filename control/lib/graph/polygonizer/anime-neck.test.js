import { describe, expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { bindLayered, validateRig } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';
import { cervicalSplit } from './figure-vajra.js';
import { resolveWorldScene } from '../worlds/world-scene.js';
import { facesToGlb } from '../scene/scene-gltf.js';

const spec = cast => ({cast,head:'anime',animeStyle:'modern-anime',
  look:cast==='male'?'lead':'heroine',hair:'short',outfit:{type:'outfit',style:'casual',laws:20}});
const build = hero => expandLayeredManifest({kind:'layered',hero:heroRecord(hero)});

describe('anime neck fit',()=>{
  it('leaves existing records alone and rejects incompatible frames',()=>{
    expect(heroRecord({...spec('male'),animeNeck:false})).toEqual(heroRecord(spec('male')));
    for(const change of [{head:'landmark'},{laws:21},{core:'streamlined'},{animeNeck:'yes'}])
      expect(validateHeroSpec({...spec('female'),animeNeck:true,...change}).some(e=>e.startsWith('animeNeck:'))).toBe(true);
  });
  for(const cast of ['female','male']) it('keeps the '+cast+' crew collar on the trunk across bends and axial turns',()=>{
    const original=build(spec(cast)).recipe;
    const hero=build({...spec(cast),animeNeck:true});
    const {recipe}=hero;
    expect(hero.hero.animeNeck).toBe(true);
    expect(recipe.rig).toEqual(original.rig);
    expect(recipe.parts.face.offsets).not.toEqual(original.parts.face.offsets);
    expect(expandLayeredManifest(hero).recipe.parts.neck).toEqual(recipe.parts.neck);
    const mesh=compileLayered(recipe), R=validateRig(recipe.rig), skin=bindLayered(mesh,recipe,R);
    expect(Object.values(auditLayered(mesh)).every(a=>a.pass)).toBe(true);
    expect(mesh.pointIds).toEqual(compileLayered(original).pointIds);
    const ids=['neck/st1.back','neck/st1.sideR','neck/st1.front','topRib_neck/st1.front','top_torso/st4.front'].map(id=>mesh.pointIds.indexOf(id));
    expect(ids.every(i=>i>=0)).toBe(true);
    for(const [pitch,turn,shoulders] of [[40,0,0],[-30,0,0],[10,52,-9],[-6,-52,9]]) {
      const [neck,head]=cervicalSplit({head:{pitch}});
      const at=pose=>poseLayered(mesh,recipe,{shoulders,...pose},{R,skin}).mesh.vertices;
      const ref=at({}), posed=at({neck:{...neck,turn:turn*.34},head:{...head,turn:turn*.66}});
      for(const i of ids) expect(posed[i]).toEqual(ref[i]);
      const crown=mesh.pointIds.indexOf('cranium/st4.front');
      expect(posed[crown]).not.toEqual(ref[crown]);
    }
  },60000);
  it('segments only the requested rig and keeps the crew root on the torso',()=>{
    const input=spec('female');
    const old=build({...input,animeNeck:true});
    const split=build({...input,animeNeck:'segmented'});
    expect(split.hero.animeNeck).toBe('segmented');
    expect(old.recipe.rig.segmentedNeck).toBeUndefined();
    const {recipe}=split, R=validateRig(recipe.rig);
    expect(R.segmentedNeck).toBe(true);
    expect(R.bones.slice(-2).map(b=>b.id)).toEqual(['neckMiddle','neckUpper']);
    expect(R.bones.slice(0,-2).map(b=>b.id)).toEqual(old.recipe.rig.bones.map(b=>b.id));
    const mesh=compileLayered(recipe),skin=bindLayered(mesh,recipe,R);
    const ids=mesh.pointIds.map((id,i)=>id.startsWith('neck/')?i:-1).filter(i=>i>=0);
    for (const name of ['neckMiddle','neckUpper']) {
      expect(ids.some(i=>skin.joints[i].some((j,k)=>j===R.boneIndex[name] && skin.weights[i][k]>0))).toBe(true);
    }
    const at=pose=>poseLayered(mesh,recipe,pose,{R,skin}).mesh.vertices;
    const rest=at({}), lifted=at({neck:{pitch:29,turn:15},head:{pitch:11,turn:20}});
    for(const id of ['neck/st1.back','neck/st1.front','topRib_neck/st1.front','top_torso/st4.front']) {
      const i=mesh.pointIds.indexOf(id);
      expect(i).toBeGreaterThan(-1);
      expect(lifted[i]).toEqual(rest[i]);
    }
  },60000);
  it('preserves the six-slot shoulder pattern on a low-poly figure',()=>{
    const input={...spec('female'),register:'lowpoly',hair:'long',expression:{open:.8}};
    const base=build(input).recipe;
    const {recipe}=build({...input,animeNeck:true});
    expect(recipe.parts.torso).toEqual(base.parts.torso);
    expect(recipe.parts.neck).not.toEqual(base.parts.neck);
    expect(Object.values(auditLayered(compileLayered(recipe))).every(a=>a.pass)).toBe(true);
  },60000);
  it.each([true,'segmented'])('exports a skinned GLB with animeNeck %s',async animeNeck=>{
    const manifest=build({...spec('female'),animeNeck});
    const {payload}=await resolveWorldScene({ref:'neck',title:'Neck',manifest},{});
    const buf=Buffer.from(facesToGlb(payload,{generator:'test',clips:'_all',skinned:true}).bytes);
    const doc=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString('utf8'));
    if(animeNeck==='segmented') expect(doc.skins[0].joints.map(i=>doc.nodes[i].name).join(' ')).toContain('neckUpper');
    expect(doc.skins.length).toBeGreaterThan(0);
    expect(doc.animations.length).toBeGreaterThan(0);
    expect(doc.meshes.some(m=>m.primitives.some(p=>p.attributes.WEIGHTS_0!==undefined))).toBe(true);
  },90000);
});
