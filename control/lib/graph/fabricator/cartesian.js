// Linear measurements in mm. Joint angles in radians. The pickup adapter
// uses measured left/right displacements so tracking error remains visible.
import {fabricationPlan} from './plan.js';

import {assembly} from './assembly-motion.js';
export {assembly,pose} from './assembly-motion.js';

export function cartesianDrive({teeth=40,module=1,travel=25,lead=8,pulleyTeeth=20,beltPitch=2}={}){
  if(![teeth,module,travel,lead,pulleyTeeth,beltPitch].every(n=>Number.isFinite(n)&&n>0)
      ||!Number.isSafeInteger(teeth)||teeth<18||teeth%2||!Number.isSafeInteger(pulleyTeeth))
    throw Error('Invalid transmission dimensions');
  const plan=fabricationPlan({host:'printed',tags:['print-only'],needs:[{
    id:'drive',function:'transmit',tags:['twin-rack'],axes:'linear',pinionTeeth:teeth,
    module,rackTeeth:20,rackHeight:8,face:6,bore:6.6,backlash:.24}]});
  if(plan.needs[0]?.strategy!=='twin-rack')throw Error('Twin rack hardware unavailable');
  const nodes=[];
  const add=(id,parent,part,joint='fixed',axis,input,scale,offset=0)=>
    nodes.push({id,parent,part,joint,axis,input,scale,offset});
  add('frame',null,'T-slot frame');
  add('xDrive','frame','NEMA 17');
  add('pulley','xDrive','GT2','rotary','z','x',2*Math.PI/(beltPitch*pulleyTeeth));
  add('carriage','frame','linear carriage','linear','x','x',1);
  add('zDrive','carriage','NEMA 17');
  add('screw','zDrive','lead screw','rotary','z','z',-2*Math.PI/lead);
  add('head','carriage','linear carriage','linear','z','z',1);
  add('servo','head','jaw drive');
  add('pinion','servo','spur-gear','rotary','z','rack',2/(module*teeth));
  for(const [side,s] of [['left',-1],['right',1]]){
    add(side+'Rack','head','rack','linear','x','rack',-s);
    add(side+'Finger',side+'Rack','pad carrier','linear','x',side+'Error',s,s*(11+travel/2));
  }
  return {nodes:assembly(nodes),travel,teeth,module,lead,pulleyTeeth,beltPitch,plan};
}

// Width classes are provided by the job. No vision sensor is assumed.
export function sorter({pickup,home,bins,items}){
  const reach=x=>Number.isFinite(x)&&Math.abs(x)<=100;
  if(!reach(pickup)||!reach(home)||!Array.isArray(bins)||!bins.length||!Array.isArray(items)||!items.length)
    throw Error('Invalid stations or travel');
  const drive=cartesianDrive(),walls=[],used=new Set();
  const wall=(at,size)=>walls.push({at,size});
  const unique=rows=>rows.every(b=>typeof b.id==='string'&&b.id.length)&&new Set(rows.map(b=>b.id)).size===rows.length;
  if(!unique(bins)||!unique(items))throw Error('Missing or duplicate ID');
  const classes=[...bins].sort((a,b)=>a.maxWidth-b.maxWidth);
  for(const [i,b] of classes.entries()){
    if(!reach(b.x)||Math.abs(b.x-pickup)<74||classes.slice(0,i).some(a=>Math.abs(a.x-b.x)<58)
      ||!Number.isFinite(b.maxWidth)||b.maxWidth<=10||b.maxWidth>48||b.maxWidth===classes[i-1]?.maxWidth)
      throw Error('Invalid bin clearance, class or reach');
    for(const s of [-1,1]){
      wall([b.x+s*28,0,8],[2,54,16]);
      wall([b.x,s*28,8],[58,2,16]);
    }
  }
  const cycles=items.map(({id,size,grams})=>{
    if(!Array.isArray(size)||size.length!==3||![...size,grams].every(n=>Number.isFinite(n)&&n>0)
      ||size[0]<16||size[1]>48||size[2]<23||size[2]>50||grams>100)
      throw Error('Item outside sorting study envelope');
    const bin=classes.find(b=>size[0]<=b.maxWidth);
    if(!bin||used.has(bin.id))throw Error('Unroutable item or occupied bin');
    used.add(bin.id);
    const route=[['align',pickup,175],['descend',pickup,77],['close',pickup,77],['lift',pickup,155],
      ['transfer',bin.x,155],['lower',bin.x,112],['release',bin.x,112],['retract',bin.x,175],['return',home,175]];
    return {id,size,grams,bin:bin.id,target:bin.x,route};
  });
  return {version:1,units:'mm',drive,home,pickup,bins,cycles,walls,
    notice:'Simulation proposal only. Validate loads, clearance, grip and hardware independently.'};
}
