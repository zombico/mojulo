// A dark current needs an opaque centre even over a luminous backdrop.
// Keep the original nine current paths and fork slots. Cast the strongest
// strokes out from the body on ignition and fold them back as it settles.
export function mountBlackFlash(T,scene,camera,bolts,shape,tint,width,seed,reduced){
  const cap=512,g=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(cap*3),3);
  const edge=new T.BufferAttribute(new Float32Array(cap),1);
  const indices=new T.BufferAttribute(new Uint16Array(cap*3),1);
  g.setAttribute('position',pos);g.setAttribute('aSide',edge);g.setIndex(indices);
  const color=new T.Color(...tint);
  const deep=color.clone().multiply(color);
  function layer(halo){
    const material=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
      blending:halo?T.AdditiveBlending:T.NormalBlending,
      uniforms:{uTone:{value:deep},uFade:{value:0}},
      vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute float aSide;
varying float vSide;
void main(){
 vSide=aSide;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`,
      fragmentShader:`#include <logdepthbuf_pars_fragment>
varying float vSide;
uniform vec3 uTone;
uniform float uFade;
void main(){
 #include <logdepthbuf_fragment>
 float x=abs(vSide);
 float aa=min(.08,fwidth(x)*.58);
 ${halo?`gl_FragColor=vec4(uTone,uFade*.62*pow(max(0.,1.-x),2.));`:`
 float rim=smoothstep(.18-aa,.207+aa,x);
 float hot=1.-smoothstep(0.,.045,abs(x-.22));
 vec3 col=mix(vec3(.001,.0002,.0016),uTone*(.73+hot*.65)+.028*hot,rim);
 gl_FragColor=vec4(col,uFade*(1.-smoothstep(.272-aa,.31+aa,x)));`}
 #include <colorspace_fragment>
}`
    });
    material.userData.__fire=true;
    const m=new T.Mesh(g,material);m.frustumCulled=false;m.renderOrder=halo?4:5;
    m.visible=false;m.raycast=()=>{};scene.add(m);return m;
  }
  const glow=layer(true),ink=layer(false);
  const {sin,cos,PI}=Math, V=(...a)=>new T.Vector3(...a);
  const rand=i=>{const x=sin(i*49.1+seed*13.21)*7654.3;return x-Math.floor(x)};
  let n,k;
  function stroke(path,weights){
    if(n+2*path.length>cap)return;
    let previous=null;
    for(let i=0;i<path.length;i++){
      const p=path[i],v=V().subVectors(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]);
      const side=v.cross(V().subVectors(camera.position,p)).normalize();
      if(previous&&previous.dot(side)<0)side.negate();
      previous=side;
      const w=weights[i]*width*5;
      for(const sign of [-1,1]){
        pos.setXYZ(n,p.x+sign*w*side.x,p.y+sign*w*side.y,p.z+sign*w*side.z);
        edge.setX(n++,sign);
      }
      if(i)for(const j of [-4,-3,-2,-2,-3,-1])indices.setX(k++,n+j);
    }
  }
  function draw(cc,age,fade,show){
    n=0;k=0;
    ink.visible=glow.visible=show&&age>=0&&fade>0;
    if(!ink.visible){g.setDrawRange(0,0);return}
    const t=reduced?.24:age;
    const kick=reduced?0:Math.min(1,t*17)*Math.exp(-3.9*Math.max(0,t-.13));
    const ph=t*.54+seed%1,frame=Math.floor(ph*8);
    const paths=bolts(cc,ph,shape);
    const anchor=V(...cc).add(V(0,0,shape.zBase+shape.zSpan*.54));
    for(let j=0;j<9;j++){
      const b=paths[j],f=paths[j+9];
      if(!b.w&&j>2)continue;
      const a=2*PI*(j+.25*rand(j))/9+t*.42+seed;
      const ray=j<3||j%2===0;
      const main=[],weights=[];
      for(let i=0;i<b.nodes.length;i++){
        const u=i/(b.nodes.length-1),p=V(...b.nodes[i]);
        if(ray){
          const r=.29+u*(.65+.38*rand(j+2)+kick*.86);
          const z=(j%2===0?1:-1)*u*(.44+.54*rand(15+j)+kick*.32);
          const offset=V(r*cos(a),r*sin(a),z);
          const crack=(rand(81*j+i+frame*3)-.5)*.34;
          offset.x-=sin(a)*crack;offset.y+=cos(a)*crack;
          offset.z+=(rand(23*j+i+frame*4)-.5)*.31;
          p.lerp(anchor.clone().add(offset),.78+.21*kick);
        }
        p.z=Math.max(cc[2]+.03,p.z);
        main.push(p);
        weights.push(i===0||i===b.nodes.length-1?0:
          (ray?1.65:1.03)*(.57+b.t[i]*.64)*Math.pow(1-u,.53)*(1+kick*.53));
      }
      stroke(main,weights);
      if(f.w||j<3){
        const origin=V(...f.nodes[0]);
        let at=0,best=Infinity;
        b.nodes.forEach((p,i)=>{const d=origin.distanceToSquared(V(...p));if(d<best){best=d;at=i}});
        const branch=f.nodes.map(p=>V(...p).sub(origin).multiplyScalar(1+kick*.43).add(main[at]));
        stroke(branch,f.t.map((w,i)=>i===4?0:w*1.4));
      }
    }
    // Impulse fragments leave the same point along world-space directions.
    if(!reduced)for(let i=0;i<28;i++){
      const life=.31+.37*rand(i+91),u=(t-rand(i+72)*.1)/life;
      if(u<=0||u>=1)continue;
      const a=2.4*i+seed,d=V(cos(a),sin(a),rand(i+33)*1.65-.66).normalize();
      const p=anchor.clone().addScaledVector(d,.38+u*(1.45+rand(i+17)*1.24));
      p.z-=.43*u*u;if(p.z<cc[2])continue;
      const len=(.16+.54*rand(i+7))*(1-u);
      stroke([p.clone().addScaledVector(d,-len),p,p.clone().addScaledVector(d,.04)],[0,.88*(1-u),0]);
    }
    ink.material.uniforms.uFade.value=fade;
    glow.material.uniforms.uFade.value=fade*(reduced?.42:.68+kick*.56);
    g.setDrawRange(0,k);
    for(const a of [pos,edge,indices])a.needsUpdate=true;
  }
  function dispose(){g.dispose();for(const m of [ink,glow]){scene.remove(m);m.material.dispose()}}
  return {draw,dispose,reduced};
}
