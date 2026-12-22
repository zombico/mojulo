export function encode(r,distance=.66){
 const json={asset:{version:'2.0',generator:'Humanji 17 / Ensoul'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Iva',children:[1],mesh:0,skin:0,extras:r.record}],meshes:[],skins:[],animations:[],materials:[{name:'Fired clay',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.86}}],buffers:[],bufferViews:[],accessors:[]}
 let size=0;const pieces=[]
 function access(a,type,bounds=false){
 const n={VEC3:3,VEC4:4,SCALAR:1,MAT4:16}[type],count=a.length/n
 const view=json.bufferViews.push({buffer:0,byteOffset:size,byteLength:a.byteLength})-1
 const data={bufferView:view,type,count,componentType:a instanceof Float32Array?5126:a instanceof Uint16Array?5123:5125}
 if(bounds){
 data.min=Array(n).fill(Infinity);data.max=Array(n).fill(-Infinity)
 a.forEach((v,i)=>{data.min[i%n]=Math.min(v,data.min[i%n]);data.max[i%n]=Math.max(v,data.max[i%n])})
 }
 pieces.push([size,new Uint8Array(a.buffer,a.byteOffset,a.byteLength)]);size+=Math.ceil(a.byteLength/4)*4
 return json.accessors.push(data)-1
 }
 const geom=r.mesh.geometry,attributes={}
 for(let [key,sem] of Object.entries({position:'POSITION',normal:'NORMAL',color:'COLOR_0',skinIndex:'JOINTS_0',skinWeight:'WEIGHTS_0'})){
 const a=geom.attributes[key];attributes[sem]=access(a.array,'VEC'+a.itemSize,key==='position')
 }
 json.meshes.push({primitives:[{attributes,indices:access(geom.index.array,'SCALAR'),material:0}]})
 json.skins.push({joints:r.bones.map((b,i)=>i+1),skeleton:1,inverseBindMatrices:access(Float32Array.from(r.mesh.skeleton.boneInverses.flatMap(m=>m.elements)),'MAT4')})
 r.pose(0,distance)
 for(let [i,b] of r.bones.entries()){
 let node={name:b.name,translation:b.position.toArray(),rotation:b.quaternion.toArray()}
 if(b.children.length)node.children=b.children.map(x=>r.bones.indexOf(x)+1)
 json.nodes.push(node)
 }
 const anim={name:'Offer',samplers:[],channels:[]},frames=121
 const time=access(Float32Array.from({length:frames},(_,i)=>i/30),'SCALAR',true)
 const tracks=r.bones.map(()=>[])
 for(let i=0;i<frames;i++){
 r.pose(i/(frames-1),distance)
 r.bones.forEach((b,j)=>tracks[j].push(...(b.name==='Vessel'?b.position:b.quaternion).toArray()))
 }
 for(let [i,b] of r.bones.entries()){
 if(!/^(Chest|Head|Vessel|Upper|Fore|Hand)/.test(b.name))continue
 const move=b.name==='Vessel'
 anim.channels.push({sampler:anim.samplers.length,target:{node:i+1,path:move?'translation':'rotation'}})
 anim.samplers.push({input:time,output:access(Float32Array.from(tracks[i]),move?'VEC3':'VEC4'),interpolation:'LINEAR'})
 }
 json.animations.push(anim);json.buffers.push({byteLength:size})
 const src=new TextEncoder().encode(JSON.stringify(json)),len=Math.ceil(src.length/4)*4
 const out=new Uint8Array(28+len+size),d=new DataView(out.buffer)
 ;[0x46546c67,2,out.length,len,0x4e4f534a].forEach((v,i)=>d.setUint32(i*4,v,true))
 out.fill(32,20,20+len);out.set(src,20);d.setUint32(20+len,size,true);d.setUint32(24+len,0x004e4942,true)
 for(let [off,v] of pieces)out.set(v,28+len+off)
 return out
}
