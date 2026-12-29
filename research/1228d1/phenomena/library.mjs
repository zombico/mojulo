// Path authors work in metres. The runtime receives only arrays of cubic controls.
const tau=2*Math.PI, C=Math.cos,D=Math.sin
const path=(points,lag,weight=1)=>({points,lag,weight})
function wings(){
 const rows=[]
 for(const side of [-1,1])for(let i=0;i<16;i++){
  const u=i/15,x=4.78-3.76*u**1.57,z=5.68-3.77*u
  rows.push(path([[0,0,2.58],[side*(1.24+.45*u),-.58*u,3.6+1.04*(1-u)],[side*x*.84,-.21-u,2.6+1.36*(1-u)], [side*x,.82-1.74*u,z]],u,.98-.29*u))
 }
 for(let i=-3;i<=3;i++)rows.push(path([[0,0,2.76],[.16*i,-.51,2.84],[.09*i,-1.13,2.28],[.27*i,-2.06+.14*Math.abs(i),1.71]],.81,.48))
 return rows
}
function petals(){
 const rows=[]
 for(let tier=0;tier<3;tier++)for(let j=0;j<12-tier*2;j++){
  let a=tau*(j+.43*tier)/(12-tier*2)
  const point=(r,o,z)=>[r*C(a+o),r*D(a+o),z]
  for(let s of [-1,1])rows.push(path([point(.36,0,1.77),point(1.08,.53*s,1.65),point(2.74-.27*tier,.38*s,2.02+.73*tier),point(3.77-1.18*tier,0,3.24+1.07*tier)],.18*tier+.41*(1+C(a))/2,.98-.09*tier))
 }
 return rows
}
function orbits(){
 const rows=[]
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
  const a=tau*j/4,b=a+tau/4,u=tau*i/5+.2,r=3.11-.15*i
  const point=(angle,t)=>{let x=r*(C(angle)-t*D(angle)),y=2.28*(D(angle)+t*C(angle));return [x*C(u)-y*D(u),x*D(u)+y*C(u),3.81+1.94*(D(angle)+t*C(angle))]}
  rows.push(path([point(a,0),point(a,.552285),point(b,-.552285),point(b,0)],i/5,.87))
 }
 return rows
}
function branches(){
 const rows=[]
 for(let i=0;i<10;i++){
  const a=i*2.4,r=2.32+.93*C(i*1.8)
  const tr=(x,z,a0=0)=>[x*C(a+a0),x*D(a+a0),z]
  let fork=tr(r*.48,3.58+.51*D(i))
  rows.push(path([[0,0,1.74],tr(.31,2.7,-.42),tr(.27,3.23,.12),fork],i/40,.46))
  for(let j=-3;j<=3;j++){
   const z=5.27-.26*Math.abs(j)+.54*D(i+2*j)
   rows.push(path([fork,tr(r*.79,3.8+.51*D(i),j*.06),tr(r*1.12,z-.82,j*.13),tr(r*1.25,z,j*.19)],.38+.07*Math.abs(j)+i/32,.66))
  }
 }
 return rows
}
export const forms={'Wings':wings(),'Lotus':petals(),'Orrery':orbits(),'Canopy':branches()}
export const movements={
 'Unfurl':{rise:1.53,hold:1.02,wave:.24,spin:.034},
 'Bloom':{rise:2.18,hold:1.08,wave:.066,spin:.15},
 'Revolve':{rise:1.17,hold:1.28,wave:.023,spin:.86},
 'Sway':{rise:2.01,hold:.86,wave:.17,spin:-.086}}
export const materials={
 'Fire opal':{inner:[1,.706,.134],outer:[1,.068,.008],size:.132,aspect:3.5,glow:1.56,retention:1.96,splinters:6},
 'Moon ice':{inner:[.12,.38,1],outer:[.32,1,.98],size:.15,aspect:2.35,glow:.93,retention:2.61,splinters:4},
 'Sun metal':{inner:[1,.23,.032],outer:[1,.91,.42],size:.103,aspect:.96,glow:1.67,retention:1.56,splinters:5},
 'Rose glass':{inner:[.41,.031,.24],outer:[1,.39,.59],size:.145,aspect:1.38,glow:.76,retention:2.12,splinters:2}}
export const departures={
 'Scatter':{lift:1.68,push:1.44,carry:.92,gust:.27,delay:.74,order:1,gravity:7.84},
 'Fold':{lift:.63,push:-1.14,carry:.63,gust:-.21,delay:1.09,order:-1,gravity:5.76},
 'Sling':{lift:1.8,push:.37,carry:.86,gust:0,delay:.6,order:1,gravity:9.81},
 'Drift':{lift:.42,push:.42,carry:1,gust:.82,delay:1.39,order:-1,gravity:3.27}}
export const presets=[
 ['Firebird','Wings','Unfurl','Fire opal','Scatter'],
 ['Glass lotus','Lotus','Bloom','Moon ice','Fold'],
 ['Sundial','Orrery','Revolve','Sun metal','Sling'],
 ['Orchard','Canopy','Sway','Rose glass','Drift']]
export function compose([title,form,motion,material,release],seed=31){
 return structuredClone({version:1,title,seed,paths:forms[form],samples:16,
  motion:movements[motion],material:materials[material],release:departures[release]})
}
