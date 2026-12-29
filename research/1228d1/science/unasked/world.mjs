// Ideal plug flow. turns(t) is signed displacement in circuits, not an angle modulo one turn.
const tau=2*Math.PI
export const watch=(turns,seed,mask='none')=>({turns,seed,mask})
export const oscillate=(v,a,cycles=1)=>t=>v*t+a*Math.sin(tau*cycles*t/12)
export const preview=watch(oscillate(.092,.14,2),69)
export const volume=w=>120*(w.turns(12)-w.turns(0))
const flow=[
  oscillate(.18,.13),oscillate(-.146,.095,2),oscillate(0,.26,2),oscillate(.045,.15,3)
]
const paired=[...flow.map((f,i)=>watch(f,14+i)),...flow.map((f,i)=>watch(f,42+i))]
const endings=[0,1,-2,2].map(n=>watch(oscillate(n/12,.1,2),23))
const blinks=[.241,-.235,.11,-.09].map((v,i)=>watch(oscillate(v,.09),34+i,'blink'))
function blind(seed,mask,sign) {
  if(mask==='gap')return watch(t=>.07*t+(sign*.25-.07)*Math.min(2,Math.max(0,t-5)),seed,mask)
  return watch(oscillate(sign*.127,.09,2),seed,mask)
}
export const cases=[...paired,...endings,...blinks,
  ...['fleck','ceramic','gap','gap'].flatMap((m,i)=>[-1,1].map(s=>blind(77+i,m,s)))]
const wrap=a=>a-Math.floor(a)
export function pose(w,k){
  const {seed:z,mask}=w,t=k/2
  const roll=.16*Math.sin(t*.71+z)+((z%9)-4)*.085*t+.037*z
  const r=73+9*Math.sin(t*1.3+z)+4*Math.cos(2*t-z)
  const x=128+11*Math.sin(z+2*t),y=128+10*Math.cos(z*.3-1.7*t)
  const hidden=mask==='gap'&&k>10&&k<14
  const blink=mask==='blink'&&k===[6,10,14,18][z-34]
  const ceramic=mask==='ceramic'?null:wrap(roll+.08)
  const fleck=mask==='fleck'||hidden||blink?null:wrap(.317+(mask==='ceramic'?roll:roll+w.turns(t)))
  // With no fixed landmark the camera can counter-rotate with the water.
  // All other display details are free to move in image space.
  const light=wrap(z*.068+t*(z%2?.38:-.265)+.18*Math.cos(t+z))
  return {x,y,r,ceramic,fleck,light}
}
export function photograph(w,k){
  const {x,y,r,ceramic,fleck,light}=pose(w,k)
  const width=256,height=256,data=new Uint8ClampedArray(width*height*4)
  const loc=(angle,radius)=>[x+Math.cos(tau*angle)*r*radius,y+Math.sin(tau*angle)*r*radius]
  const [cx,cy]=loc(ceramic,1.23),[fx,fy]=loc(fleck,1)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const u=i+.5-x,v=j+.5-y,d=Math.sqrt(u*u+v*v)/r
    let R=7,G=18,B=25
    if(d<=1.31){
      const rim=d>1.18||d<.82
      const a=Math.atan2(v,u)-tau*light
      if(rim) {
        const l=Math.abs(d-1.29)<.012||Math.abs(d-.773)<.012||Math.abs(d-1.17)<.021||Math.abs(d-.83)<.021
        const b=d<.75?10+9*d:32+14*Math.sin(190*d)
        R=l?105:b;G=l?137:b+14;B=l?148:b+22
      }else{
        const h=.5+.5*Math.cos(a*6+d*10)
        const glint=(.5+.5*Math.cos(a+1.7*(d-1)))**54
        const l=(h**4*.32+.68*glint)*(.77+.23*Math.sin(d*183+a*24))
        R=7+197*l;G=86+149*l+18*Math.sin(d*59+a*4);B=116+131*l
      }
    }
    if(ceramic!==null&&(i+.5-cx)**2+(j+.5-cy)**2<(.061*r)**2){R=245;G=167;B=48}
    if(fleck!==null&&(i+.5-fx)**2+(j+.5-fy)**2<(.05*r)**2){R=252;G=70;B=161}
    const index=4*(j*width+i)
    data[index]=R;data[index+1]=G;data[index+2]=B;data[index+3]=255
  }
  return {width,height,data}
}
