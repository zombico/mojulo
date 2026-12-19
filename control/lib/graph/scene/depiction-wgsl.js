// Shared projected pigment treatment. Supply fibreNoise and a rest position in metres.
export const pigmentWGSL = `fn lumD(c:vec3f)->f32{return dot(c,vec3f(.24,.66,.1));}
fn chroma(c:vec3f,gain:f32)->vec3f{
 return max(vec3f(0),mix(vec3f(lumD(c)),c,gain));
}
fn dab(pos:vec3f,normal:vec3f)->f32{
 // Project a slanted brush along three axes. Crossfade across curved forms.
 let q=pos+vec3f(.037,.046,.031)*fibreNoise(pos*4.);
 let p=vec3f(q.x+.35*q.y,q.y-.35*q.x+.23*q.z,q.z-.32*q.y);
 let weights=normal*normal;
 return dot(weights,vec3f(fibreNoise(p*vec3f(9,52,6)),fibreNoise(p*vec3f(6,10,47)),fibreNoise(p*vec3f(6,51,10))));
}
fn paintD(c:vec3f,mark:vec3f,normal:vec3f,pixel:f32)->vec3f{
 let brush=dab(mark,normal)-.5;
 let bristle=dab(mark*2.7,normal)-.5;
 let tooth=(brush+.36*bristle)*(1.-smoothstep(.014,.043,pixel));
 let v=sqrt(max(.0005,lumD(c)));
 let block=floor((v+tooth*.139)*10.+.5)*.1;
 let wash=mix(v,block,.52)+.068*tooth;
 let tone=chroma(c,1.22)*(wash*wash+.004)/(v*v+.004);
 let paper=vec3f(.93,.83,.65);
 let stain=mix(vec3f(.92,.91,1.19),vec3f(1.11,1.02,.9),smoothstep(.12,.74,v));
 return tone*stain+paper*(.022+.042*max(0.,tooth))+.009*vec3f(.3,.42,1.);
}
`;

export const roleWGSL = `fn depict(c:vec3f,paint:vec3f,n:vec3f,view:vec3f,vis:f32,rough:f32,metal:f32,
 event:vec3f,mark:vec3f,rest:vec3f,pixel:f32,role:i32)->vec4f{
 let w=treatment.planes[role];
 if(all(w==vec4f(0))){return vec4f(c,0.);}
 var rgb=c*(1.-dot(w.xyz,vec3f(1)));
 let facing=dot(n,u.source.xyz);
 let sky=normalize(u.ambient.rgb+vec3f(.01));
 let key=normalize(u.key.rgb+vec3f(.01));
 let ambient=lumD(u.ambient.rgb);
 let lamp=min(1.,lumD(event)/(.035+lumD(paint)));
 let edge=1.-clamp(dot(view,n),0.,1.);
 let light=max(0.,facing)*vis+lamp;
 let highlight=max(0.,dot(n,normalize(view+u.source.xyz)));
 if(w.x>0.){
   // Large designed planes. The soft cloth keeps a broad light mass.
   let step1=smoothstep(.16,.22,light);
   let step2=smoothstep(.70,.76,light);
   let value=.29+.50*step1+.28*step2;
   let shadow=vec3f(.37,.45,.82)+sky*.55;
   let lit=vec3f(.54,.48,.39)+.95*key;
   let pigment=chroma(paint,1.15);
   let diffuse=pigment*value*mix(shadow,lit,step1)*(.47+.65*min(1.,ambient));
   let stripe=smoothstep(.82,.85,highlight)*(.22+.78*smoothstep(.963,.97,highlight));
   let glint=stripe*(1.-rough)*vis*(.15+metal*.9)*key;
   let rim=smoothstep(.64,.71,edge)*max(.0,facing+.27)*(.035+.31*metal);
   rgb+=w.x*(diffuse*.78+c*.29+glint+rim*key+.33*event/(1.+event)+vec3f(.012,.011,.029));
 }
 if(w.y>0.){rgb+=w.y*paintD(c,mark,rest,pixel);}
 if(w.z>0.){
   // Broad hemispheric fill, warm lit planes and cool turning edges.
   let up=.5+.5*n.y;
   let wrap=smoothstep(-.54,.88,facing)*(.32+.68*vis);
   let bounce=mix(vec3f(.66,.42,.37),sky*1.7,up);
   let form=paint*(bounce*(.15+.23*min(ambient,1.))+wrap*key*.88);
   let velvet=pow(edge,2.5)*(.085+.17*metal);
   rgb+=w.z*(chroma(mix(c,form,.56),1.29)+sky*velvet+.18*event/(1.+event)+.012);
 }
 let ink=w.w*(1.-.68*smoothstep(.32,.94,light))*(1.-.45*smoothstep(.012,.04,pixel));
 return vec4f(max(rgb,vec3f(0)),ink);
}
`;

// Called before display encoding. markPos uses the object's rest frame.
export const depictionWGSL = `
struct Treatment { planes:array<vec4f,4>, wipe:vec4f, eyes:vec4f, nose:vec4f, cheeks:vec4f, hair:vec4f }
@group(0) @binding(10) var<uniform> treatment:Treatment;
${pigmentWGSL}${roleWGSL}`;
