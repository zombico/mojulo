fn slateHash(i:vec3f)->f32 {
 var a=fract(i*vec3f(0.1031,0.11369,0.13787));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}

// Piecewise planar height and its exact gradient on a tetrahedral grid.
fn slateField(p:vec3f,r:vec3f)->vec4f {
 let x=p*r;
 let t=x+dot(x,vec3f(0.3333333));
 let i=floor(t);
 let f=fract(t);
 let g=vec3f(step(f.y,f.x),step(f.z,f.y),1.-step(f.z,f.x));
 let j=min(g,1.-g.zxy);
 let k=max(g,1.-g.zxy);
 let a=slateHash(i);
 let b=slateHash(i+j);
 let c=slateHash(i+k);
 let d=slateHash(i+1.);
 let m=j*(b-a)+(k-j)*(c-b)+(1.-k)*(d-c);
 return vec4f((m+(d-a)/3.)*r,a+dot(f,m)-0.5);
}

fn bed(q:Rock)->vec3f {
 let loose=q.radius!=0.;
 let stone=q.radius>0.;
 let wall=select(smoothstep(0.025,0.32,q.steep),1.,loose);
 if(wall<=0.){return q.c*q.contactAO;}
 let d=q.dist;
 let closeUp=1.-smoothstep(23.,110.,d);
 let mid=1.-smoothstep(95.,455.,d);
 let gap=1.-smoothstep(170.,535.,d);
 let g=q.grain.r-0.5;
 let chip=q.chips.r-0.45;
 let f=q.faults.r-0.45;
 let dust=smoothstep(0.38,0.94,q.n.y+0.64*g+0.34*chip);
 let foot=select(1.,smoothstep(-0.06,0.37,q.foot+0.09*chip),stone);
 let solid=wall*(1.-0.38*dust);
 let p=q.p;
 let a=slateField(p,vec3f(0.062,0.14,0.081));
 // Deflect younger breaks across the old ones.
 let b=slateField(p+17.+a.w*vec3f(2.5,-1.4,3.25),vec3f(0.35,0.73,0.31));
 var c=vec4f(0.);
 if(closeUp>0.){
  c=slateField(p-26.+b.w*vec3f(-0.71,0.34,0.6),vec3f(1.93,3.9,1.7));
 }
 let axis=vec3f(0.155,1.,-0.094);
 let h=dot(p,axis)+2.4*a.w+0.42*b.w+0.22*f;
 let layer=sin(0.77*h)+0.51*sin(1.83*h+1.3*a.w);
 let seam=1.-smoothstep(0.03,0.22,abs(layer+0.17-0.38*f-0.23*chip));
 let ledge=gap*(smoothstep(-0.04,0.24,layer)-smoothstep(0.24,0.61,layer));
 // Thin laminae shear off in the more exposed beds.
 let tilt=axis+2.4*a.xyz+0.31*b.xyz;
 let lamina=sin(7.28*h+2.1*layer)+0.49*sin(16.37*h-0.8);
 let fissure=closeUp*smoothstep(-0.82,0.12,layer+0.29*b.w)*
  (1.-smoothstep(0.04,0.46,abs(lamina+0.3*c.w+chip)));
 let flake=mid*(1.-smoothstep(0.01,0.095,abs(b.w+0.16*f+0.1*chip)));
 let breakage=smoothstep(0.095,0.66,q.faults.g+0.21*b.w*mid);
 let cuts=smoothstep(0.12,0.71,q.chips.g+0.36*g);
 let cavity=clamp(1.-0.41*breakage-0.34*cuts-0.31*gap*seam-0.32*fissure-0.14*flake,0.32,1.);
 let mass=2.45*a.xyz+(0.51*mid+0.31*flake)*b.xyz+0.092*closeUp*c.xyz;
 let edge=tilt*(0.31*ledge-0.21*seam*gap-0.28*fissure);
 let fleck=vec3f(g-chip,chip+g,f-g)*0.62;
 // A dark kerf with pale broken shoulders.
 let fracture=q.faults.g+0.44*q.chips.g+0.22*b.w*mid;
 let rim=(smoothstep(0.08,0.19,fracture)-smoothstep(0.19,0.38,fracture))*
  smoothstep(-0.16,0.16,g+chip+0.41*a.w);
 let raw=normalize(mix(q.n,q.face,select(0.085,0.29,stone)));
 let grad=(mass+edge+fleck+0.36*rim*vec3f(0.46,1.,0.31))*solid;
 let n=normalize(raw+grad-raw*dot(raw,grad));
 let top=saturate(dot(n,q.sun));
 let light=s.key.rgb*q.shadow;
 let sky=mix(s.bounce.rgb,s.fill.rgb,smoothstep(-0.85,0.96,n.y));
 let direct=light*top*(0.68+0.38*smoothstep(-0.24,0.22,dot(raw,q.sun)));
 let wrap=s.fill.rgb*(0.085+0.115*pow(1.-saturate(dot(n,q.eye)),3.));
 let albedo=mix(q.soil,clamp(q.tint,vec3f(0.18),vec3f(0.67)),select(0.,0.145,loose));
 let fresh=albedo*mix(vec3f(0.87,0.87,0.9),vec3f(1.026,1.005,0.981),dust+0.05);
 let relit=fresh*(direct+0.64*sky+wrap);
 let sheen=pow(saturate(dot(reflect(-q.sun,n),q.eye)),13.);
 let grain=clamp(1.015+0.24*rim+0.42*f+0.53*chip+0.87*g+0.43*a.w+0.42*mid*b.w+0.52*closeUp*c.w+0.13*ledge,0.58,1.46);
 let patina=vec3f(1.)+vec3f(0.073,0.017,-0.043)*(layer*gap+chip+0.44*lamina*closeUp);
 var rgb=mix(q.c,relit,select(0.62*wall,0.9,loose));
 rgb+=(0.075+0.13*rim)*direct*sheen*wall;
 rgb*=mix(vec3f(1.),grain*patina*cavity,solid);
 rgb-=0.53*max(vec3f(0.),rgb-0.79)*wall;
 return max(rgb,vec3f(0))*select(q.contactAO,1.,loose)*(0.46+0.54*foot);
}
