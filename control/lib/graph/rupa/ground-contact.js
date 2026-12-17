// A local contact patch in metres. Compliance is a game tuning in metres
// per reference landing, independent of the fracture energy used for digging.
import {buildSandBed,SOFT_GROUNDS} from '../materials/soft-ground.js';
import {flow,fluidVolume} from './fluid.js';

export const contactTypes=['earth','clay','sand','water'];
export function groundContact(kind){
  if(!contactTypes.includes(kind))throw Error('Unknown contact surface');
  const wet=kind==='clay',water=kind==='water';
  const firm={friction:.68,staticFriction:.95,cohesion:.022,viscosity:.65,sink:.005};
  const preset=wet?SOFT_GROUNDS.mud:kind==='sand'?SOFT_GROUNDS['dry-sand']:firm;
  const n=121,cell=.005,depth=.12;
  const bed=buildSandBed({...preset,evenRim:true,cols:n,rows:n,origin:[-.30,-.30],depth,cell});
  const before=bed.mass();
  const z=(x,y)=>bed.heightAt(x,y)-depth;
  const sole=()=>[z(0,-.078),z(0,.044)];
  const size=41,count=size*size;
  let liquid=water?{nx:size,ny:size,cell:.015,h:Array(count).fill(0),rock:Array(count).fill(0),
    origin:[-.3075,-.3075],fluid:{matter:'water',d:Array(count).fill(.045),q:Array(count*4).fill(0)}}:null;
  const initial=water?fluidVolume(liquid):0;
  let dry=false;
  function land(load=1){
    if(!Number.isFinite(load)||load<0||load>2)throw Error('Expected relative impact in [0,2]');
    if(!water && load>0)bed.press({x:0,y:0,heading:Math.PI/2,sink:(dry?firm:preset).sink*load,rim:.045});
    return sole();
  }
  // The immersed part of the sole excludes water. Release it on lift.
  function step(intrusion=0){
    if(!water){bed.step();return;}
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i-20)*.015,y=(j-20)*.015;
      const inside=x*x+(y+.078)**2<=.042**2||(x/.05)**2+((y-.0442)/.0806)**2<=1;
      liquid.h[j*size+i]=inside?Math.max(0,Math.min(.045,intrusion)):0;
    }
    liquid=flow(liquid,{seconds:1/60}).field;
    // Suppress cell-scale ringing in the small closed tank. Exchange equal
    // volumes across each face, never drawing more than a cell contains.
    const {d,q}=liquid.fluid;
    const delta=new Float64Array(count);
    function exchange(i,j){
      const head=liquid.h[i]+d[i]-liquid.h[j]-d[j];
      const share=Math.min(d[i]*.2,Math.max(-d[j]*.2,.105*head));
      delta[i]-=share;delta[j]+=share;
    }
    for(let i=0;i<count;i++){
      if(i%size<size-1)exchange(i,i+1);
      if(i+size<count)exchange(i,i+size);
    }
    for(let i=0;i<count;i++)d[i]+=delta[i];
    for(let i=0;i<q.length;i++)q[i]*=.976;
  }
  function dryOut(){if(wet){dry=true;bed.tune(firm);}}
  return {bed,z,sole,land,step,dryOut,get liquid(){return liquid;},
    conserved:()=>bed.mass()===before&&(!water||Math.abs(fluidVolume(liquid)-initial)<1e-10)};
}
