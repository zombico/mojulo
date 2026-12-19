import {deflateSync} from 'node:zlib';
const pack=a=>deflateSync(Buffer.from(a.buffer)).toString('base64');

// Geometry, skin weights and clothing are independent of the performance.
export function bodyBuffers(mesh,recipe,skin,options){
  const dermis=options?.dermis;
  const indices=[],colors=[],used=new Map(),pos=[],weights=[],joints=[];
  for(let j=0;j<mesh.faces.length;j++){
   const face=mesh.faces[j],part=mesh.provenance[face[0]].part;
   const b=recipe.parts[part].bind, bone=typeof b==='string'?b:b?.bone;
   const group=mesh.groups[j];
   // This cast stores its old facial features as unbound details.
   if(!bone||bone==='head'||bone==='jaw')continue;
   const hex=(options && recipe.palette[group])||(recipe.parts.topRib_neck&&group==='Trim'?'#34565c':null)||({Skin:"#c08a71",Top:"#3a656b",TopFold:"#32565e",Bottom:"#353843"})[group]||recipe.palette[group]||recipe.parts[part].tint||'#999999';
   for(const [corner,i] of face.entries()){
     const uv=group==='Skin' && dermis && dermis.chart.where[i] ? dermis.uv.corners.subarray(j*6+corner*2,j*6+corner*2+2):null;
     const key=i+'/'+hex+(uv?'/'+uv.join(','):'');
     if(!used.has(key)){
       used.set(key,used.size);
       const [x,y,z]=mesh.vertices[i];
       // Keep the high crew collar below the portrait jaw on this study's outfit.
       const drop=recipe.parts.topRib_neck&&(part==='top_body'||part==='topRib_neck') ? .52*Math.max(0,z-recipe.rig.joints.neckHub.at[2]) : 0;
       pos.push(x,y,z-drop);weights.push(...skin.weights[i]);joints.push(...skin.joints[i]);
       if(uv){
         // Negative R marks skin. The other two channels hold the chart address.
         colors.push(-1,uv[0],1-uv[1]);
       }else{
         const c=parseInt(hex.slice(1),16);
         colors.push(c>>16,c>>8&255,c&255);
       }
     }
     indices.push(used.get(key));
   }
}
// The original jaw owns the last neck rings. When replacing that jaw,
 // continue the neck into the fitted skull in the neck bone's rest frame.
 const neck=recipe.rig.bones.findIndex(b=>b.id==='neck');
 const base=recipe.rig.joints.headBase?.at;
 if(dermis && neck>=0 && base){
   const start=pos.length/3,cols=64;
   const rings=[[-108,64,61,-6],[-80,58,57,-6],[-54,52,52,-4],
     [-30,49,49,-4],[-8,48,48,-6],[16,50,51,-8],[42,52,52,-8]];
   for(const [row,[z,rx,ry,dy]] of rings.entries()){
     for(let j=0;j<cols;j++){
       const a=2*Math.PI*j/cols;
       const tendon=1+.035*Math.cos(4*a+z*.015);
       pos.push(base[0]+rx*Math.sin(a)*tendon*.001,base[1]+(ry*Math.cos(a)*tendon+dy)*.001,base[2]+z*.001);
       weights.push(1,0,0,0);joints.push(neck,0,0,0);
       colors.push(-2,0,0);
       if(row){
         const k=start+row*cols+j,l=start+row*cols+(j+1)%cols;
         indices.push(k-cols,k,l,l,l-cols,k-cols);
       }
     }
   }
 }
const paint={};
if(dermis){
  const {albedo,page,pageH}=dermis.maps;
  const map=new Uint8Array(page*pageH);
  const hist=new Uint32Array(256);
  for(let i=0;i<map.length;i++){
    const v=albedo[4*i+1];
    if(v>10 && v<255)hist[v]++;
    map[i]=v;
  }
  const mode=hist.indexOf(Math.max(...hist))||160;
  for(let i=0;i<map.length;i++)map[i]=Math.round(128*Math.min(1.2,Math.max(.65,map[i]/mode)));
  // Uncharted seam corners reference the white tile.
  for(let i=0;i<map.length;i++)if(albedo[4*i+1]===255)map[i]=128;
  Object.assign(paint,{map:pack(map),rough:pack(dermis.maps.roughness),page,pageH});
}
return {...paint,pos:pack(new Float32Array(pos)),indices:pack(new Uint32Array(indices)),colors:pack(new (dermis?Float32Array:Uint8Array)(colors)),weights:pack(new Float32Array(weights)),joints:pack(new Uint16Array(joints))};
}
