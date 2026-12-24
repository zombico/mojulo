function demo(s){
 const {kind,until,open}=tell(s),r=Math.hypot(s.x-s.foe.x,s.y-s.foe.y),
       x=(s.foe.x-s.x)/r,y=(s.foe.y-s.y)/r,k=s.k,
       idle=[0,0,false,false],fire=[0,0,false,true]
 if(s.stun||k?.time)return idle
 // Reset to a working distance with a slight circling step.
 let side=s.round%2?1:-1
 function pace(target){
   let drive=Math.max(-.96,Math.min(.96,(r-target)*3))
   return [drive*x+.22*side*y,drive*y-.22*side*x,false,false]
 }
 if(s.claimed)return pace(1.8)
 if(open){
   if(until>=-2)return idle
   if(k?.pull>=.54||r<1.77)return fire
   return [x,y,false,false]
 }
 if(kind==='line'){
   if(until<=16)return [0,0,true,false]
   return pace(1.69)
 }
 if(until>21)return pace(1.79)
 if(r<2.37&&until>6){
   let a=k?.hold===20&&k.pull>0?k.line:Math.atan2(-x,-y)+side*.40
   return [.999*Math.sin(a),.999*Math.cos(a),true,false]
 }
 return idle
}
