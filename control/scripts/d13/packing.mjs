import {readFileSync} from 'node:fs'
const get=f=>readFileSync(new URL(f,import.meta.url),'utf8')
export function materialHouse(viewer){
 function before(k,v){if(!viewer.includes(k))throw Error(k);viewer=viewer.replace(k,()=>v+'\n'+k)}
 viewer=viewer.replace('SC.moatZ ?? floorHeight()', 'SC.moatZ ?? SC.reflectionHeight')
 viewer=viewer.replace('var c = skyAt(u, d);',()=> 'var c = skyAt(u, d);'+get('sky.wgsl'))
 const shader=get('memory.wgsl')
 before('@group(0) @binding(20) var mirror:',shader+'\n'+get('materials.wgsl')+'\nfn nearestLightD(p:vec3f)->vec3f{let a=array('+ '${SC.apertures.map(v=>`vec3f(${v.join(",")})`).join(",")}' +'); var best=a[0];for(var i=1u;i<${SC.apertures.length}u;i++){if(distance(p,a[i])<distance(p,best)){best=a[i];}}return best;}')
 viewer=viewer.replace('@location(5) @interpolate(flat) fd: vec2f };','@location(5) @interpolate(flat) fd: vec2f, @location(6) @interpolate(flat) triD:u32 };')
 viewer=viewer.replace('@vertex fn meshV(', '@vertex fn meshV(@builtin(vertex_index) vi:u32, ').replace('o.n = turn(I.q, n.xyz / I.s.xyz);','o.triD=vi/3u; o.n = turn(I.q, n.xyz / I.s.xyz);')
 before('const meshL0 = device.createBindGroupLayout',`const materialBuffer=buffer(new Float32Array(await (await packAsset(BASE+'material.bin')).arrayBuffer()),GPUBufferUsage.STORAGE)
 const snapshotsD=new Uint32Array(await (await packAsset(BASE+'stores.bin')).arrayBuffer())
 const stateWordsD=new Uint32Array(256+snapshotsD.length);stateWordsD.set(SC.d08.directory.flat(),4);stateWordsD.set(snapshotsD,256)
 const rainBuffer=buffer(stateWordsD,GPUBufferUsage.STORAGE)
 let hideRoof=true,hideUpper=true,hideSource=false;`)
 viewer=viewer.replace('const meshL0 = device.createBindGroupLayout({ entries: [','$&{binding:30,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:29,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},')
 before('{ binding: 20, resource: reflection.createView() }','{binding:30,resource:B(materialBuffer)},{binding:29,resource:B(rainBuffer)},')
 before('if(!districtVisible(d))continue;',`const groupD=SC.materials[d.material].name;if((hideRoof||hideUpper)&&groupD==='roof'||hideUpper&&groupD==='upper'||hideSource&&groupD==='source'||!hideSource&&groupD==='landing')continue;`)
 viewer=viewer.replace('let G = n;',()=> 'let G = n;\n'+get('style.wgsl'))
 viewer=viewer.replace('0.85, stone && !detail);','$& rough=select(mix(rough,.17,wetD07),finishD.rough,finished);')
 before('var litColour = a * diffuse',`if(finished){diffuse*=finishD.occlusion;}`)
 before('return vec4f(shown(hazed(u, litColour, v.world)).rgb, mat.t.x * tx.a * va);',`
 if(finished){
  let viewD=normalize(u.eye.xyz-v.world);
  let rayD=reflect(-viewD,n);
  let rimD=pow(1.-clamp(dot(viewD,n),0.,1.),4.);
  litColour+=skyAt(u,vec3f(rayD.xy,abs(rayD.z)))*finishD.occlusion*(wetD07*wetD07*(.051+.40*rimD)+.056*finishD.metal);
 }
 ${get('light.wgsl')}
 if(stateD[1]==4u){return vec4f(vec3f(finishD.occlusion),1.);}
 if(stateD[1]==1u||stateD[1]==2u){
  let accessD=stateD[1]==2u;
  let amount=select(wetD07,sampleD.y,accessD);
  let dryCol=vec3f(.048,.068,.094)+litColour*.34;
  let wetCol=select(vec3f(.04,.83,.91),vec3f(1.,.58,.11),accessD);
  return vec4f(mix(dryCol,wetCol,amount)*(.84+.16*abs(n.z)),1.);
 }`)
 viewer=viewer.replace('const readback=(SC.performance || SC.aisleRig) &&','const readback=')
 before('function frame(now) {','const rainWGSL='+JSON.stringify(shader)+';\n'+get('ui.js'))
 return viewer
}
