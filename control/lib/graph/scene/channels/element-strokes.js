// One indexed ribbon for the whole discharge. Core and afterglow use the same
// centreline and coverage, including the leading, partially written segment.
export function boltMesh(T, camera, rule, segments, tint, order, hot=true) {
  const geometry=new T.BufferGeometry(), cap=segments*4;
  const pos=new T.BufferAttribute(new Float32Array(cap*3),3);
  const profile=new T.BufferAttribute(new Float32Array(cap*2),2);
  const index=new T.BufferAttribute(new Uint16Array(segments*6),1);
  geometry.setAttribute('position',pos);geometry.setAttribute('stroke',profile);geometry.setIndex(index);
  const uniforms={tint:{value:new T.Color(...tint)},power:{value:0},halo:{value:0},spread:{value:1}};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms,
    blending:hot?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 stroke;
varying vec2 vStroke;
void main(){
 vStroke=stroke;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec2 vStroke;
uniform vec3 tint;
uniform float power,halo,spread;
void main(){
 #include <logdepthbuf_fragment>
 float x=abs(vStroke.x);
 float blur=max(.16,min(1.,fwidth(vStroke.x)*spread*.5));
 float core=power*(1.-smoothstep(.78-blur,1.+blur,x*spread));
 float skirt=halo*exp(-4.2*x*x)*(1.-x*x);
 vec3 col=mix(tint,${hot?'vec3(1.)':'vec3(0.)'},core/max(core+skirt,.001));
 gl_FragColor=vec4(col,clamp((core+skirt)*vStroke.y,0.,1.));
 #include <colorspace_fragment>
}`
  });
  mat.userData.__fire=true;
  const mesh=new T.Mesh(geometry,mat);
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=order;mesh.userData.strokeBatch=true;
  const p=new T.Vector3(),v=new T.Vector3(),d=new T.Vector3(),side=new T.Vector3(),last=new T.Vector3();
  mesh.drawBolt=(bolts,width,spread,power,halo,age,phase=null)=>{
    rule.begin(age);
    uniforms.power.value=power;uniforms.halo.value=halo;uniforms.spread.value=spread;
    let n=0,k=0;
    const roots=[];
    const parents=phase===null?bolts.findIndex(b=>b.fork):1;
    for(let lane=0;lane<bolts.length;lane++){
      const b=bolts[lane],nodes=b.nodes,end=nodes.length-1;
      if(!b.w||!end)continue;
      // Pin forks to the already drawn parent, including its seeded bend.
      const parent=phase===null?(b.fork?lane-parents:-1):(lane?0:-1);
      let origin=null;
      if(parent>=0){
        const trunk=bolts[parent].nodes;
        let closest=Infinity;
        for(let j=0;j<trunk.length;j++){
          const distance=phase===null?p.fromArray(nodes[0]).distanceToSquared(v.fromArray(trunk[j])):Math.abs(nodes[0][2]-trunk[j][2]);
          if(distance<closest){closest=distance;origin=roots[parent]?.[j]}
        }
        if(origin===undefined)continue;
      }else roots[lane]=[];
      let reach=end;
      if(phase!==null){
        const trunk=bolts[0].nodes;
        const root=(trunk[0][2]-nodes[0][2])/Math.max(.001,trunk[0][2]-trunk.at(-1)[2]);
        reach=Math.min(end,(phase-root*.23)*end/(lane?.29:.23));
        if(reach<=0)continue;
      }
      for(let j=0;j<=Math.ceil(reach);j++){
        const u=Math.min(j,reach),a=nodes[Math.max(0,j-1)],c=nodes[Math.min(end,j+1)];
        p.fromArray(nodes[j]);
        if(j===0 && origin!=null)p.fromBufferAttribute(pos,origin).lerp(v.fromBufferAttribute(pos,origin+1),.5);
        if(parent<0)roots[lane][j]=n;
        if(u<j)p.lerp(v.fromArray(a),j-u);
        d.fromArray(c).sub(v.fromArray(a));
        side.crossVectors(d,v.subVectors(camera.position,p)).normalize();
        if(j&&side.dot(last)<0)side.negate();
        last.copy(side);
        const w=b.t[j]+(j-u)*((b.t[j-1]??b.t[j])-b.t[j]);
        const r=rule.sample(p,width*w*(phase===null?1:b.w),u/end,lane);
        for(let s=-1;s<=1;s+=2){
          const x=r.offset+s*r.radius*spread;
          pos.setXYZ(n,p.x+x*side.x,p.y+x*side.y,p.z+x*side.z);
          profile.setXY(n++,s,r.gain);
        }
        if(j){index.setXYZ(k,n-4,n-3,n-2);index.setXYZ(k+3,n-2,n-3,n-1);k+=6}
      }
    }
    geometry.setDrawRange(0,k);pos.needsUpdate=profile.needsUpdate=index.needsUpdate=true;
  };
  return mesh;
}

// Barycentric distance in framebuffer pixels permits soft, antialiased
// highlights inside the existing triangles. Shards leave their bases unlit.
export function iceRidges(T, mesh, shard, settings, canvas) {
  const g=mesh.geometry, count=g.attributes.position.count;
  const bary=new T.BufferAttribute(new Float32Array(count*3),3);
  for(let i=0;i<count;i++)bary.setXYZ(i,i%3===0?1:0,i%3===1?1:0,i%3===2?1:0);
  g.setAttribute('iceBary',bary);
  const U={iceWidth:{value:1},iceGain:{value:1},icePhase:{value:0},iceBend:{value:0},iceVar:{value:0},iceTime:{value:0}};
  mesh.userData.strokeBatch=true;
  mesh.material.customProgramCacheKey=()=>shard?'frost-ridge':'ice-shell';
  mesh.material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);
    s.vertexShader='attribute vec3 iceBary; varying vec3 vIce; varying vec3 icePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIce=iceBary; icePoint=position;');
    s.fragmentShader='varying vec3 vIce; varying vec3 icePoint; uniform float iceWidth,iceGain,icePhase,iceBend,iceVar,iceTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 dx=dFdx(vIce),dy=dFdy(vIce);
      vec3 slope=sqrt(dx*dx+dy*dy);
      vec3 dist=vIce/max(slope,vec3(.00001));
      float edge=min(dist.x,dist.y);
      ${shard?'':'edge=min(edge,dist.z);'}
      float u=${shard?'vIce.z*.53+dot(icePoint,vec3(.33,.21,.58))':'dot(icePoint,vec3(.38,.22,.65))'};
      float shift=sin(icePhase+u*7.+iceTime*.9);
      float streak=.5+.5*cos(icePhase+u*4.6+iceBend*shift-iceTime*1.7);
      float width=max(.35,iceWidth*(1.+.38*iceVar*shift));
      float core=1.-smoothstep(max(0.,width*.5-.5),width*.5+.5,edge);
      float feather=exp(-1.55*edge/width);
      float coverage=min(1.,1./max(.001,width*max(slope.x,slope.y)*2.));
      float shine=iceGain*coverage*(.22+.78*streak*streak)*(.7*core+.3*feather);
      shine*=gl_FrontFacing?1.:.32;
      diffuseColor.rgb+=vec3(.48,.77,1.)*shine;
      diffuseColor.a+=shine*(1.-diffuseColor.a)*diffuseColor.a;
    `);
  };
  mesh.ridgeStep=(age,fade)=>{
    const scale=canvas?.clientHeight?canvas.height/canvas.clientHeight:1;
    U.iceWidth.value=Math.max(.65,settings.strokePx??1.35)*scale;
    U.iceGain.value=(settings.strokeGain??1)*fade;
    U.icePhase.value=(Math.imul(settings.strokeSeed??1,2654435761)>>>0)*Math.PI*2/4294967296;
    U.iceVar.value=settings.variation??.18;U.iceBend.value=settings.deform??.14;
    U.iceTime.value=age;
  };
  return mesh;
}
