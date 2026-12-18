// Afterglow. Surface shading in linear light, followed by the drawing pass
// in display space. High alpha codes are reserved for the four roles.
export const animeWGSL = `
fn animeRole(role:i32)->bool{
 return (u32(treatment.wipe.z)&(1u<<u32(role)))!=0u;
}
fn animePaint(c:vec3f,paint:vec3f,n:vec3f,eye:vec3f,vis:f32,metal:f32,
 event:vec3f,role:i32,mark:vec3f)->vec3f{
 let night=world.high.w;
 let k=normalize(u.key.rgb+.005);
 let sky=normalize(world.low.rgb+u.ambient.rgb+.005);
 let peach=mix(vec3f(1.,.56,.27),k*1.53,.52);
 let cool=mix(vec3f(.22,.48,1.),sky,.38);
 let lamp=event/(.16+event);
 let glow=lumD(lamp);
 let sun=clamp(dot(n,u.source.xyz),-1.,1.);
 let up=n.y*.5+.5;
 if(role!=0){
   // Keep depth and shadow design but use a smaller value interval as
   // planes recede. Preserve the hour's hue in the lifted shade.
   let amount=treatment.wipe.w*array<f32,4>(0.,.69,.88,1.)[role];
   let y=lumD(c);
   let shade=mix(vec3f(.115,.167,.29),vec3f(.022,.038,.094),night);
   let mass=mix(shade,peach*.46+sky*.5,smoothstep(.0,1.,y));
   var bg=chroma(c,.42)*.50+mass*.50;
   let paper=fibreNoise(mark*vec3f(9.,21.,9.))-.5;
   bg+=paper*.021*(1.-night*.73);
   if(role==3){
    bg=mix(bg,world.low.rgb,.19);
    bg+=peach*(.15-.09*night)*smoothstep(.01,.55,y);
   }else{
    bg+=.025*up*sky+.033*lamp;
   }
   return max(vec3f(0),mix(c,bg,amount));
 }
 // A cool shadow family, a narrow warm terminator and a lit plane.
 let steel=smoothstep(.05,.45,metal);
 let bronze=smoothstep(.024,.17,paint.r-paint.b);
 let facing=(sun+.12*up)*vis+.75*glow;
 let threshold=mix(.08,.20,steel);
 let keyBand=smoothstep(threshold-.045,threshold+.04,facing);
 let turn=1.-smoothstep(.0,.085,abs(facing-threshold));
 let indigo=vec3f(.005,.011,.049);
 let mid=vec3f(.014,.105,.30);
 let alloy=mix(mid,vec3f(.33,.108,.026),bronze);
 let dye=chroma(paint,1.52);
 let shade=indigo*(.56+.5*up)+dye*cool*.32+alloy*steel*.16;
 let lit=dye*(.30+peach*.49)+alloy*(.30+.29*steel);
 let halfDir=normalize(u.source.xyz+eye);
 let sheen=dot(n,halfDir);
 let spec=smoothstep(.88,.92,sheen)*(.14+.86*smoothstep(.974,.992,sheen))*vis;
 let strip=1.-smoothstep(.022,.08,abs(reflect(-eye,n).y-.32));
 let reflection=steel*(vec3f(.09,.59,1.)*.23*strip+peach*spec*.69);
 let energy=mix(1.,.60,night);
 let light=mix(shade,lit,keyBand)*energy+reflection+.065*turn*peach;
 let warmEdge=pow(1.-clamp(dot(eye,n),0.,1.),2.7)*smoothstep(-.38,.6,sun);
 let result=.14*c+light+lamp*vec3f(.39,.21,.135)+world.land.w*warmEdge*peach;
 return result/(1.+.53*result);
}
`;

export const animeFinishWGSL = `
fn animeFinish(p:vec2i,src:vec4f,z:f32)->vec3f{
 let actor=src.a>.997;
 let emissive=src.a<.973;
 let key=normalize(style.terms.xy+vec2f(.00001));
 var total=src.rgb*2.;
 var weight=2.;
 var border=0.;
 var seam=0.;
 var rim=0.;
 var halo=vec3f(0.);
 let scale=clamp(f32(textureDimensions(paint).y)/470.,.8,2.5);
 for(var j=0;j<8;j++){
   let a=f32(j)*.785398;
   let d=vec2f(cos(a),sin(a));
   let q=p+vec2i(round(d*scale));
   let v=colour(q);
   let dz=metres(q)-z;
   let same=abs(v.a-src.a)<.002;
   let other=select(0.,1.,!same&&f32(q.x)>=style.lens.z);
   let toward=max(0.,dot(d,key));
   border=max(border,other*step(-.012,dz));
   seam=max(seam,smoothstep(.047,.16,dz)*select(0.,1.,same));
   let gain=select(0.,1.-smoothstep(.03,.17,abs(dz)),same);
   total+=v.rgb*gain;
   weight+=gain;
   let farPixel=colour(p+vec2i(round(d*scale*2.45)));
   if(actor&&farPixel.a<.997&&f32(p.x)+round(d.x*scale*2.45)>=style.lens.z){rim=max(rim,toward);}
   if(abs(farPixel.a-src.a)<.002){
    total+=farPixel.rgb*.48;
    weight+=.48;
   }
   for(var i=1;i<=3;i++){
    let tap=colour(p+vec2i(round(d*scale*f32(i*i)*2.)));
    if(tap.a>.96){
     let fire=select(0.,1.,tap.a<.973);
     halo+=(tap.rgb*max(fire,smoothstep(.79,.98,value(tap.rgb))))/f32(i);
    }
   }
 }
 let avg=total/weight;
 if(emissive){return src.rgb+.017*halo;}
 if(!actor){
   let softness=select(.52,.82,src.a<.99);
   return mix(src.rgb,avg,softness)+halo*.010;
 }
 var c=mix(src.rgb,avg,.82);
 let v=value(c);
 let cut=.082+.106*smoothstep(.135,.161,v)+.125*smoothstep(.24,.262,v)+.185*smoothstep(.386,.42,v)+.205*smoothstep(.558,.59,v)+.21*smoothstep(.72,.76,v);
 c*=mix(1.,(cut+.03)/(v+.03),.68);
 let lit=smoothstep(.18,.6,v);
 let ink=mix(vec3f(.044,.043,.113),c*.48,lit);
 c=mix(c,ink,.51*seam);
 let edgeColour=mix(vec3f(.26,.81,1.),vec3f(1.,.78,.42),smoothstep(.33,.68,style.terms.z));
 c=mix(c,edgeColour,.84*rim*style.terms.w);
 c=mix(c,ink,border*(.91-.53*rim*style.terms.w));
 return c+halo*.007;
}
`;
