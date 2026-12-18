import { taijiStamp } from '../../effects/taiji-presets.js';
import { lightMapSource } from './light-profile.js';
import { vayoEnvelope } from '../../rupa/vayo.js';
import { mountTaijiResponse, responseGLSL } from './taiji-response.js';
import { makeWorldTaiji, readWorldTaiji } from '../../effects/world-taiji.js';
import { taijiRate, taijiOrbit } from '../../effects/taiji-field.js';

// A field owns its particles. Persistent fields do not consume the two transient wake slots.
export function mountWorldTaiji(T, scene, fields, compile, rate, orbit, reduced, respond, stamp, dustMap = null) {
  const entries=fields.map(f=>{
    const field=compile(f, rate, orbit);
    const xyz=new Float32Array(3*(f.dust+f.leaves));
    const groups=[];
    let sprite;
    if (f.appearance && xyz.length) {
      const {pixels,size}= (stamp ?? taijiStamp)(f.appearance);
      const map=new T.DataTexture(pixels,64,64);
      map.colorSpace=T.SRGBColorSpace;
      map.magFilter=map.minFilter=T.LinearFilter;
      map.needsUpdate=true;
      sprite={map,size,color:0xffffff,opacity:f.appearance.opacity*(reduced?.matches ? .35 : 1)};
    }
    for (const key of ['dust','leaves']) {
      if (!f[key]) continue;
      const dust=key==='dust', geometry=new T.BufferGeometry();
      const positions=new T.BufferAttribute(dust ? xyz.subarray(0,3*f.dust) : xyz.subarray(3*f.dust),3);
      geometry.setAttribute('position',positions);
      const material=new T.PointsMaterial({color:dust?0xffdb95:0xb17e37, map:dust ? dustMap : null, size:dust ? .145 : .14,
        transparent:true,depthWrite:false,opacity:(dust ? .7 : .88)*(reduced?.matches ? .35 : 1),...sprite});
      const obj=new T.Points(geometry,material);
      obj.frustumCulled=false;
      obj.name='taiji-'+f.id+'-'+key;
      obj.visible=false;
      obj.raycast=()=>{};
      groups.push(obj);
      scene.add(obj);
    }
    return {f,field,xyz,groups};
  });
  return (now, world)=>{
    for(const {f,field,xyz,groups} of entries) {
      const t=now-f.start, p=field.anchor(t,world);
      if (respond) for (const {node,base,w} of field.segments)
        respond(node,p && p.map((x,i)=>x+base[i]),w,t,world);
      const visible=field.write(now,world,xyz,p);
      for(const obj of groups) {
        obj.visible=visible;
        if(visible) obj.geometry.attributes.position.needsUpdate=true;
      }
    }
  };
}

export function worldTaijiScript(spec) {
  const fields=readWorldTaiji(spec);
  if(!fields.length) return '';
  const json=JSON.stringify(fields).replaceAll('<','\\u003c');
  const response=fields.some(f=>Object.values(f.influence??{}).some(Boolean));
  const extra=response ? ',('+mountTaijiResponse.toString()+')(THREE,window,fields,'+
    vayoEnvelope.toString()+',rate,reduced,'+JSON.stringify(responseGLSL)+')' : '';
  const style = fields.some(f=>f.appearance) ? (response?'':',undefined')+','+taijiStamp.toString() : '';
  // Explicit stamps supply their own map. Generate the shared glow only for unstyled dust.
  const dust = fields.some(f=>f.dust && !f.appearance)
    ? (style ? '' : (response ? ',undefined' : ',undefined,undefined')) + ',' + lightMapSource(true) : '';
  return 'const stepWorldTaiji=((fields,rate,reduced)=>('+mountWorldTaiji.toString()+')(THREE,scene,fields,'+
    makeWorldTaiji.toString()+',rate,'+taijiOrbit.toString()+',reduced'+extra+style+dust+'))('+
    json+','+taijiRate.toString()+',window.matchMedia?.("(prefers-reduced-motion: reduce)"));\n';
}
