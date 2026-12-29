fn block(xy:vec2f)->vec4f{
 let t=vec2i(floor((xy+vec2f(2200,64))*.5));
 if(any(t<vec2i(0))||any(t>=vec2i(2688,1728))){return vec4f(0);}
 if(t.y>=1536){return vec4f(0,2,0,0);}
 let a=readWord(u32(t.x+2688*t.y));
 return vec4f(f32(a&511u),f32((a>>9u)&63u),f32((a>>15u)&7u),f32(a>>18u));
}
fn irBound(w:u32,c:vec3f,f:f32)->vec3f{
 let u=vec3u(w,w>>5u,w>>10u)&vec3u(31);
 return c+select(select(vec3f(u)-16.,vec3f(500),u==vec3u(31)),vec3f(-500),u==vec3u(0))/vec3f(f,6,16);
}
fn waterLight(s:Surface)->vec3f{
 let p=s.p;
 let d=s.r;
 let h=readWord(4128768u);
 let x=f32(h&8191u)-2200.;
 let y=f32((h>>13u)&4095u)-512.;
 let day=s.phase==0u;
 let a=select(select(vec3f(.121,.181,.33),vec3f(.014,.027,.065),s.phase==2u),vec3f(.32,.45,.63),day);
 if(abs(p.x-x)>21.||p.y<y-90.||p.y>y+410.||h==0u){
  var t=13.;
  for(var i=0;i<7;i++){
   let q=p+t*d;
   let b=block(q.xy);
   if(q.z<=b.x+min(9.,t*.19)*d.z && b.w>0.){
    return mist(a*.145,t,d,q.z*.5);
   }
   t=t*1.46+19.;
  }
  return mix(a*.19,sky(d),smoothstep(.015,.17,d.z));
 }
 let v=readWord(4128769u);
 var best=10000.;
 var k=0u;
 for(var i=0u;i<6u;i++){
  let high=i==5u;
  let dep=select(f32((v>>(7u*min(3u,i-1u)))&127u)/6.,f32(h>>25u)*.1,i==0u);
  let plane=select(x+sign(d.x)*dep,f32(v>>28u),high);
  let org=select(p,p.zyx,high);
  let dir=select(d,d.zyx,high);
  let inv=1./select(dir,vec3f(.00001),abs(dir)<vec3f(.00001));
  let t=(plane-org.x)*inv.x;
  let z=select(0.,x-16.,high);
  let loc=vec2f(y,z);
  let uv=floor((org.yz+t*dir.yz-loc)*vec2f(2,4));
  if(t<0.||any(uv<vec2f(0))||uv.x>=640.||uv.y>=select(64.,128.,high)){continue;}
  let off=select(i*81920u+select(0u,40960u,d.x>0.),409600u,high);
  let w=readWord(4128770u+off+u32(uv.x+640.*uv.y));
  if(w==0u){continue;}
  let c=vec3f(plane,loc+(uv+.5)*vec2f(.5,.25));
  let f=select(22.,4.,high);
  let l=(irBound(w,c,f)-org)*inv;
  let r=(irBound(w>>15u,c,f)-org)*inv;
  let b=min(l,r);
  let e=max(l,r);
  let hit=max(max(b.x,b.y),max(b.z,0.));
  if(hit<best&&hit<=min(e.x,min(e.y,e.z))){
   k=w>>30u;
   best=hit;
  }
 }
 var color=a*.083;
 if(k==2u){color=vec3f(1,.63,.295)*select(1.93,.23,day);}
 if(k==3u){color=vec3f(1,.084,.026)*select(3.13,.43,day);}
 if(k==0u){
  best=min(250.,15./max(.02,abs(d.x)));
  color=mix(a*.12,sky(d),smoothstep(23.,65.,best*d.z));
 }
 return mist(color,best,d,p.z+.5*best*d.z);
}
