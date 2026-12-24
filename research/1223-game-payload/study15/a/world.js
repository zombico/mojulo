// Tidal works. Coordinates in metres. One metre panels. Fifth field is failure threshold in occupied ticks, 0 for solid stone.
const runs=[[0,0,3,3,0],[0,3,7,1.25,16],[0,7,10,2.8,0],[1.4,10,15,1.15,14],[0,15,18,2.8,0],[-1.4,18,23,1.05,12],[0,23,27,2.8,0]]
function start(){return {x:0,y:1,z:0,g:true,a:0,vx:0,vy:0,support:0,load:0,phase:0,wear:{},t:0,hold:0,status:'play'}}
function floorAt(y,course=runs){return course.find(r=>y>=r[1]&&y<r[2])}
function advance(s,x,y,b,move,course=runs){
 if(s.status!=='play')return
 const row=floorAt(s.y,course)
 move(s,x,y,b,row[4])
 s.x+=s.vx/60;s.y+=s.vy/60;s.t++
 const f=floorAt(s.y,course)
 if(!f||Math.abs(s.x-f[0])>f[3]){s.status='over';return}
 if(f[4]){
   const key=Math.floor(s.y)
   s.wear[key]=(s.wear[key]||0)+1
   if(s.wear[key]>=f[4]){s.status='broke';return}
 }
 s.hold=Math.hypot(s.x,s.y-25)<.82&&Math.hypot(s.vx,s.vy)<.35?s.hold+1:0
 if(s.hold>=24)s.status='won'
 else if(s.t>=900)s.status='late'
}
