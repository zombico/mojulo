function tell(s){
 const t=realTell(s)
 if(s.bin&&t.until>0)t.until=Math.ceil(t.until/s.bin)*s.bin
 return t
}
function setup(order,tempo,step,punish,bin=1){
 return Object.assign(start(order,tempo),{step,punish,bin})
}
function pilot(s,i,shift=0,close=0){
 let p=styles[i].demo(s),t=realTell(s),j=-t.until
 if(close===3&&j>0&&!s.claimed&&!s.stun&&!s.attempt){let x=s.foe.x-s.x,y=s.foe.y-s.y,d=Math.hypot(x,y);return j<=(t.kind==="line"?shift:23)?[x/d,y/d,false,false]:[0,0,i===1,i!==1]}
 if(close===2){
   if(!s.claimed&&!s.stun&&j>0&&!s.attempt){let x=s.foe.x-s.x,y=s.foe.y-s.y,d=Math.hypot(x,y);return (s.quant?Math.round(d/s.quant)*s.quant:d)>shift+1e-8?[x/d,y/d,false,false]:[0,0,i===1,i!==1]}
   return p
 }
 if(!shift&&!close)return p
 let dx=s.foe.x-s.x,dy=s.foe.y-s.y,r=Math.hypot(dx,dy)
 if(!s.claimed&&!s.stun&&j>0&&!s.attempt){
   let press=[1,4,3][i]+shift
   if(j<press)return close?[dx/r,dy/r,false,false]:[0,0,false,false]
   return [0,0,i===1,i!==1]
 }
 return p
}
