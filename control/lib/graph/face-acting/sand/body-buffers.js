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
  Object.assign(paint,{map:pack(map),page,pageH});
}
return {...paint,pos:pack(new Float32Array(pos)),indices:pack(new Uint32Array(indices)),colors:pack(new (dermis?Float32Array:Uint8Array)(colors)),weights:pack(new Float32Array(weights)),joints:pack(new Uint16Array(joints))};
}
