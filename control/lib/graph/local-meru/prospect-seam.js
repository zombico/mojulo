// Local metres, Z up. One continuous mineral field across separate rock faces.
// The query takes an exposed point on the rock, not a subsurface ore estimate.
export function prospectSeam(T,{seed=714,ground=()=>0,richness=.9,cliffs=null}={}){
  if(!Number.isInteger(seed)||!Number.isFinite(richness)||richness<0||richness>1)throw new RangeError('Invalid seam seed or richness');
  let state=seed>>>0;
  const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const V=(...a)=>new T.Vector3(...a);
  const root=new T.Group(),positions=[],colours=[],weights=[];
  const base=ground(0,0);
  const phase=(seed%29)*.13;
  const centre=(x,y)=>5.4+.34*x+.16*y+1.04*Math.sin(.31*x+phase)+.18*Math.sin(1.47*x+.5*y)+.17*Math.sin(3.6*x+2*y)+.07*Math.sin(9*x-y);
  function sample(x,y,z){
    const h=z-base-centre(x,y);
    const a=Math.abs(h)/(.66+.25*Math.cos(.66*x)+.17*Math.sin(1.61*x+.9*y));
    const b=Math.abs(h+.23*(x+3)+.35*Math.sin(.75*x))/ .24;
    const band=Math.min(a,b);
    const exposure=Math.max(0,Math.min(1,1.45-band));
    return {exposure,metallicContent:richness*exposure};
  }
  // Convex cuts retain a cap on each side of the split. Recess the two
  // halves independently to admit light and shadow between adjacent faces.
  function cut(faces,n,k){
    const next=[],cap=[];
    for(const face of faces){
      const row=[];
      for(let i=0;i<face.length;i++){
        const p=face[i],q=face[(i+1)%face.length],a=n.dot(p)-k,b=n.dot(q)-k;
        if(a<=0)row.push(p);
        if((a>0)!==(b>0)){
          const hit=p.clone().lerp(q,a/(a-b));
          row.push(hit);
          if(!cap.some(v=>v.distanceToSquared(hit)<1e-10))cap.push(hit);
        }
      }
      if(row.length>=3)next.push(row);
    }
    if(cap.length>=3){
      const c=cap.reduce((s,p)=>s.add(p),V()).divideScalar(cap.length);
      const u=cap[0].clone().sub(c).normalize(),v=n.clone().cross(u);
      const angle=p=>Math.atan2(v.dot(p)-v.dot(c),u.dot(p)-u.dot(c));
      next.push(cap.sort((a,b)=>angle(a)-angle(b)));
    }
    return next;
  }
  function block(x,y,z){
    const p=Array.from({length:8},(_,i)=>V(i&1?x:-x,i&2?y:-y,i&4?z:-z));
    return [[0,2,3,1],[4,5,7,6],[0,1,5,4],[3,2,6,7],[0,4,6,2],[1,3,7,5]].map(f=>f.map(i=>p[i]));
  }
  function emit(faces,transform,ore=0){
    const shade=.62+.68*rnd(),warm=rnd();
    for(const face of faces){
      const f=face.map(p=>transform(p.clone()));
      const tone=shade*(.87+.24*rnd());
      for(let i=1;i<f.length-1;i++)for(const p of [f[0],f[i],f[i+1]]){
        positions.push(p.x,p.y,p.z);
        colours.push(tone*(.105+.035*warm),tone*.111,tone*(.143-.025*warm));
        weights.push(ore);
      }
    }
  }
  function split(f,axis,d,step){
    if(!f.length)return;
    if(step===0){
      const y=-rnd()*1.36;
      const verts=[...new Set(f.flat())];
      const c=verts.reduce((a,b)=>a.add(b),V()).divideScalar(verts.length);
      // Spall the most exposed corners along irregular fracture planes.
      for(let j=0;j<7;j++){
        const n=V(rnd()-.5,-rnd(),rnd()-.36).normalize();
        const edge=Math.max(...f.flat().map(v=>v.dot(n)));
        const piece=cut(f,n,edge-.05-.66*rnd());
        if(piece.length>=4)f=piece;
      }
      const rot=new T.Euler((rnd()-.5)*.29,(rnd()-.5)*.12,(rnd()-.5)*.19);
      emit(f,p=>{
        p.sub(c).applyEuler(rot).add(c);
        const a=p.x,b=p.y,h=p.z;
        p.z+=base+1.1*Math.sin(a*.53+b*.29)+.22*Math.sin(a*1.62+b*1.23)+.10*Math.sin(a*2.3+b*2.7+h);
        p.y+=y+.54*Math.cos(.71*a+.38*h)+.12*Math.sin(2.18*a-.59*h)+.14*Math.cos(1.7*h);
        p.x+=.19*Math.sin(1.36*h-.31*b)+.07*Math.sin(3.3*h+a);
        return p;
      },1);
      return;
    }
    const points=f.flat(),dots=points.map(p=>axis.dot(p)),lo=Math.min(...dots),hi=Math.max(...dots);
    const k=lo+(hi-lo)*(.34+.32*rnd());
    const gap=.008+.019*rnd();
    for(const sign of [-1,1]){
      const side=cut(f,axis.clone().multiplyScalar(sign),k*sign-gap);
      const n=d%2?V(1,.36*rnd()-.18,-.3-rnd()*.6):V(-.12-rnd()*.4,.35*rnd()-.14,1);
      split(side,n.normalize(),d+1,step-1);
    }
  }
  let cliff=block(24,11,24);
  for(const [x,y,z,k] of [[0,-1,.27,1],[-.32,0,1,12],[-.86,.14,.47,12],[.8,.2,.5,20],[0,0,-1,3],[-.42,-1,.16,6],[.33,-1,.14,6],[.04,-1,.48,4.7]])
    cliff=cut(cliff,V(x,y,z),k);
  split(cliff,V(1,.12,-.51).normalize(),0,7);
  function shard(x,y,r,tilt,stretch,ore=0){
    const z=ground(x,y)-Math.min(.14,.16*r);
    let f=block(1,.82,1);
    for(let j=0;j<6;j++){
      const a=j*2.4+rnd();
      f=cut(f,V(Math.cos(a),Math.sin(a),.35+rnd()*.93),.69+rnd()*.43);
    }
    const rot=new T.Euler(.3*rnd(),tilt,rnd()*.8-.4);
    const place=p=>p.multiply(V(r,r*.96,r*stretch)).applyEuler(rot).add(V(x,y,z));
    if(stretch>3.5 && r>5){
      // Reserve the same random palette budget as an unsplit block.
      for(let i=0;i<2+f.length;i++)rnd();
      const saved=state;
      for(let i=0;i<4;i++){
        const n=V(.47,-.13,1),k=i*.29-.46;
        const slab=cut(cut(f,n,k+.283),n.clone().negate(),-k);
        if(slab.length)emit(slab,p=>place(p.add(V(.026*Math.sin(i*5),.021*i,0))),ore);
      }
      state=saved;
    }else emit(f,place,ore);
  }
  // Broken skyline and daughter fragments, graded by distance from the face.
  shard(-31,45,6,.69,3.95);shard(-18,44,4,-.29,2.55);
  shard(17,-1,5,.41,3.9);shard(10,3,4,.79,4.3);shard(-12,5,3,.64,3.5);
  for(let j=0;j<45;j++){
    const x=-14+rnd()*35;
    shard(x,Math.max(-2.1,-6-.42*x,-6+.33*x)-rnd()*2, .52+rnd()*1.57,.47+rnd()*.41,1.32);
  }
  for(let i=0;i<60;i++)shard(-65+70*rnd(),24+28*rnd(),.5+rnd()*2.8,.34+rnd()*.65,.71+rnd()*.76);
  for(let i=0;i<1050;i++){
    const x=-18+rnd()*38,t=rnd()**2,y=Math.max(-2.1,-6-.42*x,-6+.33*x)-t*12;
    const r=.035+(.09+1.8*(1-t)**4)*rnd()**5;
    shard(x,y,r,.42+rnd()*.56,.48+.93*rnd(),Math.abs(x+10)<4&&rnd()<.22?2:0);
  }
  // Buttresses lean out over the original floor. Sloping cuts through a
  // shared volume produce real soffits and open slots between neighbouring ribs.
  const seamCount=weights.length;
  if(cliffs){
    for(const {x,y,width,depth,height,lean,rake} of cliffs){
      if(![x,y,width,depth,height,lean,rake].every(Number.isFinite) ||
        width<4||depth<4||height<4||Math.abs(lean)>1||Math.abs(rake)>1)
        throw new RangeError('Invalid cliff profile');
      const foot=ground(x,y);
      const w=width/2,d=depth/2,H=height;
      let mass=block(w,d,H);
      for(const [a,b,c,k] of [[0,0,-1,H*.55],[-.21,.12,1,H*.93],
        [.64,-.67,.18,w*.58+d*.65+H*.10],[-.7,-.68,.06,.48*w+.67*d],
        [.2,.73,.23,.8*d+.205*H],[-.69,.17,.33,.47*w+.24*H]]){
        mass=cut(mass,V(a,b,c),k);
      }
      const transform=p=>{
        const h=p.z;
        p.x+=x+rake*h+.58*Math.sin(h*.48+p.y*.2);
        p.y+=y+lean*h+.94*Math.cos(.32*p.x-.19*h);
        p.z+=foot+.8*Math.sin(p.x*.29)+.5*Math.sin(p.y*.48);
        return p;
      };
      function fracture(f,remaining){
        if(f.length<4)return;
        const vertices=[...new Set(f.flat())];
        const mid=vertices.reduce((s,p)=>s.add(p),V()).divideScalar(vertices.length);
        if(remaining===0){
          for(let j=0;j<4;j++){
            const n=V(rnd()-.5,-rnd(),rnd()-.47).normalize();
            const edge=Math.max(...f.flat().map(p=>n.dot(p)));
            const trimmed=cut(f,n,edge-.12-.91*rnd());
            if(trimmed.length>=4)f=trimmed;
          }
          const rot=new T.Euler((rnd()-.5)*.16,(rnd()-.5)*.11,(rnd()-.5)*.17);
          const slip=V((rnd()-.5)*.22,-rnd()*1.1,rnd()*.48);
          emit(f,p=>transform(p.sub(mid).applyEuler(rot).add(mid).add(slip)),1);
          return;
        }
        const n=(remaining%2?V(-.39+.29*rnd(),.27*rnd()-.13,1):
          V(1,.28*rnd()-.14,-.27-rnd()*.21)).normalize();
        const dots=vertices.map(p=>p.dot(n)),lo=Math.min(...dots),hi=Math.max(...dots);
        const k=lo+(hi-lo)*(.36+.28*rnd());
        for(const sign of [-1,1])
          fracture(cut(f,n.clone().multiplyScalar(sign),k*sign-.023),remaining-1);
      }
      fracture(mass,H>36?7:6);
      for(let i=0;i<108;i++){
        const t=rnd()**2;
        const a=x+(rnd()-.5)*width,b=y-d-9*t;
        shard(a,b,.09+(1-t)*rnd()**3*2.35,.42+rnd()*.36,.58+rnd());
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [id,data,n] of [['position',positions,3],['color',colours,3],['seamKind',weights,1]])
    g.setAttribute(id,new T.Float32BufferAttribute(data,n));
  g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});
  const mesh=new T.Mesh(g,m);
  mesh.castShadow=mesh.receiveShadow=true;
  root.add(mesh);
  const uniforms={uBed:{value:new T.Vector3(base,phase,richness)}};
  function surface(mat,land=false){
    const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'|prospect-seam-'+land;
    mat.onBeforeCompile=function(sh,r){
      prior.call(this,sh,r);
      Object.assign(sh.uniforms,uniforms);
      const io='varying vec3 vStone; varying float vKind;\n';
      sh.vertexShader=io+(land?'':'attribute float seamKind;\n')+sh.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vStone=position;
        #ifdef USE_INSTANCING
          vStone=(instanceMatrix*vec4(position,1.)).xyz;
        #endif
        vKind=${land?'-1.':'seamKind'};`);
      sh.fragmentShader=io+`
      uniform vec3 uBed;
      float stoneHash(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float grain3(vec3 p){
        vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
        return mix(mix(mix(stoneHash(i),stoneHash(i+x),f.x),mix(stoneHash(i+y),stoneHash(i+x+y),f.x),f.y),
        mix(mix(stoneHash(i+z),stoneHash(i+x+z),f.x),mix(stoneHash(i+y+z),stoneHash(i+1.),f.x),f.y),f.z);
      }
      `+sh.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=vStone;
        float xx=p.x, yy=p.y;
        float h=p.z-uBed.x-(5.4+.34*xx+.16*yy+1.04*sin(.31*xx+uBed.y)+.18*sin(1.47*xx+.5*yy)+.17*sin(3.6*xx+2.*yy)+.07*sin(9.*xx-yy));
        float band=min(abs(h)/(.66+.25*cos(.66*xx)+.17*sin(1.61*xx+.9*yy)),abs(h+.23*(xx+3.)+.35*sin(.75*xx))/.24);
        float mineral=uBed.z*(vKind>1.5?.76:vKind>.5?clamp(1.45-band,0.,1.):0.);
        float fine=1.-smoothstep(.04,.25,length(fwidth(p)));
        float mottled=grain3(p*.49);
        float grit=mix(.5,grain3(p*45.),fine);
        float flake=grain3(p*6.8);
        float strata=grain3(vec3(xx*.82,yy*.93,(h+.18*xx)*14.));
        float weather=.54*mottled+.22*flake+.24*strata;
        float splinter=grain3(p*vec3(2.,2.,6.)+vec3(0.,0.,xx*3.5));
        float vein=smoothstep(.19,.56,mineral*(.12+weather)+.35*(flake-.5)+.47*(splinter-.5)+.12*(strata-.5));
        if(mineral<.001)vein=0.;
        vec3 rock=diffuseColor.rgb;
        if(vKind<0.){
          float fan=1.-smoothstep(1.,11.,abs(yy+1.));
          rock=mix(rock,vec3(.176,.148,.146),.58+.2*mottled);
          rock*=.89+.23*grain3(vec3(xx*.24,yy*1.1,0.))-fan*.19;
          vein=0.;
        }
        float fault=abs(grain3(p*vec3(.82,.82,1.86)+vec3(0.,0.,xx*-.89))-.5);
        float fissure=(1.-smoothstep(.003,.026,fault+.021*(grit-.5)))*smoothstep(.27,.65,splinter);
        rock*=max(.09,.01+1.76*weather+.66*(grit-.5)+.28*(splinter-.5));
        if(vKind>=0.)rock*=.84-.17*fissure;
        vein*=.93-.31*fissure;
        vec3 ore=mix(vec3(.29,.18,.088),vec3(.66,.62,.57),smoothstep(.37,.60,splinter+.31*(strata-.5)));
        diffuseColor.rgb=mix(rock,ore*(.46+grit*.95),vein);
        float micro=(flake*.35+grit*.12+strata*.14+splinter*.25)*fine;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.24+.29*flake,vein);
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=.42*vein;
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(normal+vec3(dFdx(micro),dFdy(micro),0.));
      `);
    };
    mat.needsUpdate=true;
  }
  surface(m);
  function probe(hit){
    if(hit?.object!==mesh || !hit.face)return null;
    const p=mesh.worldToLocal(hit.point.clone());
    const kind=g.attributes.seamKind.getX(hit.face.a);
    if(kind===1)return sample(p.x,p.y,p.z);
    const exposure=kind===2?.76:0;
    return {exposure,metallicContent:richness*exposure};
  }
  return {root,sample,probe,surface,showCliffs(on){g.setDrawRange(0,on?weights.length:seamCount);},dispose(){root.removeFromParent();m.dispose();g.dispose();}};
}

// Survey fault, in local Z-up coordinates. Lean shifts Y and rake shifts X per unit of height.
export const SURVEY_CLIFFS=[
 // Eastern shelf, hanging ledge, cleft, dividing fin and far rim
 [19,23,39,24,40,-.48,.04],[44,21,25,28,32,-.13,.24],
 [-7,30,21,19,31,-.18,.24],[-57,29,27,28,39,-.09,.35],
 [-64,1,27,28,26,-.03,.05],[-88,45,45,34,33,-.12,.36],
 [23,65,48,30,24,0,-.15],[72,32,41,42,21,-.14,.28]
].map(([x,y,width,depth,height,lean,rake])=>({x,y,width,depth,height,lean,rake}));
