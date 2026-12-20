import {load,designs} from './prepare15.mjs';
import {digest} from './trials.mjs';
import assert from 'node:assert/strict';

export function inspect(replayPatch,patch){
  const h=replayPatch(patch),last=h.frames.at(-1);
  const {failed,area,moment,capacity}=h.loads[1];
  const absent=f=>!f.available||f.person?.support!=='ledge';
  return {pass:h.frames.length===181&&h.frames.every(f=>!absent(f)),failed,area,moment,capacity,
    loss:h.frames.find(absent)?.tick??null,landing:last.landing,gap:last.gap,finalStanding:last.standing,
    supportedFrames:h.frames.filter(f=>!absent(f)).length,trace:digest(h)};
}

export function boundary(test,lo,hi){
  assert.ok(!test(lo)&&test(hi));
  while(hi-lo>1){
    const m=Math.floor((lo+hi)/2);
    if(test(m)) hi=m; else lo=m;
  }
  return hi;
}
export function adjacent(x,step) {
  const view=new DataView(new ArrayBuffer(8));
  view.setFloat64(0,x);
  view.setBigUint64(0,view.getBigUint64(0)+BigInt(step));
  return view.getFloat64(0);
}

export async function audit(root) {
  const {create,replayPatch}=await load(root),cases={};
  for(const [name,design] of Object.entries(designs)) {
    const scene=create(design),{patch}=scene;
    const probe=(edits={})=>inspect(replayPatch,{...patch,...edits});
    const test=jointPa=>probe({jointPa}).pass;
    const before=probe(),joint=before.pass?patch.jointPa:boundary(test,patch.jointPa,500000);
    const info=cases[name]={design,scene:digest(scene),roads:digest(scene.approaches),terrain:digest(patch.heights),
      before,joint,after:probe({jointPa:joint}),empty:replayPatch({...patch,kg:0}).frames.at(-1).available,
      at85:probe({kg:85}).pass,plusOneKg:probe({jointPa:joint,kg:patch.kg+1}).pass};
    if(!before.pass){
      const literal=Math.round(before.moment*80*10)/10;
      let floating=literal;
      while(!test(floating)) floating=adjacent(floating,1);
      assert.ok(!test(adjacent(floating,-1))&&!test(joint-1));
      Object.assign(info,{literal,literalPass:test(literal),floating,preceding:probe({jointPa:joint-1})});
    }
    assert.equal(digest(scene),info.scene);
  }
  const sweep=[];
  for(let mm=706;mm<=724;mm++){
    const {patch}=create([103,305000,mm/1000]);
    const {area,pass,gap}=inspect(replayPatch,patch);
    sweep.push({mm,area,pass,gap,highest:Math.max(...patch.heights)});
  }
  return {cases,sweep};
}
