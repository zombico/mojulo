import {ringSlots} from '../polygonizer/body-relational-resample.js';

// A longitudinal last for the realistic wardrobe's single monk shoe.
// Millimetres at reference size, from heel to toe. Columns are distance,
// half width, crown height, outsole lift and lateral shift.
const last=[
  [-74,5,57,13,0],[-72,17,76,13,0],[-67,30,87,13,0],[-58,41,94,13,0],
  [-44,49,99,13,0],[-25,53,100,13,0],[-5,54,101,13,0],[10,53,103,13,0],
  [23,52,104,12,1],[34,52,103,9,2],[47,53,99,5,3],[62,56,93,1,3],
  [76,59,86,0,3],[91,60,77,0,2],[108,60,69,0,1],[124,59,62,0,0],
  [140,56,58,0,-2],[153,51,55,1,-4],[164,45,53,2,-6],[173,37,50,4,-8],
  [180,27,46,6,-9],[185,16,41,8,-9],[187,5,34,9,-9]
];
const power=(v,p)=>Math.sign(v)*Math.abs(v)**p;
const mean=ps=>[0,1,2].map(k=>ps.reduce((s,v)=>s+v[k],0)/ps.length);
const points=p=>p.stations.flatMap(s=>Object.values(s.points));

function makeShoe(recipe,side) {
  const foot='foot'+side,toes='toes'+side,sign=side==='R'?1:-1;
  const upper=recipe.parts['shoes_'+foot],tip=recipe.parts['shoes_'+toes];
  const sole=recipe.parts['shoesSole_'+foot],ankle=recipe.rig?.joints['ankle'+side]?.at;
  if(!upper?.bind || upper.stations.length<4 || !tip || !sole || !ankle || !recipe.rig.joints['toeBase'+side]?.at || !recipe.parts['shoesBuckle0_'+foot]) return null;
  const ps=[...points(upper),...points(tip)];
  const low=k=>Math.min(...ps.map(p=>p[k])),high=k=>Math.max(...ps.map(p=>p[k]));
  const floor=Math.min(...points(sole).map(p=>p[2]));
  const length=(high(1)-low(1))/247,width=(high(0)-low(0))/120,height=(high(2)-floor)/103;
  const origin=low(1)+73*length;
  const parts={};
  // Every layer bends at the same anatomical toe line, including trim.
  const pivot=recipe.rig.joints['toeBase'+side].at[1];
  function loft(name,group,rings) {
    const slots=ringSlots(rings[0].length),blend={};
    function vertex(key,[x,y,z]) {
      const p=[ankle[0]+x*width,origin+y*length,floor+z*height];
      const t=Math.max(0,Math.min(1,(p[1]-pivot)/(64*length)+.5));
      if(t>0) blend[key]=t===1?{[toes]:1}:{[foot]:1-t,[toes]:t};
      return p.map(v=>Math.round(v*1e6)/1e6);
    }
    const stations=rings.map((ring,i)=>{
      const id='stLast'+i;
      return {id,u:i/(rings.length-1),points:Object.fromEntries(slots.map((s,j)=>[s,vertex(id+'.'+s,ring[j])]))};
    });
    parts[name+'_'+foot]={layer:1,closure:'closed',group,slots,stations,bind:{bone:foot,blend},
      caps:{back:vertex('back',mean(rings[0])),tip:vertex('tip',mean(rings.at(-1)))}};
  }
  const ring=(n,fn)=>Array.from({length:n},(_,j)=>fn(2*Math.PI*j/n));
  function leather([y,w,top,lift,shift],extra=0) {
    return ring(32,a=>{
      const c=Math.cos(a),s=Math.sin(a),base=lift+7;
      const z=c>=0?base+(top-base)*(.28+.72*power(c,.83)):base+(top-base)*.28*(1+power(c,.46));
      return [sign*shift+(w+extra)*power(s,.71)*(1-.12*Math.max(0,c)),y,z+extra*c];
    });
  }
  // Keep the opening attached to the moving ankle with the original
  // collar weights. A raised rolled edge finishes the leather.
  const slots=upper.slots,blend={};
  const collar=[[0,.99,1],[0,1.05,1],[0,1.075,-2],[1,1.03,-1],[2,.98,-3],[3,.89,-6]].map(([i,k,dz],j)=>{
    const row=upper.stations[i],center=mean(Object.values(row.points)),id='stLast'+j;
    const points=Object.fromEntries(slots.map(s=>{
      const w=upper.bind.blend?.[row.id+'.'+s];
      if(w) blend[id+'.'+s]=w;
      const [x,y,z]=row.points[s];
      return [s,[center[0]+(x-center[0])*k,center[1]+(y-center[1])*k,z+dz*height]];
    }));
    return {id,u:j/5,points};
  });
  const center=row=>mean(Object.values(row.points));
  parts['shoesCollar_'+foot]={layer:1,closure:'closed',group:upper.group,slots,stations:collar,
    caps:{back:center(collar[0]),tip:center(collar.at(-1))},bind:{bone:foot,blend}};
  loft('shoes',upper.group,last.map(row=>leather(row)));
  const slab=(y,w,x,lo,hi)=>ring(16,a=>[x+w*power(Math.sin(a),.17),y,lo+(hi-lo)*(.5+.5*power(Math.cos(a),.34))]);
  loft('shoesSole','Sole',last.map(([y,w,,lift,x])=>slab(y,w+2,sign*x,lift,lift+8)));
  loft('shoesWelt','Strap',last.map(([y,w,,lift,x])=>slab(y+y*.006,w+3,sign*x,lift+7,lift+11)));
  loft('shoesHeel','Sole',last.slice(0,8).map(([y,w])=>slab(y+1,w-3,0,0,14)));
  loft('shoesCap','Shoes',last.slice(15).map(row=>leather(row,1.5).map(([x,y,z])=>[x,y+1,z])));
  loft('shoesStrap0','Strap',last.slice(9,12).map(row=>leather(row,2.4)));
  // Hollow rectangular frame and tongue on the outside of the strap.
  function bar(key,y1,y2,z1,z2) {
    loft('shoesBuckle'+key,'Brass',[y1,y2].map(y=>slab(y,2,sign*(56+(y-45)*.13),z1,z2).map(([x,v,z])=>[x-sign*(z-48)*.22,v,z])));
  }
  bar('Top',34,59,66,69);bar('Base',34,59,46,49);
  bar('Back',34,37,48,67);bar('Front',56,59,48,67);bar('Pin',35,52,56,58);
  return parts;
}

export function fitDressShoes(recipe) {
  const right=makeShoe(recipe,'R'),left=makeShoe(recipe,'L');
  if(!right || !left) return recipe;
  const parts={...recipe.parts};
  for(const side of ['R','L']) for(const name of ['shoes_toes','shoesSole_toes','shoesBuckle0_foot']) delete parts[name+side];
  const dials={...recipe.dials};
  for(const [key,dial] of Object.entries(dials)) {
    if(!dial.parts?.includes('shoes_footR')) continue;
    const kept=dial.parts.filter(name=>parts[name]);
    // The body's station numbers include local exclusions (e.g. st6).
    // Give the entire last its own uniform stance weights.
    const blend={...dial.blend};
    for(let i=0;i<last.length;i++) blend['stLast'+i]=1;
    dials[key]={...dial,blend,parts:[...new Set([...kept,...Object.keys(right),...Object.keys(left)])]};
  }
  return {...recipe,dials,parts:{...parts,...right,...left}};
}
