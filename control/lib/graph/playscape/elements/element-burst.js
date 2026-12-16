import {drivers} from './impact-drivers.js';
// World-up ribbons in a camera-facing frame, sampled from age alone. A single
// RGBA triangle batch holds the silhouette, facets, core and translucent edges.
export function elementBurst(THREE,kind,color,life,scale,at,reduced=false,D=drivers,host={},born=0){
  const geo=new THREE.BufferGeometry();
  const cap={ignite:1116,freeze:660,thunder:1800,radiance:1164,eclipse:2640}[kind];
  const pos=new THREE.BufferAttribute(new Float32Array(cap*3),3);
  const ink=new THREE.BufferAttribute(new Float32Array(cap*4),4);
  geo.setAttribute('position',pos);geo.setAttribute('color',ink);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    side:THREE.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,forceSinglePass:true
  }));
  mesh.material.userData.__fire=true;
  mesh.position.set(...at);mesh.scale.setScalar(scale);mesh.renderOrder=6;
  mesh.frustumCulled=false;mesh.raycast=()=>{};
  const {sin,cos,PI}=Math, tau=2*PI;
  const hash=i=>{const n=sin(i*127.1+43.7)*43758.54;return n-Math.floor(n);};
  const sat=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const white=[1,1,1],hot=mix(color,white,.8),deep=color.map(v=>v*.15);
  const bands=D.auraBands(color);
  const fire=kind==='ignite'?D.impactFire(D.fireKernel,D.fuel,host,at,scale,born,reduced):null;
  const crystals=kind==='freeze'?Array.from({length:13},(_,i)=>{
    const a=i*2.4,dir=new THREE.Vector3(i===0?-.065:cos(a)*.53,.12*sin(a),1).normalize();
    const su=new THREE.Vector3().crossVectors(dir,new THREE.Vector3(0,1,0)).normalize();
    const sv=new THREE.Vector3().crossVectors(dir,su);
    return D.iceFaces(THREE,{dir,su,sv},new THREE.Vector3(.35,.45,.82).normalize());
  }):null;
  const flameTip=color.map((v,i)=>v*[.75,.1,.25][i]),flameCore=mix(color,white,.68);
  let n=0,fade=1,tilt=0,ground=false;
  const view=new THREE.Vector3();
  function vertex(p,c,a){
    // Preserve a legible silhouette from above while the ground spill stays flat.
    pos.setXYZ(n,p[0],ground?p[1]:p[1]+tilt*p[2],p[2]);
    ink.setXYZW(n++,...c,sat(a*fade));
  }
  // Join variable-width sections. Zero-width ends produce a tapered brush tip.
  function ribbon(path,width,tint,opacity,count){
    let l,r,c,a;
    for(let i=0;i<=count;i++){
      const t=i/count,p=path(t),q=path(t+.001);
      const k=width(t)/Math.max(1e-7,Math.hypot(q[0]-p[0],q[2]-p[2]));
      const x=(q[2]-p[2])*k,z=(p[0]-q[0])*k;
      const L=[p[0]-x,p[1],p[2]-z],R=[p[0]+x,p[1],p[2]+z],C=tint(t),A=opacity(t);
      if(fire){L[2]=Math.max(.015,L[2]);R[2]=Math.max(.015,R[2]);}
      if(i){
        vertex(l,c,a);vertex(r,c,a);vertex(L,C,A);
        vertex(r,c,a);vertex(R,C,A);vertex(L,C,A);
      }
      l=L;r=R;c=C;a=A;
    }
  }
  function ray(x,y,z,dx,dz,w,c,a){
    ribbon(t=>[x+dx*t,y,z+dz*t],t=>w*(1-t),t=>mix(white,c,t),t=>a*(1-t*.8),2);
  }
  function step(age,camera){
    mesh.visible=age>=0 && age<life;
    if(!mesh.visible){geo.setDrawRange(0,0);return;}
    n=0;
    if(camera.isOrthographicCamera)camera.getWorldDirection(view).negate();
    else camera.getWorldPosition(view).sub(mesh.position);
    mesh.rotation.z=Math.atan2(view.x,-view.y);
    tilt=sat((view.z/(view.length()||1)-.55)*2)*.8;
    const u=sat(age/life),rise=1-(1-sat(u*5))**3;
    fade=sat((1-u)*2.2)*rise;
    // Feathered colour spill on the ground and through the air, in the same draw.
    for(const floor of [true,false]){
      ground=floor;
      const r=(floor?1.45:1.68)*rise*(1-.27*u);
      const edge=a=>[cos(a)*r,floor?sin(a)*r:.28,floor ? .021:.97+sin(a)*r];
      for(let i=0;i<32;i++){
        vertex(floor?[0,0,.021]:[0,.28,.97],color,floor ? .71:.46);
        vertex(edge(i*tau/32),color,0);vertex(edge((i+1)*tau/32),color,0);
      }
    }
    if(reduced && !fire)age*=.25;
    if(kind==='ignite'){
      // Rotate the kernel's world-space streaklines into the billboard frame.
      // Only their taper, highlight and palette are art directed here.
      const c=cos(mesh.rotation.z),s=sin(mesh.rotation.z);
      for(const f of fire.K.flames(0,age)){
        if(!f)continue;
        const last=f.rad.length-1;
        const path=t=>{
          const v=t*last,i=Math.min(last-1,Math.floor(v)),a=v-i;
          const read=j=>f.pts[i*3+j]*(1-a)+f.pts[i*3+3+j]*a;
          const x=read(0),y=read(1);
          return [c*x+s*y,-s*x+c*y,read(2)];
        };
        const w=t=>f.rad[Math.round(t*last)];
        ribbon(path,t=>w(t)*.89,t=>mix(color,flameTip,t),t=>.93-.37*t,last);
        ribbon(path,t=>w(t)*.52,t=>mix(flameCore,color,t*t),t=>sat(1.25-t*1.35),last);
      }
    }else if(kind==='freeze'){
      for(let i=0;i<13;i++){
        const a=i*2.4,k=sat((u-hash(i)*.11)*6),h=(i===0?2.8:.65+1.48*hash(i+8))*(1-(1-k)**3);
        const dx=i===0?-.18:cos(a)*h*.53,x=.42*cos(a),y=.44*sin(a);
        const split=sat((u-.52)*2.1),w=(.1+.16*hash(i+23))*(1-split*.84);
        const base=[x+dx*split,y,.03+split*(.56+hash(i))],tip=[base[0]+dx,y,base[2]+h*(1-.65*split)];
        const point=v=>[base[0]+v.x*w,base[1]+v.y*w,base[2]+v.z*w];
        for(const [a,b,lit] of crystals[i]){
          const tint=mix(deep,hot,lit*lit);
          vertex(point(a),tint,.94);vertex(point(b),tint,.94);vertex(tip,white,1);
        }
        for(const face of [0,2]){
          const edge=point(crystals[i][face][0]);
          ray(edge[0],edge[1],edge[2],tip[0]-edge[0],tip[2]-edge[2],.021,white,.92);
        }
      }
    }else if(kind==='thunder'){
      const flick=reduced?0:Math.floor(age*9);
      // The sky strike and its two forks, plus four smaller rotated strikes
      // pointing back to the same contact. Widths come from the strike profile.
      for(let i=0;i<5;i++){
        const a=i===0?0:(i-2.5)*.94;
        for(const b of D.strikeBolt([0,0,0],5,flick+7*i)){
          const project=([x,y,z])=>{
            const h=z*(i===0?1:.32)*rise,r=x*(i===0 ? .62:.2);
            return [h*sin(a)+r*cos(a),y*.16,.08+h*cos(a)-r*sin(a)];
          };
          for(let j=1;j<b.nodes.length;j++){
            const p=project(b.nodes[j-1]),q=project(b.nodes[j]);
            const w=(i===0 ? .07:.034)*b.w*b.t[j];
            const path=t=>p.map((v,k)=>v+(q[k]-v)*(1.08*t-.04));
            ribbon(path,()=>w*3,()=>color,()=>.28,1);
            ribbon(path,()=>w,()=>hot,()=>1,1);
          }
        }
      }
    }else if(kind==='radiance'){
      for(let i=0;i<7;i++){
        const x=(i-3)*.29,h=1.65+hash(i)*1.92;
        ribbon(t=>[x,.18,.03+h*t],t=>(1-t)*.075,()=>color,t=>(1-t)*.67,2);
      }
      const rays=D.spikeTips({count:26,tilt:0,phase:.017,turn:.056,r:0,z:0,len:1.18,flick:.44,hz:1.2},[0,0,0],age,rise);
      rays.forEach(({tip},i)=>ray(0,0,1.12,tip[0],tip[1],.024+.055*hash(i+1),color,.74));
      for(let i=0;i<12;i++){
        const x=i===0?0:(hash(i)-.5)*2.4,z=i===0?1.12:.2+hash(i+19)*1.4+u*1.65;
        const k=(i===0?1.37:.08+hash(i+8)*.26)*rise*(.87+.13*sin(18*age+i));
        for(const s of [-1,1]){
          ray(x,-.2,z,0,k*s,.16*k,color,1);
          ray(x,-.2,z,.72*k*s,0,.095*k,hot,1);
        }
      }
    }else if(kind==='eclipse'){
      for(let i=0;i<10;i++){
        const a=i*tau/10-age*(1.4+hash(i)*2.1),r=(.94+1.13*hash(i+3))*(1-u*.95);
        const sweep=1.15+hash(i+8)*2.3;
        const path=t=>[cos(a+t*sweep)*r*(1-t),.18*sin(a),1.18+sin(a+t*sweep)*r*(1-t)*.67+.13*sin(10*t+i+age*10)];
        ribbon(path,t=>(.09+.24*hash(i+6))*sin(PI*t),t=>mix(bands[1],bands[2].map(v=>v*.12),t),t=>sat(3*t),18);
        ribbon(path,t=>.024*sin(PI*t),t=>mix(hot,color,t),()=>.9,18);
      }
      const radius=.53*rise*(1-u*u);
      for(let i=0;i<15;i++){
        const a=i*2.4+age*1.3,d=(.65+hash(i+3)*1.26)*(1-u);
        ray(cos(a)*d,-.24,1.15+sin(a)*d*.7,-sin(a)*.13,cos(a)*.11,.026,hot,.92);
      }
      for(let i=0;i<36;i++){
        const edge=a=>[cos(a)*radius,-.32,1.15+sin(a)*radius];
        vertex([0,-.32,1.15],[.002,0,.008],1);
        vertex(edge(i*tau/36),deep,1);vertex(edge((i+1)*tau/36),deep,1);
      }
    }
    geo.setDrawRange(0,n);
    for(const attr of [pos,ink]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
    }
  }
  return {mesh,step,fire};
}
