// One local cloud per activated look. Position is the foot at activation,
// not the current camera or an offset that follows the caster forever.
export function mountStatusWake(T,scene,host,texture,solve,envelope,profileOf) {
  const clouds = new Map();
  let last=-Infinity;
  function remove(id) {
    for(const obj of clouds.get(id).objects) {
      scene.remove(obj);
      obj.geometry.dispose();
      obj.material.dispose();
    }
    clouds.delete(id);
  }
  function advance(now) {
    for(const [id,p] of clouds){
      if(now<last || now>=p.end){remove(id);continue;}
      for(const obj of p.objects) {
        const positions=obj.geometry.attributes.position;
        let n=0;
        for(const r of obj.userData.receivers) {
          const v=p.field.sample(r,now);
          if(v.z<.004)continue;
          const [x,y,z]=r.pos;
          positions.setXYZ(n++,x+v.x*p.scale,y+v.y*p.scale,z+v.z*p.scale);
        }
        obj.visible=n>0;
        obj.geometry.setDrawRange(0,n);
        if(n)positions.needsUpdate=true;
      }
    }
    last=now;
  }
  function start(id,spec,at,born,world) {
    const profile=profileOf(spec), end=born+profile.life;
    if(world.time>=end)return;
    if(clouds.has(id))remove(id);
    if(clouds.size>=8)remove(clouds.keys().next().value);
    const scale=host.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? .3 : 1;
    const objects=[], rows=[];
    for(const kind of ['dust','leaf']){
      const count=kind==='dust'?spec.dust:spec.leaves;
      if(!count || spec.gains?.[kind]===0)continue;
      const dust=kind==='dust', g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
      const m=new T.PointsMaterial({map:dust?texture:null,color:dust?0xf3d6a2:0xb98035,
        size:dust?.115:.044,opacity:(dust?.62:.9)*scale,transparent:true,depthWrite:false});
      const obj=new T.Points(g,m);
      obj.name='power-wake-'+kind;obj.frustumCulled=false;obj.raycast=()=>{};obj.visible=false;
      obj.userData.receivers=[];
      for(let i=0;i<count;i++){
        const phase=i*2.399963229728653+(dust?0:.83),k=(i*.754877666+.2)%1;
        const r=(.43+2.15*Math.sqrt(k))*Math.min(1,(spec.radius??6)/3);
        const row={kind,phase,k,mass:(dust?.5:.8)+.26*k,
          pos:[at[0]+r*Math.cos(phase),at[1]+r*Math.sin(phase),at[2]+.035]};
        rows.push(row);obj.userData.receivers.push(row);
      }
      objects.push(obj);scene.add(obj);
    }
    const field=solve(envelope,rows,{colliders:world.colliders,pools:world.rupa?.pools,n:8});
    field.emit(at,spec.strength,born,profile);
    host.__mojWake?.emit(at,spec.strength,profile,born);
    clouds.set(id,{field,end,scale,objects});
  }
  return {start,advance};
}
