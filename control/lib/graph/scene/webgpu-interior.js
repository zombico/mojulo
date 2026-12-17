// Furniture is assembled in plan feet. Fit the study surfaces in each seat's
// own frame, then emit geometry, lamps and camera positions in metres together.
import { levelAddress } from './scene-gltf-level.js';
import { cushions, softGoods } from '../../../scripts/webgpu-geocube/lounge-shapes.mjs';
import { styleCard } from '../interior/skin.js';
import { colourHex } from '../interior/palette.js';
import { patternTile } from '../finishes/patterns.js';
import { fabricTile, resolveFabricTexture } from '../construction/fabric.js';

const linear = hex => (hex || '#ffffff').slice(1).match(/../g).map(s => (parseInt(s,16)/255)**2.2);
function bounds(faces) {
  const lo = [Infinity,Infinity,Infinity], hi = lo.map(x=>-x);
  for (const f of faces) for (const p of f.corners) for (let i=0;i<3;i++) {
    lo[i]=Math.min(lo[i],p[i]); hi[i]=Math.max(hi[i],p[i]);
  }
  return {lo,hi, center:lo.map((v,i)=>(v+hi[i])/2)};
}

export function prepareInterior(source, manifest) {
  const ft=source.metersPerUnit;
  const floor=source.faces.find(f=>f.group==='floor:skin');
  if (!floor || ft!==0.3048 || source.repeats?.length || source.lights?.length) return null;
  const scale=p=>p.map(v=>v*ft);
  const card=styleCard(manifest.style,manifest.house,manifest.palette), palette=card.palette;
  const groups=new Map(), sets=new Map(), lights=[], cameras=[], replaced=new Set();
  const room=bounds([floor]), middle=room.center;
  function set(id,paint,opts={}) {
    if (!sets.has(id)) sets.set(id,{name:'stage:'+id,positions:[],normals:[],uvs:[],color:linear(paint),
      transforms:[{translation:[0,0,0]}],...opts});
    return sets.get(id);
  }
  function triangle(mesh,P,N,uv) {
    const u=P[1].map((v,i)=>v-P[0][i]),v=P[2].map((x,i)=>x-P[0][i]);
    const cross=u.map((_,i)=>u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3]);
    if (Math.hypot(...cross)<1e-9) return;
    const winding=cross.reduce((d,x,i)=>d+x*N[0][i],0);
    for (const j of winding<0?[0,2,1]:[0,1,2]) {
      const [x,y,z]=P[j], [nx,ny,nz]=N[j];
      mesh.positions.push(...scale(P[j])); mesh.normals.push(...N[j]);
      mesh.uvs.push(...(uv?.[j] ?? [(.82*(Math.abs(nx)>Math.abs(ny)?y:x)),.82*(Math.abs(nz)>.6?y:z)]));
    }
  }
  function replace(face,mesh) {
    if (!face.outNormal) return;
    replaced.add(face);
    for(let j=2;j<face.corners.length;j++) {
      const ids=[0,j-1,j];
      triangle(mesh,ids.map(k=>face.corners[k]),ids.map(()=>face.outNormal),face.uv && ids.map(k=>face.uv[k]));
    }
  }
  function lamp(position,color,intensity,range) {
    lights.push({name:'interior-'+lights.length,type:'point',position:scale(position),color,intensity,range});
  }
  let daylight=false;
  for(const f of source.faces) {
    if (f.group) {
      if(!groups.has(f.group)) groups.set(f.group,[]);
      groups.get(f.group).push(f);
    }
    if(f.group==='floor:skin') {
      const base=f.texture && patternTile(f.texture);
      replace(f,set('floor:finish',base?'#ffffff':f.fill,{roughness:.36,...(base?{textures:{base}}:{})}));
    }
    // Place daylight just inside each window plane bordering the active room.
    if(!['night','midnight'].includes(manifest.hour) && f.water && f.fill?.startsWith('rgba') && !f.group) {
      const {center,lo,hi}=bounds([f]);
      if(hi[2]-lo[2]<1 || center.some((v,i)=>i<2 && (v<room.lo[i]-.5||v>room.hi[i]+.5))) continue;
      const axis=hi[0]-lo[0]<hi[1]-lo[1]?0:1;
      center[axis]+=Math.sign(middle[axis]-center[axis])*1.25;
      daylight=true;
      lamp(center,[.81,.91,1],3.6,5);
    }
  }
  for(const [id,faces] of groups) {
    if(id.startsWith('asset:floor-lamp:')) {
      const {center,hi}=bounds(faces),z=hi[2]-.59;
      lamp([center[0],center[1],z],[1,.62,.29],.88,2.35);
      for(const f of faces) if(f.corners.every(p=>p[2]>z-.6))
        replace(f,set('shade','#ffe2ac',{emissive:[1,.62,.22]}));
    }
    if(!/\.(sofa|chair)(-\d+)?$/.test(id)) continue;
    const fabric=faces.filter(f=>f.texture?.startsWith('fabric:'));
    if(!fabric.length) continue;
    const sofa=id.includes('.sofa');
    // The cushion classifier measures heights from the local floor, including upstairs.
    const z0=bounds(faces).lo[2];
    const pieces=cushions(fabric.map(f=>[sofa?3:4,f.corners.map(p=>p.map((x,i)=>+(x-(i===2?z0:0)).toFixed(5))),f]));
    for(const pad of pieces.pads) pad.z+=z0;
    const seat=pieces.pads.find(p=>p.seat), back=pieces.pads.find(p=>!p.seat);
    if(!seat||!back||pieces.pads.length!==2) continue;
    const dx=seat.x-back.x, dy=seat.y-back.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<.3 || Math.min(Math.abs(dx),Math.abs(dy))>.05) continue;
    const fx=Math.abs(dx)>.3?Math.sign(dx):0,fy=fx?0:Math.sign(dy);
    // The sofa template faces +X and the armchair template faces +Y.
    const a=sofa?fx:fy,b=sofa?fy:-fx;
    const rotate=([x,y,z])=>[a*x-b*y,b*x+a*y,z];
    const width=fx?seat.d:seat.w, depth=fx?seat.w:seat.d;
    if(width<1 || depth<1 || width>10 || depth>5) continue;
    const origin=sofa?[9.37,-4.46,1.21]:[0,-9,1.21];
    const place=p=>rotate(p.map((x,i)=>x-origin[i])).map((x,i)=>x+[seat.x,seat.y,seat.z][i]);
    const pads=pieces.pads.map(p=>({...p,x:origin[0]+a*(p.x-seat.x)+b*(p.y-seat.y),
      y:origin[1]-b*(p.x-seat.x)+a*(p.y-seat.y),z:origin[2]+p.z-seat.z,w:a?p.w:p.d,d:a?p.d:p.w}));
    const vertices=[];
    softGoods(vertices,pads,sofa && Math.abs(width-6)<.08 && Math.abs(depth-2.77)<.08);
    const accent=colourHex(palette?.accent ?? 'brass'), ivory=colourHex(palette?.rug ?? 'linen');
    const dye=sofa?colourHex(palette?.upholstery ?? 'emerald'):accent;
    const preset=(sofa?card?.fabric:card?.accentFabric) || card?.fabric || 'linen';
    const tile=fabricTile({preset,warp:'#ebebe8'});
    const base=tile && resolveFabricTexture(tile.key);
    const cloth=k=>set(id+':'+k,k===20?accent:k===21?'#9c9283':k>=22?ivory:dye,
      {fabric:k>=21||preset!=='velvet'?'woven':'velvet',roughness:.84,...(base?{textures:{base}}:{})});
    for(const [, ,f] of pieces.hidden) replaced.add(f);
    for(const f of fabric) if(!replaced.has(f)) replace(f,cloth(3));
    for(let i=0;i<vertices.length;i+=21) {
      const P=[0,7,14].map(j=>place(vertices.slice(i+j,i+j+3)));
      const N=[0,7,14].map(j=>rotate(vertices.slice(i+j+3,i+j+6)));
      triangle(cloth(vertices[i+6]),P,N);
    }
    if(sofa && !cameras.length) {
      for(const [name,eye,target,yfov] of [['lounge',[14.12,-6.33,3.56],[9.38,-4.46,1.96],.842],
        ['velvet',[11.93,-4.92,2.82],[9.14,-6.27,2.14],.56],['throw',[12.4,-3.92,2.85],[9.9,-2.42,1.8],.59]]) {
        if(place(eye).some((v,i)=>i<2&&(v<room.lo[i]||v>room.hi[i]))) continue;
        cameras.push({kind:'camera',name:'camera:'+name,at:scale(place(eye)),look:scale(place(target)),yfov});
      }
    }
  }
  const instances=[...sets.values()].filter(m=>m.positions.length);
  for(const mesh of instances) for(const key of ['positions','normals','uvs']) mesh[key]=Float32Array.from(mesh[key]);
  const faces=source.faces.filter(f=>!replaced.has(f)).map(f=>({...f,corners:f.corners.map(scale)}));
  const views=(source.cameras??[]).map(c=>({...c,worldFraming:{...c.worldFraming,
    cameraPosition:scale(c.worldFraming.cameraPosition),lookAt:scale(c.worldFraming.lookAt)}}));
  const address=levelAddress(source,scale,x=>x*ft);
  return {
    payload:{...source,metersPerUnit:1,faces,lights,cameras:views,...address},
    instances,cameras,
    ambient:daylight?[.46,.49,.55]:[.19,.19,.24],
    daylight,
  };
}
