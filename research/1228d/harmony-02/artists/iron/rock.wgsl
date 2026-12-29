fn ironCut(x:f32,w:f32)->vec3f{
 let d=fract(x+.5)-.5;
 let h=abs(d);
 let inner=1.-smoothstep(.012,w,h);
 let lip=smoothstep(.014,w,h)*(1.-smoothstep(w,.21+w,h));
 return vec3f(-clamp(d*28.,-1.,1.)*(lip+.48*inner),inner,lip);
}
fn bed(q:Rock)->vec3f{
 let stone=q.radius!=0.;
 let a=q.faults.r-.45;
 let b=q.chips.r-.45;
 let g=q.grain.r-.5;
 let f=smoothstep(.08,.54,q.faults.g);
 let m=smoothstep(.1,.59,q.chips.g);
 let n=normalize(mix(q.n,q.face,select(.11,.23,stone)));
 let wall=select(smoothstep(.047,.375,q.steep),.7+.3*q.steep,stone);
 let fine=1.-smoothstep(42.,232.,q.dist);
 let broad=1.-smoothstep(340.,1090.,q.dist);
 let p=q.p;
 let dip=vec3f(.143,1.,-.184);
 let crosscut=vec3f(.72,.31,.59);
 let u=dot(p,crosscut);
 let v=dot(p,dip)+3.6*sin(.048*u)+1.37*sin(.111*p.z-.036*p.x);
 let fold=v*.144+.184*sin(.384*v+.03*u)+.38*a+.093*b;
 let bed1=ironCut(fold,.102+.055*f);
 let bed2=ironCut(v*1.19+.47*fold+.73*a+.36*b+.12*g,.126);
 let split=ironCut(.097*u+.112*sin(v*.87)+.69*a+.19*b,.061);
 let breakup=.52+.48*smoothstep(-.12,.11,a+.06*sin(v*.57));
 let big=bed1*broad*breakup;
 let small=bed2*fine*(.53+.38*big.z+.4*m);
 let joint=split*broad*(.46+.54*f);
 let crag=.57*big.x+.58*small.x;
 let relief=crag*dip+.56*joint.x*crosscut+
  vec3f(.84*a-.83*g,.78*b+.34*a,.76*g-.65*b);
 let micro=normalize(n+wall*(relief-n*dot(n,relief)));
 let cav=saturate(.52*big.y+.33*small.y+.45*joint.y+.47*f+.38*m);
 let ridge=.13*big.z+.115*small.z+.09*joint.z;
 let flake=clamp(.91*a+.84*b+.94*g,-.38,.34);
 let schist=sin(v*.87+.025*u+.6*a)+.47*sin(v*1.93-.09*p.x);
 let pale=smoothstep(.19,.51,g+.61*b+.33*a);
 let ironHue=vec3f(.045,.002,-.037)*schist+vec3f(-.029,.003,.025)*f;
 let paint=vec3f(1.+ridge+.112*schist+.14*pale+
  flake*select(.54,1.,stone))+ironHue;
 let strata=mix(vec3f(1.),paint,wall)*(1.-.68*cav*wall);
 let light=s.key.rgb*q.shadow;
 let sun=saturate(dot(micro,q.sun));
 let ironDome=mix(s.bounce.rgb,s.fill.rgb,smoothstep(-.87,.98,micro.y));
 let soft=.68*ironDome+vec3f(.02,.019,.024);
 let dust=saturate(dot(micro,q.eye));
 let fres=pow(1.-dust,3.);
 let polish=pow(saturate(dot(reflect(-q.eye,micro),q.sun)),14.);
 let sparkle=light*sun*polish*(.048+.14*pale+.036*fres);
 var rgb=q.c;
 if(stone){
  let heel=smoothstep(.012,.316,q.foot+.092*b+.053*g);
  let ash=smoothstep(.48,.98,micro.y+.68*g+.31*b);
  let grey=dot(q.tint,vec3f(.3,.59,.11));
  let tint=clamp(q.tint-vec3f(grey),vec3f(-.09),vec3f(.09));
  let albedo=q.soil*(.77+.16*ash+.09*grey)+.21*tint;
  rgb=albedo*(soft+light*sun*1.1)+sparkle+.039*ironDome*fres;
  rgb=mix(rgb,q.c,.086)*(.45+.55*heel);
 }else{
  let before=saturate(dot(n,q.sun));
  let ratio=(soft+light*sun)/(soft+light*before);
  rgb*=clamp(mix(vec3f(1.),ratio,.81),vec3f(.45),vec3f(1.68));
  rgb+=wall*(.65*sparkle+.021*ironDome*fres);
 }
 let rock=max(vec3f(0.),rgb*strata);
 let peakValue=max(rock.r,max(rock.g,rock.b));
 return q.contactAO*rock/(1.+wall*.59*max(0.,peakValue-.76));
}
