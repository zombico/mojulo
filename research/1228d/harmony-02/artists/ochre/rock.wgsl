fn ochreCut(x:f32,w:f32)->vec2f{
 let r=fract(x+0.5)-0.5;
 let v=abs(r)/w;
 return vec2f(1.-smoothstep(0.18,1.15,v),sign(r)*smoothstep(0.,0.65,v)*(1.-smoothstep(0.65,1.82,v)));
}
fn bed(q:Rock)->vec3f{
 let loose=q.radius!=0.;
 let p=q.p;
 let d=q.dist;
 let a=q.faults.r-0.45;
 let b=q.chips.r-0.45;
 let g=q.grain.r-0.5;
 let f=q.faults.g;
 let chips=q.chips.g;
 let rock=select(smoothstep(0.027,0.37,q.steep+0.13*a),1.,loose);
 let nearWeight=1.-smoothstep(36.,198.,d);
 let cut=1.-smoothstep(250.,730.,d);
 let axis=vec3f(0.12,1.,-0.087);
 let joint=vec3f(0.85,-0.14,0.51);
 let u=dot(joint,p);
 let v=dot(vec3f(-0.52,0.31,0.84),p);
 let h=dot(axis,p)+1.7*sin(0.089*v+0.065*u)+0.56*sin(0.27*u-0.11*v)+0.84*a+0.19*b;
 let slip=abs(fract(0.041*u+0.024*v+0.05*a)-0.5);
 let height=h+1.52*slip;
 let lens=sin(0.35*height+0.083*u)+0.66*sin(0.31*height-0.077*v)+1.5*a;
 let oreBand=smoothstep(-0.29,0.43,lens);
 let ledge=ochreCut(0.169*height+0.14*sin(0.54*h)+0.08*a,0.046+0.00023*d);
 let split=ochreCut(0.121*u-0.17*slip+0.068*abs(fract(v*0.18)-0.5)+0.035*a,0.021+0.00019*d);
 let flake=ochreCut(1.31*h+0.34*b+0.15*g,0.074+0.0013*d);
 let beds=cut*(0.32+0.68*oreBand);
 let breaks=cut*smoothstep(-0.3,0.49,0.34-lens+2.2*b+f);
 let lamina=nearWeight*(0.39+0.61*oreBand);
 let seams=saturate(0.39*beds*ledge.x+0.31*breaks*split.x+0.22*lamina*flake.x+0.68*f+0.52*chips);
 let lip=beds*ledge.y+0.52*lamina*flake.y;
 let raw=q.n;
 let planeN=q.face*select(-1.,1.,dot(q.face,raw)>=0.);
 let n=normalize(mix(raw,planeN,select(0.075,0.29+0.13*oreBand,loose)));
 let bump=axis*(-0.64*lip+0.68*b-0.32*g)+joint*(-0.61*breaks*split.y+0.68*a+0.71*g)+vec3f(b,0.,-b)*0.87;
 let m=normalize(n+rock*(bump-n*dot(n,bump)));
 let baseLit=saturate(dot(raw,q.sun));
 let diffuse=saturate(dot(m,q.sun));
 let sky=mix(s.bounce.rgb,s.fill.rgb,smoothstep(-0.86,1.,m.y));
 let key=s.key.rgb*q.shadow;
 let bounce=sky*0.71;
 let light=key*diffuse;
 let rho=(bounce+light+0.083)/(bounce+key*baseLit+0.083);
 var c=q.c*clamp(rho,vec3f(0.48),vec3f(1.74));
 if(loose){
   let wash=smoothstep(0.44,0.96,m.y);
   let clay=mix(q.soil,q.tint,0.19-0.12*wash);
   let env=q.c/max(q.tint,vec3f(0.21))-key*baseLit;
   let fillLight=mix(bounce,clamp(env,0.55*bounce,bounce+0.23),0.43);
   c=clay*(fillLight+light*1.07)*(0.81+0.15*wash);
   c*=0.53+0.47*smoothstep(-0.074,0.29,q.foot+0.23*b);
 }
 let veins=smoothstep(0.36,0.57,0.43+a+b-0.47*chips-0.34*f);
 let bleach=vec3f(0.91,0.94,0.99)+oreBand*vec3f(0.16,0.10,0.036);
 let dust=0.94+0.11*veins+0.64*a+0.71*b+0.89*g;
 let rain=1.-0.77*seams+0.085*lip;
 let fibre=clamp(dust*rain,0.32,1.53);
 c*=mix(vec3f(1.),bleach*fibre,0.036+0.964*rock);
 let fres=1.-saturate(dot(q.eye,m));
 let glint=pow(saturate(dot(reflect(-q.sun,m),q.eye)),13.);
 c+=rock*(1.-seams)*(0.41+veins)*(light*glint*0.069+sky*fres*fres*0.033);
 let excess=max(0.,max(c.x,max(c.y,c.z))-0.8);
 let lift=q.soil*sky*(1.-smoothstep(0.025,0.17,dot(c,vec3f(0.3,0.59,0.11))));
 return (c/(1.+rock*0.84*excess)+rock*lift*0.091)*q.contactAO;
}
