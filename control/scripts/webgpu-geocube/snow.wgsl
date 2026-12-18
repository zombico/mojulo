@group(0) @binding(0) var<storage,read> field:array<vec4f>;
@group(0) @binding(1) var<uniform> scene:vec4f;
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(array(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i],0.,1.);
}
fn hash(p:vec2f)->f32{
 var q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
fn noise(p:vec2f)->f32{
 let i=floor(p);let f=fract(p);let w=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2f(1.,0.)),w.x),mix(hash(i+vec2f(0.,1.)),hash(i+1.),w.x),w.y);
}
fn sampleAt(p:vec2i)->vec4f{
 return field[clamp(p.x,0,479)+480*clamp(p.y,0,215)];
}
fn surface(p:vec2f)->vec4f{
 let q=vec2i(floor(p));let f=fract(p);
 return mix(mix(sampleAt(q),sampleAt(q+vec2i(1,0)),f.x),mix(sampleAt(q+vec2i(0,1)),sampleAt(q+1),f.x),f.y);
}
@fragment fn ground(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let cell=scene.x;let city=scene.y>.5;let uv=pos.xy/vec2f(1440,648);
 let p=uv*vec2f(480,216);let m=p*cell;
 let a=surface(p);let grain=hash(pos.xy);let ripple=noise(m*vec2f(5.,24.));
 let detail=noise(m*84.);
 let l=vec2f(-.91,-.415);
 let dx=vec2f(.78,0);let dy=dx.yx;
 let slope=vec2f(surface(p+dx).x-surface(p-dx).x,surface(p+dy).x-surface(p-dy).x)/(1.56*cell);
 let n=normalize(vec3f(-slope+.048*vec2f(ripple-.5,detail-.5),1.));
 var shadow=0.;
 for(var i=1;i<17;i++){
   let d=f32(i)*(.6+.09*f32(i));
   shadow=max(shadow,(surface(p+l*d).x-a.x)/(cell*d));
 }
 let lum=clamp(dot(n,normalize(vec3f(l,.48))),0.,1.);
 let occlusion=smoothstep(.22,.68,shadow);
 let pack=clamp(a.z/max(.001,a.y),0.,1.);
 let light=clamp(.2+1.35*lum,0.,1.)*(1.-.96*occlusion);
 var col=mix(vec3f(.48,.63,.81),vec3f(1.,.985,.929),light);
 col*=1.-.135*pack-.075*smoothstep(.01,.14,a.w-a.y);
 col+=vec3f((grain-.5)*.063+(detail-.5)*.057+(ripple-.5)*.033+step(.997,grain)*.16);
 var under=vec3f(.295,.228,.19)*(.6+.48*detail+.42*grain);
 if(city){
   under=vec3f(.19,.235,.307)*(.64+.5*detail+.23*grain);
   if(m.y<2.25){under+=.19-.08*step(.975,fract(m.x/1.2));}
   if(abs(m.y-5.72)<.055 && fract(m.x/3.)<.58){under=vec3f(.98,.78,.43);}
   col=mix(col,col*vec3f(.51,.64,.8),.64+.19*smoothstep(2.2,2.35,m.y));
   col+=vec3f(.43,.207,.048)*exp(-.7*m.y)*(.61+.39*sin(m.x*4.));
   for(var i=0;i<2;i++){
     let v=m-vec2f(1.45+11.25*f32(i),1.84);
     col+=vec3f(.53,.298,.055)*exp(-dot(v,v)*.58);
     col*=1.-.44*exp(-dot(v,v)*21.);
   }
 }
 col=mix(under,col,smoothstep(.001,.021,a.y+.007*(detail-.5)));
 col*=1.-.086*dot(uv-.5,uv-.5);
 return vec4f(col,1.);
}
