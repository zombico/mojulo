import {pathToFileURL} from 'node:url';
import {digest} from './trials.mjs';
import assert from 'node:assert/strict';

// Load only the pinned Earth sources, with their original relative imports.
export async function crossing(root) {
  const load=p=>import(pathToFileURL(root+'/src/earth/crossKit/control/'+p));
  const {readSky}=await load('scripts/sky-crossing/sky.mjs');
  const {fixture,replayPatch}=await load('scripts/sky-crossing/contact.mjs');
  const {initial,assess}=await load('scripts/earth-03/support.mjs');
  const {dig}=await load('lib/graph/rupa/ground.js');
  const {sites}=readSky(root+'/sky');
  const frozen=digest(sites);
  return (site,datum,cut,kg,kPa,dip=0,capture)=>{
    const s=sites['s02g-'+site],frame=s.frame;
    const prior=digest(s.roads);
    const f=initial();
    const elevation=datum-dip*(frame.originSky[2]-42);
    const rock=Math.max(0,Math.min(1,frame.originLocal[2]+frame.metresPerUnit*(elevation-frame.originSky[1])));
    f.rock.fill(rock);
    const {field,bank}=cut?dig(f,{at:[.5,.6],radius:1,depth:2.1}):{field:f,bank:0};
    const jointPa=kPa*1000;
    const h=replayPatch({profile:fixture.id,kg,jointPa,heights:field.h});
    assert.ok(Math.abs(bank-h.removed)<1e-9);
    assert.equal(digest(sites),frozen);
    assert.equal(digest(s.roads),prior);
    const {area,moment,capacity,failed}=h.loads[1],last=h.frames.at(-1);
    const proof=assess(field,{occupant:85,bond:jointPa});
    if(capture) capture(h);
    return {road:prior,field:digest(field.h),rock,removed:bank,area,moment,capacity,failed,
      held:last.available,proof85:!proof.failed,drop:last.gap,landing:last.landing,
      firstLost:h.frames.find(x=>!x.available)?.tick??null,
      firstMotion:h.frames.find(x=>x.gap>0)?.tick??null,trace:digest(h)};
  };
}
