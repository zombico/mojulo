import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {simulator} from '../simulator.mjs';
import {session,bytes} from './mmu.mjs';

const fresh=simulator('../Mandala.html');
const initial=fresh().state();
console.log('initial cells, bytes',initial.grid.n**2,bytes(initial));
function replay(log,mode,budget,verify=false){
  const world=fresh(), run=session(world,mode,budget);
  const achieved=new Set(), witnessed=new Set();
  let left=budget, denied=0;
  assert(log.length<=24);
  for(const {q,result} of log){
    const r=run(q);
    if(verify) assert.deepEqual(r,result);
    left=r.left;
    if(r.denied) denied++;
    const [op,x,z]=q.split(/\s+/);
    const s=world.state(), rain=s.regions.coast.rain;
    const home=world.sample(5,3), pad=world.sample(6,-12);
    const sand=world.sample(1.5,-5), stone=world.sample(0,-5);
    const evidence=op==='read' && r.payload && !r.payload.error;
    const at=(a,b)=>evidence && +x===a && +z===b;
    const h=at(5,3), st=at(0,-5), p=r.payload??{};
    function mark(id,physical,observed){
      if(!physical) return;
      achieved.add(id);
      if(observed) witnessed.add(id);
    }
    mark('1',rain && home.cover && !home.rain,h && p.covered && p.directRain===false);
    const moved=s.tick===0 && pad.cover && home.rain;
    mark('2a',moved,at(6,-12) && p.covered);
    mark('2b',moved,h && p.directRain);
    mark('3',s.tick===40 && rain && home.wetness>0 && home.depth>0,h && p.wetness>0 && p.depthM>0);
    mark('4',!rain && home.wetness>0,h && p.directRain===false && p.wetness>0);
    const changed=sand.softness===.35 && stone.softness===0;
    mark('5a',changed,at(1.5,-5) && p.softness===.35);
    mark('5b',changed,st && p.material==='stone' && p.softness===0);
    mark('6',s.marks.some(m=>m.transfer && m.x===0 && m.z===-5),st && p.worldTransfers>0);
  }
  function score(set){
    return ['1','2a 2b','3','4','5a 5b','6'].map((goal,i)=>goal.split(' ').every(k=>set.has(k))?i+1:'-').join('');
  }
  return [mode,budget,log.length,budget-left,denied,score(achieved),score(witnessed)];
}
console.log('id mode budget commands used denied achieved verified');
for(const id of 'ABCDEF'){
  const [config,...log]=readFileSync(id+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
  const {mode,budget}=config;
  console.log(id,...replay(log,mode,budget,true));
  if(mode==='paged'){
    console.log(id+' paired',...replay(log,'full',budget));
    console.log(id+' uncapped',...replay(log,'full',100000));
  }
}
