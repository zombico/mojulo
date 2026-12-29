fn block(xy:vec2f)->vec4f{
 let t=vec2i(floor((xy+vec2f(2200,64))*.5));
 if(any(t<vec2i(0))||any(t>=vec2i(2688,1728))){return vec4f(0);}
 var j=t.x/2+1344*(t.y/2);
 if(t.x>=960&&t.x<1728&&t.y<768){j=1161216+t.x - 960+768*t.y;}
 let a=readWord(u32(j));
 return vec4f(f32(a&511u),f32((a>>9u)&63u),f32((a>>15u)&7u),f32(a>>18u));
}
fn end3(w:u32,c:vec3f)->vec3f{
 let v=vec3u(w,w>>5u,w>>10u)&vec3u(31);
 return c+select(select(vec3f(v)-16.,vec3f(88),v==vec3u(31)),vec3f(-88),v==vec3u(0))/vec3f(21,21,8);
}
fn waterLight(s:Surface)->vec3f {
 let d=s.r;let p=s.p;
 let m=readWord(1751040u);
 let origin=vec2f(f32(m&8191u)-2212.,f32((m>>13u)&4095u)-192.);
 let rz=1./select(d,vec3f(.000001),abs(d)<vec3f(.000001));
 var rangeM=5000.;var mat=0u;
 for(var i=0u;i<7u;i++){
  let z=select(f32(m>>25u)*.1+(f32(i)-3.5)*.29,1.48,i==0u);
  let uv=floor((p.xy+(z-p.z)*rz.z*d.xy-origin)*8.);
  if(d.z<=0.||any(uv<vec2f(0))||any(uv>=vec2f(192,2048))){continue;}
  let w=readWord(1751041u+393216u*i+u32(uv.y*192.+uv.x));
  if(w==0u){continue;}
  let c=vec3f(origin+(uv+.5)/8.,z);
  let l=(end3(w,c)-p)*rz;let h=(end3(w>>15u,c)-p)*rz;
  let a=min(l,h);let b=max(l,h);
  let t=max(0.,max(a.x,max(a.y,a.z)));
  if(t<rangeM&&t<=min(b.x,min(b.y,b.z))){mat=w>>30u;rangeM=t;}
 }
 let day=s.phase==0u;
 let amb=select(select(vec3f(.121,.181,.33),vec3f(.014,.027,.065),s.phase==2u),vec3f(.32,.45,.63),day);
 var c=amb*.085;
 if(mat==2u){c=vec3f(1,.63,.295)*select(1.93,.23,day);}
 if(mat==3u){c=vec3f(1,.084,.026)*select(3.13,.43,day);}
 if(mat==0u){
 rangeM=min(220.,14./max(.01,abs(d.x)));
 c=mix(c,sky(d),smoothstep(32.,75.,rangeM*d.z));
 }
 return mist(c,rangeM,d,p.z+.5*d.z*rangeM);
}
