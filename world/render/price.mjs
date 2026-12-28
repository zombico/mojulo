import {meritShader,openMeritGPU} from './merit-gpu.mjs'

// Cost sweep on the frozen 08 scene. Integrate a deterministic footprint.
// Screen-space approximations are used for rough reflections and relief.
const effects=`
fn texel(p:vec2f)->vec3f{
  let t=vec2u(clamp(floor(p),vec2f(0.),vec2f(1599.,899.)));
  return rgba(atlas[t.x+1600u*t.y]).xyz;
}
fn finish(uv:vec2f,base:vec4f)->vec4f{
  let count=u32(args[162]);let mode=u32(args[163]);
  if(count==0u||mode==2u){return base;}
  var sum=vec3f(0.);
  for(var i=0u;i<count;i++){
    let q=fract((f32(i)+.5)*vec2f(.754877666,.569840296))-.5;
    if(mode==1u){
      let p=uv+q*vec2f(2.,2.);
      let warp=sin(p.x*.034+sin(p.y*.14))+sin(p.x*.012+p.y*.024);
      let grain=sin(p.y*2.3+warp*3.)+.45*sin(p.y*4.6+warp*7.);
      sum+=base.xyz*(1.+grain*.13);
    }else if(mode==3u){
      let ripple=sin(uv.y*.11+uv.x*.033+q.x)*6.;
      let mirror=vec2f(uv.x+ripple,980.-uv.y)+q*vec2f(18.,29.);
      let gloss=.34*smoothstep(440.,660.,uv.y);
      sum+=mix(base.xyz,texel(mirror),gloss);
    }else{
      let p=uv+q*5.;
      let gx=texel(p+vec2f(1.,0.)).y-texel(p-vec2f(1.,0.)).y;
      let gy=texel(p+vec2f(0.,1.)).y-texel(p-vec2f(0.,1.)).y;
      let n=normalize(vec3f(gx,gy,94.));
      sum+=base.xyz*(.4+.8*max(0.,dot(n,vec3f(-.35,-.55,.759))));
    }
  }
  return vec4f(clamp(floor(sum/f32(count)+.5),vec3f(0.),vec3f(255.)),255.);
}
fn shadow(p:vec2f)->vec4f{
  let count=u32(args[162]);
  if(count==0u||args[163]!=2.){return hard(p);}
  var sum=0.;
  for(var i=0u;i<count;i++){
    let q=fract((f32(i)+.5)*vec2f(.754877666,.569840296))-.5;
    sum+=hard(p+q*vec2f(9.,6.)).w;
  }
  return vec4f(0.,0.,0.,floor(sum/f32(count)+.5));
}
`
export function openPrice(device,source){
  const code=meritShader.replace('fn shadow(','fn hard(')
    .replace('return floor(mix(top,bottom,a.y)+.5);','return finish(uv,floor(mix(top,bottom,a.y)+.5));')+effects
  return openMeritGPU(device,source,code)
}

export function priced(frame,kind,taps,history){
  if(![1,2,3,4].includes(kind)||!Number.isInteger(taps)||taps<0||taps>512||
    ![1,2,4,8].includes(history))throw RangeError('Invalid price sweep')
  const data=new Float32Array(164)
  data.set(frame.data)
  data[2]=Math.min(data[2],history)
  data[162]=taps
  data[163]=kind
  return {tiles:frame.tiles,data}
}

const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b)
  return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2
}
export function choosePrice(training,{tolerance=14.5,margin=.10}={}){
  if(!training.length||!(tolerance>=0)||!(margin>=0&&margin<1))throw Error('Invalid calibration')
  const cost=h=>median(training.map(row=>row[h].ms))
  const direct=cost(0)
  let choice=0,best=direct*(1-margin)
  for(const h of [1,4,8]){
    if(training.some(row=>!Number.isFinite(row[h].error)||row[h].error>tolerance))continue
    const time=cost(h)
    if(time<best){best=time;choice=h}
  }
  return choice
}
export function comparePrice(rows,choice){
  return [0,1,4,8].map(h=>({
    history:h,selected:choice===h,ms:median(rows.map(r=>r[h].ms)),
    error:Math.sqrt(rows.reduce((s,r)=>s+r[h].error**2,0)/rows.length),
    worst:Math.max(...rows.map(r=>r[h].error))
  }))
}
function error(a,b){
  let sum=0
  for(let i=0;i<a.length;i++)if(i%4!==3)sum+=(a[i]-b[i])**2
  return Math.sqrt(sum/(a.length*.75))
}
// Use the combined scene. All selective variants write the identical current
// coarse observation, so re-executing a slot does not change the ring.
export async function sweepPrice(gpu,tape,kind,taps,notify=()=>{}){
  if(tape.length<16)throw Error('Need a fresh sequence of at least 16 frames')
  const rows=[]
  let choice
  for(let i=0;i<16;i++){
    notify(i)
    if(i<7){
      await gpu.draw(priced(tape[i],kind,taps,1))
      if(i===0)await gpu.draw(priced(tape[i],kind,taps,1),{full:true})
      continue
    }
    if(i===11)choice=choosePrice(rows)
    const results={},row={}
    const order=[0,1,4,8]
    for(let j=0;j<4;j++){
      const h=order[(j+i)%4]
      const start=performance.now()
      const run=await gpu.draw(priced(tape[i],kind,taps,h||1),{full:h===0,measure:true,read:true})
      results[h]=run.rgba
      row[h]={ms:run.ms??(performance.now()-start)}
    }
    for(const h of order)row[h].error=error(results[0],results[h])
    rows.push(row)
  }
  return {kind,taps,choice,clock:gpu.timing?'compute':'readback',training:comparePrice(rows.slice(0,4),choice),
    test:comparePrice(rows.slice(4),choice),rows}
}
