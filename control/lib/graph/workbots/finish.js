// Attach once to a worker's own non-indexed, flat-colour meshes. The optional
// monochrome mask belongs to the caller and may be shared by the entire crew.
// All paint coordinates are joint-local. Scene time never enters the shader.
export function industrialFinish(T, root, mask = null, frameParts = null) {
  const uniforms = {
    wearInk:{value:0}, wearLoad:{value:0}, wearLevel: {value:0}, wearDirt:{value:0}, wearSeed:{value:0},
    wearArt:{value:0}, wearRepair:{value:0}, wearDust:{value:new T.Color()},
    wearMask:{value:mask},
  };
  const materials = new Set(), oreMaterials = new Set();
  // Store the distances to the three boundaries of each triangle in metres.
  // Suppress coplanar neighbours, including diagonals and cylinder cap fans.
  root.traverse(o=>{
    if (!o.isMesh) return;
    const panel=frameParts?.get(o);
    if(frameParts && !panel)return;
    const slots=Array.isArray(o.material)?o.material:[o.material];
    const eligible=slots.filter((m,i)=>m?.isMeshStandardMaterial && (!panel ||
      (!m.map && !m.transparent && !['glow','glass','stencil','lens','optic'].includes(panel.names[i]))));
    if(!eligible.length)return;
    if(o.geometry.index)o.geometry=o.geometry.toNonIndexed();
    const g=o.geometry, a=g.attributes.position, edges=new Map();
    const d=new Float32Array(3*a.count), meta=new Float32Array(4*a.count);
    const key=v=>v.toArray().map(x=>Math.round(1e4*x)).join(',');
    const part=o.parent.name;
    const contact=['jaw','grip','carriage','saddle'].includes(part);
    const heat=part==='pod';
    // Material zones on the local frame of each rigid assembly.
    const zone=panel?.zone||({mule:1,habitat:2,limpet:3,cell:4,radiator:5,candle:6})[part]||0;
    const replace=(part==='boom'||part==='pod')&&o.parent.position.x>0;
    for(let i=0;i<a.count;i+=3) {
      const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,i+j));
      const n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
      const area=n.length();
      n.normalize();
      const coords=v.map(key);
      for(let j=0;j<3;j++){
        const b=(1+j)%3,c=(2+j)%3;
        const id=[coords[b],coords[c]].sort().join('|');
        const other=edges.get(id);
        if(other && other.n.dot(n)>.9998){
          for(let h=0;h<3;h++){
            d[(other.i+h)*3+other.j]=9;
            d[(i+h)*3+j]=9;
          }
        } else {
          edges.set(id,{i,j,n});
          d[(i+j)*3+j]=area/Math.max(.0001,v[b].distanceTo(v[c]));
        }
        meta.set([contact?1:0,heat?1:0,zone,replace?1:0],(i+j)*4);
      }
    }
    if(g.userData.oreRanges) eligible.forEach(m=>oreMaterials.add(m));
    for(const [start,count] of g.userData.oreRanges||[]) {
      for(let k=start;k<start+count;k++) meta[k*4+2]=part==="ore-pallet" ? -1 : -2;
    }
    g.setAttribute('wearDistance',new T.BufferAttribute(d,3));
    g.setAttribute('wearPart',new T.BufferAttribute(meta,4));
    eligible.forEach(m=>materials.add(m));
  });
  for(const m of materials) {
    const prior=m.onBeforeCompile, cache=m.customProgramCacheKey();
    const ore=oreMaterials.has(m);
    m.customProgramCacheKey=()=>cache+'|industrial-finish-2'+(ore?'|ore':'');
    m.onBeforeCompile=function(s,r){
      prior.call(this,s,r);
      Object.assign(s.uniforms,uniforms);
      const vary='varying vec3 wd, wp, wn; varying vec4 wr;\n';
      s.vertexShader=vary+'attribute vec3 wearDistance; attribute vec4 wearPart;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        wd=wearDistance; wp=position; wn=normal; wr=wearPart;
      `);
      // Layering follows the payload, independent of world motion and paint wear.
      if(ore)s.defines={...s.defines,WORKER_ORE:1};
      s.fragmentShader=vary+`
      uniform float wearInk, wearLoad, wearLevel, wearDirt, wearArt, wearRepair, wearSeed;
      uniform vec3 wearDust;
      uniform sampler2D wearMask;
      float wHash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float wNoise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+1.),f.x),f.y);
      }
      `+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 an=abs(wn);
        vec2 uv=an.z>max(an.x,an.y)?wp.xy:(an.x>an.y?wp.yz:wp.xz);
        uv+=vec2(wearSeed,wearSeed*.71);
        float px=max(.001,length(fwidth(uv)));
        float detail=1.-smoothstep(.025,.13,px);
        float dist=min(wd.x,min(wd.y,wd.z));
        float macroN=wNoise(uv*3.1);
        float grain=wNoise(uv*47.);
        float n=mix(.48,grain,detail)*.45+wNoise(uv*13.)*.35+macroN*.2;
        float stroke=wNoise(vec2(uv.x*4.,uv.y*132.+uv.x*21.));
        float art=0.;
        if(wearArt>.5) art=texture2D(wearMask,uv*.49).r;
        float fleck=max(0.,art-.135)*detail;
        float enamel=smoothstep(.12,.42,max(diffuseColor.r,diffuseColor.b));
        float yellow=smoothstep(.18,.4,diffuseColor.r-diffuseColor.b);
        float repair=wr.w*wearRepair*yellow;
        float level=wr.z<0.?0.:wearLevel;
        float dirt=wr.z<0.?0.:wearDirt;
        float use=level*(1.+.19*wr.x)*(1.-.75*repair);
        float border=1.-smoothstep(.004,.078+px,dist);
        float rub=1.-smoothstep(0.,.026+px*.5,dist);
        float pit=use*(.49*border+.21*rub+.61*n+fleck*.92+.055*wr.x);
        float bare=smoothstep(.595,.71,pit)*(.26+.74*detail);
        float scoring=smoothstep(.81,.97,stroke)*detail*use*(.17+.6*wr.x);
        float exposed=clamp(bare+scoring,0.,1.);
        float dust=dirt*(float(wr.z==1.)*(1.-smoothstep(.2,1.65,wp.z))+.28*wr.x+.09)*(.25+.75*macroN);
        float baked=level*wr.y*(1.-smoothstep(-.83,-.14,wp.z));
        float soil=dirt*(.12+.32*(1.-macroN)+.55*border+.66*fleck+.2*wr.x);
        // Larger-scale deposits stay readable beyond the range of enamel chips.
        float scale=wr.z>=7.?1.:(wr.z>=5.?4.:(wr.z==2.||wr.z==3.?1.8:1.));
        vec2 field=uv/scale;
        float cloud=wNoise(field*1.43)*.60+wNoise(field*5.6)*.26+macroN*.14;
        float grit=smoothstep(.35,.81,cloud+fleck*.43+(n-.5)*.27);
        float line=wNoise(field*vec2(2.3,29.));
        float seam=.12+border*.39+.16*wr.x+.24*wr.y;
        if(wr.z==2.){
          // Pressure collars, sill edges, lower hull and the original end cap.
          float ring=abs(mod(wp.y-8.5,5.)-2.5);
          seam+=.70*(1.-smoothstep(.12,.66,ring))+.38*(1.-smoothstep(-2.6,.2,wp.z));
          seam+=.32*(1.-smoothstep(.0,.34,abs(abs(wp.z-.21)-.76)))*an.x;
        }else if(wr.z==3.){
          seam+=.58*(1.-smoothstep(0.,3.5,wp.z))+.39*(1.-smoothstep(0.,.58,abs(wp.z-6.2)));
          if(wp.y>8.5&&wp.z<1.1) seam+=.34*smoothstep(2.,2.6,abs(wp.x));
        }else if(wr.z==4.){
          seam+=.46*(1.-smoothstep(.05,.24,abs(abs(wp.x)-.64)))+.23*abs(wn.z);
        }else if(wr.z==5.){
          seam+=.61*(1.-smoothstep(0.,12.,wp.y))+.27*abs(wn.y);
        }else if(wr.z==6.){
          seam+=.55*(1.-smoothstep(0.,14.,wp.z));
        }else if(wr.z==1.){
          seam+=.43*(1.-smoothstep(.12,1.8,wp.z));
        }
        float load=wr.z<0.?0.:wearLoad;
        if(wr.z==4.)load*=.74;
        if(wr.z>=5.)load*=.72;
        if(wr.z>=7.){
          // Armour, working limbs, boots, hot pack. Keep paint identity at range.
          float leg=float(wr.z==9.), pack=float(wr.z==10.);
          float highVis=smoothstep(.1,.45,diffuseColor.r-diffuseColor.b);
          float abrasion=1.-mix(.35,.06,wearRepair)*highVis;
          load*=abrasion*(.72+.68*leg+.25*pack);
          dust+=dirt*(leg*.43+.065)*grit;
          soil*=abrasion*(.57+.36*leg);
          baked=pack*level*smoothstep(.32,.93,-wn.y)*(.23+.55*cloud);
          exposed*=abrasion*(.59+.41*detail);
          if(wr.z==8. || leg>.5)exposed+=.24*scoring;
          exposed=min(1.,exposed*(1.+.36*wearRepair));
          pit*=.91-.11*highVis;
        }
        float deposit=clamp(load*(grit*.73+seam*(.46+.76*cloud)+line*.12+fleck*.3),0.,.94);
        float erosion=level*(n-.5+fleck)*detail;
        vec3 alloy=mix(vec3(.083,.072,.067),vec3(.42,.45,.48),smoothstep(.35,.69,n+rub*.19));
        vec3 undercoat=vec3(.12,.094,.069);
        vec3 paint=mix(diffuseColor.rgb,vec3(.81,.78,.65),repair);
        // Stencilled work zones under the top wear layer. Keep clear of glazing.
        if(wr.z==2. && an.x>.62 && wp.z>1.05 && wp.z<2.31){
          float t=wp.z-.115*(wp.y-16.);
          float stripe=step(1.20,wp.z)*step(wp.z,1.60)+step(1.68,wp.z)*step(wp.z,1.78);
          float gap=step(11.45,wp.y)*step(wp.y,13.47);
          float chevrons=step(.48,fract((wp.y-.50*t)*2.));
          float ink=mix(stripe,chevrons*step(1.2,wp.z)*step(wp.z,1.78),gap);
          paint=mix(paint,vec3(.72,.225,.023),ink*wearInk*enamel);
        }
        if(wr.z==3. && abs(wp.x)>3.79 && abs(wp.x)<4.71 && wp.y>9.1 && wp.z<2.25){
          float ink=step(.5,fract(wp.z*1.36-abs(wp.x)*.83));
          paint=mix(paint,vec3(.025,.026,.029),ink*wearInk);
        }
        paint*=1.+use*(.36*(macroN-.48)+.6*(n-.49)-1.05*fleck);
        paint=mix(paint,vec3(.055,.038,.028),min(.83,soil+baked*.72));
        paint=mix(paint,undercoat,smoothstep(.52,.605,pit)*detail*enamel);
        paint=mix(paint,alloy,exposed);
        paint=mix(paint,wearDust,clamp(dust,0.,.75));
        vec3 fines=mix(vec3(.026,.022,.025),wearDust*.56,clamp(.16+line*.29+n*.53-seam*.31,0.,1.));
        diffuseColor.rgb=mix(paint,fines,deposit*(1.-.65*exposed));
        #ifdef WORKER_ORE
          float veinOre=0., reliefOre=0.;
          if(wr.z<0.){
            vec2 plane=wp.xy+vec2(.53,-.74)*wp.z;
            float split=wNoise(plane*7.8);
            float oreZ=wp.z+(wr.z< -1.5 ? 1.12 : 0.);
            float bed=oreZ-.29*wp.x+.15*wp.y+.19*wNoise(plane*3.2)+.043*split;
            float layer=wNoise(vec2(plane.x*6.,bed*39.));
            float seamOre=min(abs(bed-1.37),abs(bed-1.54+.13*wp.x)*2.5);
            float gritOre=.54*grain+.28*layer+.18*split;
            veinOre=(1.-smoothstep(.012,.078+px*.38,seamOre))*
              smoothstep(.34,.64,gritOre+.12*macroN)*(.52+.48*detail);
            float edgeOre=(1.-smoothstep(.001,.026+px*.3,dist))*detail;
            float crack=(1.-smoothstep(.002,.036,abs(split-.49)))*smoothstep(.35,.7,layer);
            vec3 stone=diffuseColor.rgb*(.18+1.18*gritOre+.38*macroN+.18*edgeOre-.33*crack);
            stone*=.49+.51*smoothstep(.39,.89,oreZ);
            vec3 mineral=mix(vec3(.34,.21,.115),vec3(.64,.58,.49),layer);
            diffuseColor.rgb=mix(stone,mineral*(.5+.86*grain),veinOre);
            reliefOre=detail*(gritOre+.14*edgeOre-.32*crack);
          }
        #endif
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.31*deposit+.32*dust+.2*soil-.39*exposed-.11*erosion,.18,1.);
        #ifdef WORKER_ORE
          if(wr.z<0.) roughnessFactor=mix(.91,.45,veinOre);
        #endif
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=mix(metalnessFactor,.84,exposed)*(1.-.55*min(1.,dust+deposit));
        #ifdef WORKER_ORE
          if(wr.z<0.) metalnessFactor=.36*veinOre;
        #endif
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(normal+vec3(dFdx(erosion),dFdy(erosion),0.)*.32);
        #ifdef WORKER_ORE
          if(wr.z<0.) normal=normalize(normal+vec3(dFdx(reliefOre),dFdy(reliefOre),0.)*.58);
        #endif
      `);
    };
    m.needsUpdate=true;
  }
  return function setFinish({condition='factory',age=.72,grime=0,markings=false,maintenance=.62,seed=107,environment='main-belt',art=false}={}){
    const amount=condition==='factory'?0:condition==='veteran'?1:.8;
    uniforms.wearLevel.value=amount*age;
    uniforms.wearInk.value=markings?1:0;
    uniforms.wearLoad.value=condition==='factory'?0:grime;
    uniforms.wearDirt.value=amount*age*(1-.73*maintenance);
    uniforms.wearRepair.value=condition==='veteran'?1:0;
    uniforms.wearSeed.value=(seed%997)*.117;
    uniforms.wearDust.value.setHex(environment==='mars'?0xa75d3d:0x908d8a);
    uniforms.wearArt.value=art&&mask?1:0;
  };
}


// Bind to the rigid chassis before attaching effects. Keep joint positions,
// emissive inserts, decals and the articulated nozzle assemblies untouched.
export function frameFinish(T,root,fig,bones,finish,mask=null,command=false){
  const parts=new Map(), owned=new Map();
  for(const [i,bone] of bones.entries()){
    if(!bone)continue;
    const id=fig.bones[i].id;
    const zone=id==='booster'?10:/^(foot|shin)/.test(id)?9:/^(thigh|arm)/.test(id)?8:7;
    bone.traverse(o=>{
      if(!o.isMesh || o.userData.pulseHardware)return;
      // Stock plates can share a paint pot across rigs. Own the hook per
      // chassis so a second crew member cannot stack shaders on the first.
      const m=o.material;
      if(m?.isMeshStandardMaterial && !m.map && !m.transparent){
        if(!owned.has(m)){
          const copy=m.clone();
          copy.onBeforeCompile=m.onBeforeCompile;
          copy.customProgramCacheKey=m.customProgramCacheKey;
          owned.set(m,copy);
        }
        o.material=owned.get(m);
      }
      parts.set(o,{zone,names:Array.isArray(o.material)?fig.parts[i]?.form?.mats||[]:[]});
    });
  }
  const set=finish(T,root,mask,parts);
  return (condition='worked')=>set({condition,age:condition==='veteran'?.98:command?.83:.84,
    grime:condition==='veteran'?.84:command?.49:.61,maintenance:condition==='veteran'?.48:command?.72:.55,art:!!mask,seed:command?303:107});
}
