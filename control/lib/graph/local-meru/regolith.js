import { mulberry32 } from '../city/plan/dice.js';
// Visual strata over a read-only Z-up support surface. Local metres.
// keep returns 1 on clear routes and 0 in undisturbed terrain.
export function regolith(T,{ground,seed=714,x=0,y=0,size=80,fissures=false,keep=()=>0}={}){
  if(typeof ground!=='function'||typeof keep!=='function'||!Number.isInteger(seed)||
    ![x,y,size].every(Number.isFinite)||size<4||size>160)throw new RangeError('Invalid regolith tile');
  const lines=Array.isArray(fissures)?fissures:[];
  if((typeof fissures!=='boolean'&&!Array.isArray(fissures))||lines.some(l=>!l||
    ![l.x,l.y,l.angle,l.length,l.width].every(Number.isFinite)||l.length<=0||l.length>size||l.width<=0||l.width>.3))
    throw new RangeError('Invalid fissure traces');
  const faults=fissures?faultMap(T,x,y,size,seed,lines):null;
  const strength={value:1};
  const root=new T.Group(),batches=[];
  const rand=mulberry32(seed);
  const N=1024,scale=N/size,occlusion=new Uint8Array(N*N).fill(255);
  const ao=new T.DataTexture(occlusion,N,N,T.RedFormat);
  ao.generateMipmaps=true;ao.minFilter=T.LinearMipmapLinearFilter;ao.magFilter=T.LinearFilter;
  const bed=(a,b)=>Math.sin(.28*a+.19*b)+.63*Math.sin(.63*b-.28*a)+.42*Math.cos(.94*a+.39*b+seed);
  function contact(a,b,r,w,theta){
    const u=(a-x)*scale+N/2-.5,v=(b-y)*scale+N/2-.5;
    const s=Math.sin(theta),c=Math.cos(theta),d=r*scale*1.65;
    for(let j=Math.max(0,Math.floor(v-d));j<=Math.min(N-1,v+d);j++)
      for(let i=Math.max(0,Math.floor(u-d));i<=Math.min(N-1,u+d);i++){
        const m=((i-u)*c+(j-v)*s)/d,n=((j-v)*c-(i-u)*s)/(w*d);
        const f=Math.max(0,1-m*m-n*n);
        occlusion[j*N+i]=Math.min(occlusion[j*N+i],255-217*f*f);
      }
  }
  // Broad tilted flakes with a broken bevel and a dark buried skirt.
  function fragment(count){
    const p=[],rgb=[],rings=[[],[],[]];
    for(let i=0;i<count;i++){
      const a=(i+rand()*.39)*Math.PI*2/count,u=Math.cos(a),v=Math.sin(a),r=.8+.26*rand();
      rings[0].push([u*r*.78,v*r*.78,-1.6]);
      rings[1].push([u*r,v*r,.12+.44*rand()]);
      rings[2].push([u*r*.73+.08,v*r*.71,.8+.23*rand()+u*.18]);
    }
    function face(a,b,c,t){
      p.push(...a,...b,...c);
      for(let i=0;i<3;i++)rgb.push(t,t*.91,t*.89);
    }
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      if(count===4){
        // A clipped crown keeps even small chips from reading as spikes.
        face(rings[0][i],rings[0][j],rings[2][i],.61);
        face(rings[2][i],rings[0][j],rings[2][j],.75);
        if(i===1||i===2)face(rings[2][0],rings[2][i],rings[2][j],.98);
        continue;
      }
      for(let k=0;k<2;k++){
        const l=rings[k],h=rings[k+1],t=k ? .74 : .37;
        face(l[i],l[j],h[i],t);face(h[i],l[j],h[j],t+.1);
      }
      face(rings[2][i],rings[2][j],[.07,.01,1.02],.93+.07*rand());
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
    return g;
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
  const dummy=new T.Object3D();
  for(const [name,density,min,max,edges] of [['Plates',.25,.43,1.8,7],['Stones',1.45,.11,.59,6],['Gravel',10,.045,.19,4]]){
    const count=Math.ceil(size*size*density);
    const mesh=new T.InstancedMesh(fragment(edges),material,count);
    mesh.name=name;mesh.castShadow=edges>4;mesh.receiveShadow=true;
    let n=0;
    for(let i=0;i<count;i++){
      const a=x+size*(rand()-.5),b=y+size*(rand()-.5);
      const patch=bed(a,b),clear=Math.max(0,Math.min(1,keep(a,b,name)));
      const fade=Math.min(1,(size/2-Math.max(Math.abs(a-x),Math.abs(b-y)))/3);
      if(rand()>fade*(edges===4 ? .68 : .48)*(.86+.54*patch)*(1-clear)*(edges===4?1.6:1))continue;
      const r=(min+(max-min)*rand()**2.6)*(1-.5*clear),w=.31+rand()*.49;
      const angle=.4+.29*Math.sin(.11*b)+(rand()-.5)*(edges===7 ? .86 : 5);
      const h=r*(edges===7 ? .10+.1*rand() : edges===4 ? .16+.29*rand() : .24+.4*rand());
      const z=ground(a,b);
      if(!Number.isFinite(z))throw new RangeError('Invalid support height');
      dummy.position.set(a,b,z-.26*h);
      dummy.rotation.set(0,0,angle);
      dummy.scale.set(r,w*r,h);dummy.updateMatrix();
      mesh.setMatrixAt(n,dummy.matrix);
      const t=.047+.18*rand()**1.6;
      mesh.setColorAt(n++,new T.Color(t,t*.96,t*(.91+.36*rand())));
      contact(a,b,r,w,angle);
    }
    mesh.count=n;root.add(mesh);batches.push(mesh);
  }
  ao.needsUpdate=true;
  // Supply a dedicated clone of the terrain material. Local XY matches the tile.
  function surface(mat){
    const prev=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>cache+'|regolith'+(faults?'|fissures':'');
    mat.onBeforeCompile=function(sh,renderer){
      prev.call(this,sh,renderer);
      sh.uniforms.uDust={value:ao};sh.uniforms.uRegolithTile={value:new T.Vector3(x,y,size)};
      sh.vertexShader='varying vec2 vBed;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvBed=position.xy;');
      sh.fragmentShader='varying vec2 vBed; uniform sampler2D uDust; uniform vec3 uRegolithTile;\n'+sh.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec2 uvBed=(vBed-uRegolithTile.xy)/uRegolithTile.z+.5;
          float contactBed=texture2D(uDust,clamp(uvBed,0.,1.)).r;
          vec2 cell=mat2(48.,29.,-29.,48.)*vBed+sin(vBed.yx*61.)*.41;
          vec3 rndBed=fract(floor(cell).xyx*vec3(.1031,.11369,.13787));
          rndBed+=dot(rndBed,rndBed.yzx+19.19);
          float regolithDust=(fract((rndBed.x+rndBed.y)*rndBed.z)-.5)*(1.-smoothstep(.5,3.,length(fwidth(cell))));
          diffuseColor.rgb*=contactBed*(.94+regolithDust*.86);
        `).replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=normalize(normal+vec3(dFdx(regolithDust),dFdy(regolithDust),0.)*.42);
        `);
      if(faults){
        sh.uniforms.uFaults={value:faults};sh.uniforms.uFaultStrength=strength;
        sh.fragmentShader='uniform sampler2D uFaults; uniform float uFaultStrength;\n'+sh.fragmentShader
          .replace('#include <metalnessmap_fragment>',`
            #include <metalnessmap_fragment>
            vec2 jag=.014*sin(vBed.yx*45.+sin(vBed.xy*13.))+.023*sin(vBed.yx*16.);
            float split=texture2D(uFaults,uvBed+jag/uRegolithTile.z).r;
            float cutBed=smoothstep(.02,.75,split)*uFaultStrength;
            diffuseColor.rgb*=1.-.93*cutBed;
          `).replace('#include <normal_fragment_maps>',`
            #include <normal_fragment_maps>
            normal=normalize(normal+vec3(dFdx(cutBed),dFdy(cutBed),0.)*.98);
          `);
      }
    };
    mat.needsUpdate=true;
  }
  return {root,surface,material,showFissures(on){strength.value=on?1:0;},dispose(){
    root.removeFromParent();for(const mesh of batches){mesh.dispose();mesh.geometry.dispose();}
    material.dispose();ao.dispose();faults?.dispose();
  }};
}

// Rasterise tapered faults once in tile space. A separate dice stream preserves
// stone transforms. Widths are visual half-widths in metres.
export function faultMap(T,x,y,size,seed,lines){
  const rand=mulberry32(seed^0x51f28),n=Math.min(2048,Math.max(256,2**Math.ceil(Math.log2(size*20))));
  const scale=n/size,pixels=new Uint8Array(n*n);
  function stroke(a,b,c,d,w){
    const u=(a-x)*scale+n/2,v=(b-y)*scale+n/2;
    const dx=(c-a)*scale,dy=(d-b)*scale,r=w*scale+.75;
    for(let j=Math.max(0,Math.floor(v+Math.min(0,dy)-r));j<Math.min(n,v+Math.max(0,dy)+r);j++)
      for(let i=Math.max(0,Math.floor(u+Math.min(0,dx)-r));i<Math.min(n,u+Math.max(0,dx)+r);i++){
        const p=i+.5-u,q=j+.5-v,t=Math.max(0,Math.min(1,(p*dx+q*dy)/(dx*dx+dy*dy)));
        const dist=Math.hypot(p-t*dx,q-t*dy);
        const fade=Math.min(1,(i+.5)/16,(j+.5)/16,(n-i-.5)/16,(n-j-.5)/16);
        const value=255*fade*Math.min(1,w*scale*1.8)*Math.max(0,1-dist/r);
        pixels[j*n+i]=Math.max(pixels[j*n+i],value);
      }
  }
  function branch(a,b,angle,length,width,depth){
    let heading=angle,run=0;
    while(run<length){
      const step=Math.min(length-run,.13+rand()*.45);
      heading+=.4*(angle-heading)+(rand()-.5)*1.28;
      const c=a+step*Math.cos(heading),d=b+step*Math.sin(heading);
      const t=(run+step*.5)/length;
      const radius=width*(.62+rand()*.65)*Math.min(1,depth===2?t*6:1,(1-t)*4);
      const m=(a+c)/2+(rand()-.5)*step*.43,k=(b+d)/2+(rand()-.5)*step*.43;
      stroke(a,b,m,k,radius);stroke(m,k,c,d,radius*.89);
      if(depth>0&&rand()<.18&&t<.84)
        branch(c,d,heading+(rand()<.5?-1:1)*(.48+rand()*.85),length*(.1+.25*rand()),width*.51,depth-1);
      a=c;b=d;run+=step;
    }
  }
  for(let i=0;i<size*size/82;i++){
    const a=x+(rand()-.5)*size,b=y+(rand()-.5)*size;
    branch(a,b,.45+(rand()-.5)*1.4+(rand()<.25?1.52:0),2+rand()*9,.035+rand()*.084,2);
  }
  for(const line of lines)branch(line.x,line.y,line.angle,line.length,line.width,2);
  const map=new T.DataTexture(pixels,n,n,T.RedFormat);
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}
