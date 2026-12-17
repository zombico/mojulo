// Shared by the game SFX shelf and playscape looks. One dynamic indexed mesh per
// active layer. Paths are world-space, widths face the camera. No frame history.
export function mountFilaments(T,scene,camera,kind,rgb,reduced=false,scale=1,fine=.8,rule=null){
  const cap=kind==='ssj-aura'?576:kind==='sparkle'?192:384, g=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(cap*3),3);
  const profile=new T.BufferAttribute(new Float32Array(cap*3),3);
  const index=new T.BufferAttribute(new Uint16Array(cap*3),1);
  g.setAttribute('position',position);g.setAttribute('profile',profile);g.setIndex(index);
  const dark=kind==='drain';
  const tone=new T.Color(...rgb);
  tone.multiply(tone);
  const mat=new T.ShaderMaterial({
    uniforms:{fine:{value:fine},tone:{value:tone},opacity:{value:0}},
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    blending:dark?T.NormalBlending:T.AdditiveBlending,
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 profile;
varying vec3 v;
void main(){
 v=profile;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec3 v;
uniform vec3 tone;
uniform float opacity, fine;
void main(){
 #include <logdepthbuf_fragment>
 // A negative gain selects a soft camera-facing glint in the same batch.
 if(v.z<0.){
   float d=dot(v.xy,v.xy);
   float skirt=max(0.,1.-d);
   float light=skirt*skirt*(.57*exp(-(36.+50.*fine)*d)+.29*exp(-12.*d)+.14*exp(-2.*d));
   gl_FragColor=vec4(mix(tone,vec3(1.),.68*light),opacity*(-v.z)*light);
 }else{
 float x=abs(v.x);
 float core=1.-smoothstep(.025,.16,x);
 float rim=exp(-13.*x*x);
 float glow=max(0.,1.-x);
 ${dark?`vec3 c=mix(vec3(.002,.004,.012),tone,smoothstep(.13,.32,x));
 gl_FragColor=vec4(c,opacity*v.z*(1.-smoothstep(.32,.98,x)));`:`
 vec3 c=mix(tone,vec3(1.),core*.89);
 gl_FragColor=vec4(c,opacity*v.z*min(1.,core+.59*rim+.36*glow*glow));`}
 }
 #include <colorspace_fragment>
}`
  });
  mat.userData.__fire=true;
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;mesh.userData.strokeBatch=true;mesh.renderOrder=8;mesh.raycast=()=>{};mesh.visible=false;scene.add(mesh);
  const V=(...p)=>new T.Vector3(...p), delta=V(),view=V(),side=V(),last=V();
  const {sin,cos,PI,min,max}=Math,fract=x=>x-Math.floor(x),rand=i=>fract(sin(i*92.31+1.34)*7431.29);
  let n,k;
  function stroke(points,width,gain,lane=points.length){
    if(n+points.length*2>cap||gain<.015)return;
    for(let i=0;i<points.length;i++){
      const p=points[i],u=i/(points.length-1);
      delta.subVectors(points[min(i+1,points.length-1)],points[max(0,i-1)]);
      side.crossVectors(delta,view.subVectors(camera.position,p)).normalize();
      if(i&&side.dot(last)<0)side.negate();
      last.copy(side);
      const w=i===0||i===points.length-1?0:width*scale*Math.pow(max(0,sin(PI*u)),.62);
      // The central hot line occupies roughly one fifth of the feathered mesh.
      const ink=rule?.sample(p,w,u,lane,w,.2);
      const half=ink?.radius ?? w, bend=ink?.offset ?? 0;
      for(const s of [-1,1]){
        position.setXYZ(n,p.x+(bend+s*half)*side.x,p.y+(bend+s*half)*side.y,p.z+(bend+s*half)*side.z);
        profile.setXYZ(n++,i===0||i===points.length-1?0:s,0,gain*(ink?.gain ?? 1));
      }
      if(i===1){
        for(const q of [-4,-2,-1])index.setX(k++,n+q);
      }else if(i===points.length-1){
        for(const q of [-4,-3,-2])index.setX(k++,n+q);
      }else if(i>0)for(const q of [-4,-3,-2,-2,-3,-1])index.setX(k++,n+q);
    }
  }
  const right=V(),up=V();
  function glint(p,r,b){
    if(n+4>cap||r<=0||b<=0)return;
    const size=r*scale;
    for(const offset of [0,1,2,2,1,3])index.setX(k++,n+offset);
    for(const y of [-1,1])for(const x of [-1,1]){
      delta.copy(p).addScaledVector(right,size*x).addScaledVector(up,size*y);
      position.setXYZ(n,delta.x,delta.y,delta.z);
      profile.setXYZ(n++,x,y,-b);
    }
  }
  function draw(cc,time,fade,show,beads=[],params={}){
    n=k=0;rule?.begin(time);
    mesh.visible=show&&fade>0&&scale>0;
    if(!mesh.visible){g.setDrawRange(0,0);return 0}
    right.set(1,0,0).applyQuaternion(camera.quaternion);
    up.set(0,1,0).applyQuaternion(camera.quaternion);
    const t=reduced?.83:time;
    const at=(r,a,z)=>V(cc[0]+r*cos(a),cc[1]+r*sin(a),cc[2]+z);
    let light=0;
    if(kind==='ssj-aura'){
      const h=params.height??2.1,base=(params.coreZ??.95)-.95;
      const strength=max(0,(params.gain??6.5)/6.5);
      const grow=min(1,Math.sqrt(max(0,t)/.32));
      light=grow*(1.45+.22*sin(t*8))*strength;
      for(let j=0;j<18;j++){
        const a=j*2.4+.14*sin(t*3+j),s=fract(t*(.77+.48*rand(j))+rand(j+4));
        const path=[],height=h*(.61+.53*rand(j+12)+.18*sin(s*6.28))*grow;
        for(let i=0;i<=12;i++){
          const u=i/12;
          const r=(.38+.44*rand(j+7)+.29*sin(PI*u)-.21*u+.08*sin(11*u-8*t+j))*grow;
          path.push(at(r,a+.17*sin(u*7-t*4+j)+.18*u,base+.04+height*u));
        }
        stroke(path,.12+.19*rand(j),strength*grow*(.28+.39*sin(PI*s)),j);
      }
      for(let j=0;j<4;j++){
        const a=j*1.57+t,pulse=max(0,sin(t*9+j*4))**5;
        const arc=Array.from({length:10},(_,i)=>at(.97*grow,a+i*.09+.22*rand(i+j*9),base+.16+h*i*.08));
        stroke(arc,.047,reduced?0:pulse*grow*strength);
      }
    }else if(kind==='charge'||kind==='accumulate'){
      const gather=kind==='accumulate',count=gather?7:4,cz=params.cz??.65;
      const cycle=gather?1.65:1.21,phase=fract(t/cycle);
      const release=Math.exp(-phase*12);
      light=.35+phase*phase+release*1.95;
      for(let j=0;j<count;j++){
        const path=[],a=j*6.283/count+t*.82+1.1;
        const head=fract(phase+j/count);
        for(let i=0;i<=14;i++){
          const u=head-(1-i/14)*min(head,gather?.74:.52),r=1-u*u;
          path.push(at(.12+r*(gather?(params.reach??2.1):1.19),a+r*(gather?1.64:3.72),
            cz+r*(gather?.67+.86*sin(j*4)+.36*sin(r*4):.33+.46*sin(a+r*4))));
        }
        stroke(path,gather?.14:.145,.96*min(1,head*5));
        glint(path[14],.18+.11*head,head);
      }
      glint(at(.56,-1.57,cz+.27),.29+.29*phase+.55*release,.65+release);
    }else if(kind==='hit'){
      const u=fract(t/(params.cycle>0?params.cycle:PI*2)),z=params.cz??.75;
      const fall=(1-u)**3,reach=1-(1-u)**4;
      light=fall*2.9;
      glint(at(.48,-1.57,z),.99*fall,1.5*fall);
      for(let i=0;i<31;i++){
        const a=i*2.4,tilt=rand(i+24)*1.9-.79;
        const d=V(cos(a),sin(a),tilt).normalize();
        const r=(.48+1.79*rand(i+21))*reach;
        const p=at(.22,a,z).addScaledVector(d,r);
        p.z-=.86*u*u;
        if(p.z<cc[2])continue;
        const length=(i%3?.56:1.45)*(.35+rand(i))*fall;
        stroke([p.clone().addScaledVector(d,-length),p,p.clone().addScaledVector(d,.16*length)],
          i%3?.084:.186,1.4*(1-u)**2,i);
      }
    }else if(kind==='shock'){
      // Intermittent branches jump from the existing blue-white current.
      const frame=Math.floor(t*9);
      for(let i=0;i<7;i++){
        const a=i*2.4+frame*.62;
        const path=Array.from({length:9},(_,j)=>{
          const u=j/8;
          return at(.36+.63*u+.26*rand(frame+j*5+i),a+.3*rand(i*3+j+frame),
            .96+(i%2?1:-1)*u*.87+.22*rand(frame+j));
        });
        const strength=.18+.79*rand(i+frame);
        stroke(path,.084,strength);
        glint(path[5],.23,strength);
      }
      light=.58;
    }else if(kind==='ward'&&params.r){
      const h=params.capHeight??params.r,high=h>params.r;
      // A travelling seam follows the actual dome as it opens.
      for(let i=0;i<3;i++){
        const a=t*1.85+i*2.094;
        const path=Array.from({length:21},(_,j)=>{
          const angle=j*.069;
          return at(params.r*cos(angle),a+angle*.37,.02+h*sin(angle));
        });
        stroke(path,high?.081:.112,high?.68:.96);
        glint(path[6],.28,.96);
      }
      const sweep=fract(t*.71);
      for(let j=0;j<5;j++){
        const a=j*1.256+t;
        const line=Array.from({length:17},(_,i)=>{
          const theta=.11+sweep*1.27;
          return at(params.r*cos(theta),a+i*.073,.02+h*sin(theta));
        });
        stroke(line,.103,sin(sweep*PI)*(high?1-.65*sweep:1));
      }
      light=.43;
    }else if(kind==='sparkle'){
      beads.forEach((b,i)=>{
        if(b.w>.06)glint(V(...b.p),(.19+.27*rand(i))*b.w,b.w);
      });
    }else if(beads.length){
      // Follow each original emitter separately. Break at the cycle seam
      // instead of drawing a chord between a departing and arriving mote.
      const trail=Number.isInteger(params.trail)&&params.trail>0?params.trail:(kind==='ward'?6:8);
      for(let i=0;i<beads.length;i+=trail){
        const head=beads[i],power=Math.sqrt(max(0,head.w));
        const path=[];
        for(const b of beads.slice(i,i+trail)){
          const p=V(...b.p);
          if(path.length&&p.distanceTo(path[path.length-1])>.86)break;
          path.push(p);
        }
        if(path.length>=2){
          const curve=new T.CatmullRomCurve3(path);
          const points=curve.getPoints(18);
          stroke(points, dark?.168:kind==='heal'?.097:.085,power);
          if(kind==='heal'||dark){
            const twin=points.map((p,j)=>p.clone().addScaledVector(right,.105*sin(j*.52+t*3))
              .addScaledVector(up,.082*cos(j*.52+t*3)));
            stroke(twin,.046,power*.83,44);
          }
        }
        if(!dark)glint(V(...head.p),kind==='enchant'?.31:.21,power);
      }
      if(kind==='heal'){
        for(let j=0;j<3;j++){
          const phase=fract(t*.55+j/3);
          const path=Array.from({length:21},(_,i)=>{
            const v=phase*(.24+.76*i/20);
            return at(.72+.18*sin(v*6),j*2.094+v*3.66+t*.65,.06+v*2.16);
          });
          stroke(path,.093,sin(phase*PI));
          glint(path[20],.2,sin(phase*PI));
        }
        for(let j=0;j<9;j++){
          const u=fract(t*.66+rand(j));
          glint(at(.54+rand(j+8)*.32,j*2.4+t,u*1.96),.138,sin(u*PI));
        }
        light=.56;
      }
      if(dark){
        for(let j=0;j<5;j++){
          const u=fract(t*.68+j*.2);
          const path=Array.from({length:15},(_,i)=>{
            const v=u-min(u,.38)*(1-i/14);
            return at(.34+v*1.21,j*2.4-.72*t-v*1.32,1.55-1.34*v+.09*sin(13*v+j));
          });
          stroke(path,.118,sin(PI*u));
        }
      }
    }
    g.setDrawRange(0,k);
    mat.uniforms.opacity.value=fade*(reduced?.58:1);
    for(const a of [position,profile,index])a.needsUpdate=true;
    return light*fade*(reduced?.45:1);
  }
  function dispose(){scene.remove(mesh);g.dispose();mat.dispose()}
  return {draw,dispose,reduced};
}
