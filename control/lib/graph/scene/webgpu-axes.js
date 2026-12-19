import {roles} from './depiction.js';

export function resolveAxes(spec){
  if(spec===true)spec={};
  if(!spec||typeof spec!=='object'||Array.isArray(spec))throw Error('Expected role axes');
  for(const [role,entry] of Object.entries(spec)){
    if(!roles.includes(role)||!entry||typeof entry!=='object'||Array.isArray(entry)||
      Object.keys(entry).some(k=>k!=='form'&&k!=='light'))throw Error('Invalid axes for '+role);
  }
  function axis(key,levels){
    return roles.map(r=>{
      const value=spec[r]?.[key]??levels.at(-1);
      const index=levels.indexOf(value);
      if(index<0)throw Error('Unknown '+key+' for '+r);
      return index;
    });
  }
  return {form:axis('form',['coarse','fine']),capture:axis('light',['key','diffuse','full'])};
}

// 02J. Construct a second draw range in memory for the North Reach pack.
// Keep seams (normal, UV and colour), make coincident positions move together
// and compact the index list. Neither the packed source nor instance rows change.
export function reduceForm(name,source,indices){
  const size={'worker:body':[.075,.075,.075],iron:[.19,.001,.19],
    'tray-water':[.5,.5,.001]}[name];
  if(!size&&name!=='works')return;
  const vertices=source.slice();
  const count=vertices.length/7;
  const groups=new Map(),ids=[];
  const origin=name==='tray-water'?[Infinity,Infinity,0]:[0,0,0];
  if(name==='tray-water')for(let j=0;j<count;j++)
    for(let k=0;k<2;k++)origin[k]=Math.min(origin[k],source[j*7+k]);
  for(let i=0;i<count;i++){
    const xyz=source.subarray(i*7,i*7+3);
    const key=size?Array.from(xyz,(v,k)=>Math.round((v-origin[k])/size[k])).join():xyz.join();
    let group=groups.get(key);
    if(!group){
      group={pos:[...xyz],members:[]};
      groups.set(key,group);
    }
    ids.push(group);
    group.members.push(i);
    if(name==='tray-water'){
      // Sample existing simulation cells and retain both edges of the tray.
      for(let k=0;k<2;k++){
        const target=origin[k]+Math.round((xyz[k]-origin[k])/size[k])*size[k];
        if(Math.abs(xyz[k]-target)<Math.abs(group.pos[k]-target))group.pos[k]=xyz[k];
      }
    }
  }
  if(size){
    for(const g of groups.values()){
      if(name!=='tray-water'){
        for(let k=0;k<3;k++)g.pos[k]=g.members.reduce((sum,i)=>sum+source[i*7+k],0)/g.members.length;
      }
      for(const i of g.members)vertices.set(g.pos,i*7);
    }
  }else{
    // Omit small disconnected trim, preserving long rails and wall panels.
    function root(g){
      while(g.parent)g=g.parent;
      return g;
    }
    for(let j=0;j<indices.length;j+=3){
      const a=root(ids[indices[j]]);
      for(let k=1;k<3;k++){
        const b=root(ids[indices[j+k]]);
        if(a!==b)b.parent=a;
      }
    }
    for(const g of groups.values()){
      const r=root(g);
      r.lo??=[...g.pos];r.hi??=[...g.pos];
      for(let k=0;k<3;k++){
        r.lo[k]=Math.min(r.lo[k],g.pos[k]);r.hi[k]=Math.max(r.hi[k],g.pos[k]);
      }
    }
    for(const g of groups.values()){
      const r=root(g);
      g.omit=r.hi.every((v,k)=>v-r.lo[k]<.46);
    }
  }
  const compact=[];
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(ids[a].omit||ids[a]===ids[b]||ids[b]===ids[c]||ids[c]===ids[a])continue;
    compact.push(a,b,c);
  }
  return {vertices,indices:new Uint32Array(compact)};
}

function formSwitch(draws,slots,bytes,vBytes,iBytes,reduce,upload){
  const v=new Float32Array(bytes,0,vBytes/4),i=new Uint32Array(bytes,vBytes,iBytes/4);
  const variants=[];
  const counts=[0,0,0];
  for(const d of draws){
    const role=slots[d.material];
    counts[role]+=d.indexCount*d.count/3;
    const fine={vertices:v.subarray(d.baseVertex*7,(d.baseVertex+d.vertices)*7),
      indices:i.subarray(d.firstIndex,d.firstIndex+d.indexCount)};
    const coarse=reduce(d.name,fine.vertices,fine.indices);
    if(coarse)variants.push({d,role,levels:[coarse,fine],active:1});
  }
  return form=>{
    const triangles=counts.slice();
    let changed=false;
    for(const item of variants){
      const {d,role,levels}=item;
      const next=form[role];
      const data=levels[next];
      triangles[role]-=(levels[1].indices.length-data.indices.length)*d.count/3;
      if(item.active===next)continue;
      item.active=next;
      d.indexCount=data.indices.length;
      upload(d,data);
      changed=true;
    }
    return {triangles,changed};
  };
}

// Sky-space silhouette, in angular segments per revolution. Both levels
// sample the same periodic curve. No terrain is added to the scene pack.
const shore=/* wgsl */`
fn ridgeHeight(t:f32)->f32{
  return -.028+.029*sin(11.*t)+.018*sin(31.*t)+.008*sin(73.*t)+.005*sin(159.*t);
}
fn coastView(d:vec3f,sky:vec3f)->vec3f{
  let segments=select(48.,512.,u.form.w>.5);
  let stepSize=6.2831853/segments;
  let a=atan2(d.x,d.y);
  let t=floor(a/stepSize)*stepSize;
  let h=mix(ridgeHeight(t),ridgeHeight(t+stepSize),fract(a/stepSize));
  let edge=max(.0001,fwidth(d.z));
  let visible=1.-smoothstep(h-edge,h+edge,d.z);
  let glow=pow(max(0.,dot(d,u.sun.xyz)),8.);
  let horizon=exp(-8.*abs(d.z));
  let rock=vec3f(.038,.065,.112);
  let mist=vec3f(.44,.31,.24)*(.23+.5*glow)*horizon;
  let air=select(vec3f(0.),mist*.55,u.capture.w>.5);
  let scatter=select(vec3f(0.),mist*.85+vec3f(.48,.275,.12)*glow,u.capture.w>1.5);
  return mix(sky+scatter,rock+air+.36*scatter,visible);
}
`;

export function addAxes(patch){
  patch("label.textContent='02I  /  WORLD'","label.textContent='02J  /  WORLD'");
  patch('planes:array<vec4f,4>,','planes:array<vec4f,4>, form:vec4f, capture:vec4f,');
  patch('(cycle?16:0)+64','(cycle?16:0)+96');
  patch('@fragment fn skyF(',shore+'\n@fragment fn skyF(');
  patch('return shown(c*(1.-dot(w.xyz,vec3f(1)))+w.x*poster+w.y*wash+w.z*chalk);',
    'return shown(coastView(d,c*(1.-dot(w.xyz,vec3f(1)))+w.x*poster+w.y*wash+w.z*chalk));');
  patch('let directed=depict(litColour,a,n,eyeDir,sh,rough,metal,',`
    let capture=u.capture[u32(mat.plane.x)];
    let keyOnly=a*(u.amb.rgb+sunlight*max(dot(G,u.sun.xyz),0.))+mat.emission.rgb;
    let matte=a*diffuse+mat.emission.rgb;
    let observed=select(select(keyOnly,matte,capture>.5),litColour,capture>1.5);
    let directed=depict(observed,a,n,eyeDir,sh,rough,metal,`);
  patch('const describeFrame=',`
const setForms=(${formSwitch})(DRAWS,roleSlots,SBIN,SC.vertexBytes,SC.indexBytes,${reduceForm},(d,data)=>{
  device.queue.writeBuffer(meshVB,d.baseVertex*28,data.vertices);
  device.queue.writeBuffer(meshIB,d.firstIndex*4,data.indices);
});
const describeFrame=`);
  patch('Uf.set(weights,Uf.length-16);',`
  const {form,capture}=axes;
  const {triangles,changed}=setForms(form);
  Uf.set([...weights,...form,...capture],Uf.length-24);
  if(changed){refreshShadows();pointMap?.refresh?.();}
  stats.axes={form,capture,triangles,segments:form[3]?512:48};`);
}
