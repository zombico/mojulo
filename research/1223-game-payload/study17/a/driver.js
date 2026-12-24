function demo(s){
 const {kind,until,open}=tell(s),dx=s.foe.x-s.x,dy=s.foe.y-s.y,
 d=Math.hypot(dx,dy),fx=dx/d,fy=dy/d,k=s.k||{},side=s.round%2?1:-1
 function pad(f=0,r=0,b=false,c=false){
   let scale=Math.max(1,Math.hypot(f,r))
   return [(fx*f+fy*r)/scale,(fy*f-fx*r)/scale,b,c]
 }
 if(s.stun)return pad()
 if(k.move==='skip')return pad(0,0,false,k.t===19)
 if(k.move==='dart'&&k.t<k.wind+14)return pad()
 if(open){
   if(s.claimed)return pad((d-1.62)*2)
   if(k.move==="fold")return pad(0,0,false,true)
   return d>2?pad(1):pad(0,0,false,true)
 }
 if(kind==='arc'){
   if(until===19)return pad()
   if(until===18)return pad(-1,0,true)
   return pad((d-1.55)*2.5,until>28?.68*side:0)
 }
 if(until<=10)return pad(0,0,true)
 return pad((d-2.08)*2.5,until>23?.65*side:0)
}
