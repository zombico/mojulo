function demo(s){
 const info=tell(s),arc=info.kind==='arc',t=info.until
 const dx=s.foe.x-s.x,dy=s.foe.y-s.y,r=Math.hypot(dx,dy)
 const stick=(inward,side,b=false,c=false)=>{
   let n=r*Math.max(1,Math.hypot(inward,side))
   return [(dx*inward+dy*side)/n,(dy*inward-dx*side)/n,b,c]
 }
 if(arc){
   if(t>26)return stick(4*(r-1.77),-.7)
   if(t>16)return stick(2*(r-1.77),0,false,true)
   if(t>6)return r>2.62?stick(.9,0,false,true):stick(-.8,-.23)
   if(t>=-3)return stick(2*(r-2.66),0,false,true)
 }else{
   if(t>18)return stick(4*(r-2.19),.79)
   if(t>=0)return stick(1.8*(r-2.19),0,false,true)
 }
 if(!s.claimed)return stick(1,0,s.k?.move==='free'&&!s.k.b)
 return stick(-.86,arc?.47:-.47)
}
