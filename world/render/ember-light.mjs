// 25L's world-space noise, relief, contact and aerial perspective adapted
// to the pass palette. No time input, so exact still reuse remains valid.
const {exp,floor,sqrt,abs,min,max}=Math
const sat=v=>min(1,max(0,v)),frac=v=>v-floor(v),mix=(a,b,t)=>a+(b-a)*t
function ramp(a,b,v){const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
function hash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)
  n=Math.imul(n^(n>>>13),1274126177)
  return ((n^(n>>>16))&65535)/65535
}
function noise(x,y){
  const u=floor(x),v=floor(y),s=ramp(0,1,x-u),t=ramp(0,1,y-v)
  return mix(mix(hash(u,v),hash(u+1,v),s),mix(hash(u,v+1),hash(u+1,v+1),s),t)
}
function fb(x,y){return .56*noise(x,y)+.27*noise(x*2.15,y*2.15)+.12*noise(x*4.5,y*4.5)+.05*noise(x*10,y*10)}
const byte=x=>Math.round(255*sat(x))
function rgb(r,g,b){return byte(r)<<16|byte(g)<<8|byte(b)}
export function alpine(m,color,x,y,z,eye){
  const X=x-eye[0],Y=y-eye[1],Z=z-eye[2],d=sqrt(X*X+Y*Y+Z*Z)
  const a=X/d,b=Y/d,c=Z/d
  const sun=max(0,(.406*a+b+.36*c)/1.137732)
  const glow=sun**16
  if(m===9){
    const t=ramp(-.06,.64,c)**.68
    let r=mix(1,.15,t),g=mix(.74,.29,t),bl=mix(.48,.54,t)
    const u=a*6+b*3,v=c*15+b*2.1
    const f=fb(u,v)+.055*noise(u*9,v*9)+.032*noise(u*30,v*30)
    const cloud=ramp(.49,.69,f)*ramp(-.04,.16,c)*.84
    r=mix(r,.86+.16*f,cloud);g=mix(g,.41+.48*f,cloud);bl=mix(bl,.52+.14*f,cloud)
    const halo=glow*.36+.39*sun**180,rim=ramp(.9966,.9969,sun)
    return rgb(mix(r+halo,1,rim),mix(g+halo*.57,1,rim),mix(bl+halo*.16,.83,rim))
  }
  if(m===10){
    const wave=fb(x*1.8,y*15)+.24*noise(x*4,y*44)
    const glint=ramp(.72,.9,wave)*(.23+glow)
    const rim=(1-abs(c))**3
    return rgb(.045+.18*wave+.38*rim+glint,.27+.29*wave+.19*rim+glint*.82,.31+.35*wave+.1*rim+glint*.56)
  }
  const u=x+.61*y,v=z+.27*y+.23*x
  const f=fb(u*2.4,v*2.4),grain=noise(u*117,v*117)
  let k=.77+f*.27+grain*.16
  if(m===2||m===7){
    const A=m===7?x:u,B=m===7?y:v
    const board=floor(B*3)
    const split=fb(A*2.7,B*76+5*f)
    k=.58+.42*f+.37*split+.13*grain+.16*hash(board,33)
    if(m===7){
      const cross=frac((A+hash(board,41)*5)*.44)
      k*=.65+.35*ramp(0,.009,min(cross,1-cross))
      k*=1-.35*ramp(1.18,1.92,abs(x))
    }
  }else if(m===8){
    const s=frac(x*1.55+floor(y*2.75)*.5+.02*f),t=frac(y*2.75+.03*f)
    k*=.6+.43*ramp(0,.062,min(s,1-s,t,1-t))
  }else if(m===5||m===4){
    k=.57+.65*f+.22*grain+.18*noise(u*16,v*16)
  }else if(m===6)k*=.63+.37*ramp(.01,.2,frac((x+y)*8))
  let r=(color>>16)/255*k,g=(color>>8&255)/255*k,bl=(color&255)/255*k
  const contact=1-.29*exp(-abs(z)*5)
  if(m===3){
    const paper=.78+.22*ramp(.025,.105,frac(z*17))
    r=1.24;g=(.8+.22*f)*paper;bl=(.28+.34*f)*paper
  }else{
    const ao=m===7||m===8?1:contact
    r*=ao*1.1;g*=ao*.93;bl*=ao*.98
  }
  const mist=1-exp(-max(0,d-3)*(m===4?.043:.018))
  const flare=.18*glow
  return rgb(mix(r,.8,mist)+flare,mix(g,.59,mist)+flare*.59,mix(bl,.62,mist)+flare*.16)
}

// Same field and transfer functions in the native fragment and capture passes.
export const alpineShader=`
fn passHash(q:vec2f)->f32 {
  let p=bitcast<vec2u>(vec2i(q));
  var h=p.x*374761393u+p.y*668265263u;
  h=(h^(h>>13u))*1274126177u;
  return f32((h^(h>>16u))&65535u)/65535.0;
}
fn passNoise(q:vec2f)->f32 {
  let p=floor(q);
  let f=fract(q);
  let t=f*f*(3.0-2.0*f);
  return mix(mix(passHash(p),passHash(p+vec2f(1,0)),t.x),
    mix(passHash(p+vec2f(0,1)),passHash(p+vec2f(1)),t.x),t.y);
}
fn passFB(p:vec2f)->f32 {
  return 0.56*passNoise(p)+0.27*passNoise(p*2.15)+0.12*passNoise(p*4.5)+0.05*passNoise(p*10.0);
}
fn passLight(m:u32,baseColour:vec3f,p:vec3f)->vec3f {
  let diff=p-lens.eye.xyz;
  let dist=length(diff);
  let v=normalize(diff);
  let sun=max(0.0,dot(v,vec3f(0.406,1,0.36))/1.137732);
  let glow=pow(sun,16.0);
  if(m==9u){
    let t=pow(smoothstep(-0.06,0.64,v.z),0.68);
    let q=vec2f(v.x*6.0+v.y*3.0,v.z*15.0+v.y*2.1);
    let f=passFB(q)+0.055*passNoise(q*9.0)+0.032*passNoise(q*30.0);
    let cloud=smoothstep(0.49,0.69,f)*smoothstep(-0.04,0.16,v.z)*0.84;
    let skyColour=mix(vec3f(1,0.74,0.48),vec3f(0.15,0.29,0.54),t);
    let sky=mix(skyColour,vec3f(0.86,0.41,0.52)+vec3f(0.16,0.48,0.14)*f,cloud);
    let halo=glow*0.36+0.39*pow(sun,180.0);
    return mix(sky+halo*vec3f(1,0.57,0.16),vec3f(1,1,0.83),smoothstep(0.9966,0.9969,sun));
  }
  if(m==10u){
    let wave=passFB(p.xy*vec2f(1.8,15.0))+0.24*passNoise(p.xy*vec2f(4.0,44.0));
    let glint=smoothstep(0.72,0.9,wave)*(0.23+glow);
    let rim=pow(max(0.0,1.0-abs(v.z)),3.0);
    return vec3f(0.045,0.27,0.31)+wave*vec3f(0.18,0.29,0.35)+rim*vec3f(0.38,0.19,0.1)+glint*vec3f(1,0.82,0.56);
  }
  let st=p.xz+vec2f(0.61,0.27)*p.y+vec2f(0.0,0.23*p.x);
  let f=passFB(st*2.4);
  let grain=passNoise(st*117.0);
  var k=0.77+f*0.27+grain*0.16;
  if(m==2u||m==7u){
    let q=select(st,p.xy,m==7u);
    let board=floor(q.y*3.0);
    let split=passFB(vec2f(q.x*2.7,q.y*76.0+5.0*f));
    k=0.58+0.42*f+0.37*split+0.13*grain+0.16*passHash(vec2f(board,33));
    if(m==7u){
      let joint=fract((q.x+passHash(vec2f(board,41))*5.0)*0.44);
      k*=0.65+0.35*smoothstep(0.0,0.009,min(joint,1.0-joint));
      k*=1.0-0.35*smoothstep(1.18,1.92,abs(p.x));
    }
  }else if(m==8u){
    let s=fract(p.x*1.55+floor(p.y*2.75)*0.5+0.02*f);
    let t=fract(p.y*2.75+0.03*f);
    k*=0.6+0.43*smoothstep(0.0,0.062,min(min(s,1.0-s),min(t,1.0-t)));
  }else if(m==5u||m==4u){
    k=0.57+0.65*f+0.22*grain+0.18*passNoise(st*16.0);
  }else if(m==6u){k*=0.63+0.37*smoothstep(0.01,0.2,fract((p.x+p.y)*8.0));}
  var col=baseColour*k;
  if(m==3u){
    let paper=0.78+0.22*smoothstep(0.025,0.105,fract(p.z*17.0));
    col=vec3f(1.24,(0.8+0.22*f)*paper,(0.28+0.34*f)*paper);
  }else{
    let ao=select(1.0-0.29*exp(-abs(p.z)*5.0),1.0,m==7u||m==8u);
    col=col*vec3f(1.1,0.93,0.98)*ao;
  }
  let mist=1.0-exp(-max(0.0,dist-3.0)*select(0.018,0.043,m==4u));
  return mix(col,vec3f(0.8,0.59,0.62),mist)+vec3f(1,0.59,0.16)*glow*0.18;
}
fn visibleColour(input:Varying)->vec3f {
  var lit=input.tint.rgb;
  if(input.tint.w>=0.5){lit=lighting(input.face,input.uv,lit);}
  let m=u32(fract(input.tint.w)*32.0);
  if(m==0u){return lit;}
  return round(clamp(passLight(m,lit,input.world),vec3f(0),vec3f(1))*255.0)/255.0;
}
`
