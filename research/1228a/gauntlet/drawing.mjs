// Canvas fallback. Reflect current spatial facts, never the patrol's intent.
export function drawing(){
 const paper=document.createElement('canvas'),c=paper.getContext('2d')
 paper.width=1440;paper.height=700
 let n=57195
 function rand(){n=n*16807%2147483647;return n/2147483647}
 function path(g,points,ink,line=0){
  g.beginPath();for(const p of points)g.lineTo(...p)
  if(line){g.strokeStyle=ink;g.lineWidth=line;g.stroke()}
  else{g.closePath();g.fillStyle=ink;g.fill()}
 }
 function block(g,x,y,w,h,ink){g.fillStyle=ink;g.fillRect(x,y,w,h)}
 function circle(g,x,y,r,fill,h=r){g.beginPath();g.ellipse(x,y,r,h,0,0,Math.PI*2);g.fillStyle=fill;g.fill()}
 function glow(g,x,y,r,col){
  const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,'#f1b65700');circle(g,x,y,r,a)
 }
 function lamp(g,x,y,lit,r){
  if(lit)glow(g,x,y,5*r,'#f6af5aa3')
  block(g,x-r,y-1.15*r,r*2,2.3*r,'#151e22')
  block(g,x-r*.8,y-r*.9,r*1.6,r*1.8,lit?'#ffe996':'#394654')
  for(const k of [-.55,0,.55])block(g,x-r*.82,y+k*r,1.64*r,r*.06,'#452c28')
  path(g,[[x-1.47*r,y-r],[x,y-1.68*r],[x+1.47*r,y-r]],'#09131d')
 }
 const sky=c.createLinearGradient(0,0,0,700);sky.addColorStop(0,'#1a364c');sky.addColorStop(.5,'#62828b');sky.addColorStop(1,'#102534')
 block(c,0,0,1440,700,sky)
 circle(c,1003,109,61,'#fce3ab')
 for(let i=0;i<3;i++){
  const points=[[0,430]]
  for(let x=0;x<1460;x+=20)points.push([x,116+i*51+Math.sin(x*.013+i)*39+rand()*24])
  path(c,[...points,[1460,430]],['#426076','#31495e','#25384a'][i])
 }
 for(let j=0;j<55;j++){
  const x=rand()*1440,y=210+rand()*105
  block(c,x,330,2,-120,'#172f3c')
  for(let k=0;k<4;k++)path(c,[[x,y-92+k*26],[x-17-k*4,y-26+k*25],[x+17+k*4,y-26+k*25]],'#192f3d')
 }
 for(const x of [758,1054])block(c,x,185,16,148,'#692f26')
 block(c,734,198,359,11,'#ab4d31')
 path(c,[[695,145],[827,165],[980,165],[1128,145],[1091,174],[916,184],[734,174]],'#142433')
 block(c,744,377,322,13,'#142433')
 for(const side of [-1,1]){
  c.save();if(side===1){c.translate(1618,16);c.scale(-.86,.9)}
  block(c,-30,55,645,362,'#162331')
  for(let i=0;i<17;i++){
   const x=i*36
   block(c,x,184,30,158,i%6?i%3===0?'#744736':'#9f5932':'#282a31')
   block(c,x,189,27,88,i%6>0?'#d48d4c':'#131d28')
   for(let j=0;j<6;j++)block(c,x,194+j*15,32,3,'#392326')
  }
  block(c,0,293,600,86,'#1a242d')
  for(let x=0;x<620;x+=9)block(c,x,300,3,83,'#263238')
  for(const x of [48,223,429,589])block(c,x,86,15,322,'#0e1c25')
  path(c,[[-90,-20],[401,-20],[650,86],[704,83],[669,113],[-10,140]],'#0e1d2b')
  for(let j=0;j<9;j++)path(c,[[0,j*14-11],[644,92+(j-7)*5]],'#385063',1.7)
  path(c,[[0,151],[672,117]],'#814d34',6)
  for(const x of [92,378,539]){block(c,x,133,2,51,'#16212b');lamp(c,x,182,true,18)}
  c.restore()
 }
 path(c,[[0,393],[665,314],[1120,314],[1440,409],[1440,700],[0,700]],'#1c3443')
 for(let j=0;j<30;j++)for(let i=-1;i<24;i++){
  const x=i*78+32*(j%2),y=322+j*6+j*j*.34,h=5+j*.63
  if(y<399&&(x<620||x>1115))continue
  const a=rand()
  path(c,[[x+3,y],[x+75,y],[x+79,y+h],[x+2,y+h]],a<.33?'#274356':a<.68?'#223d51':'#20394a')
 }
 for(let i=0;i<950;i++){
  let x=rand()*1440,y=411+rand()*281
  block(c,x,y,rand()*32+.1,rand()*2,rand()<.6?'#b9d5e230':'#c2946052')
 }
 function person(g,x,y,h,yaw,t,carrier,step,fuel=true){
  const f=Math.sin(yaw),d=Math.cos(yaw),s=h/160
  g.save();g.translate(x,y);g.scale(s,s)
  circle(g,0,3,47,'#0b192491',7)
  for(const a of [-1,1]){
   const k=10*a+13*step*a
   path(g,[[11*a,-59],[k,-6],[k+8*f,-5]],'#111e29',12)
  }
  const coat=carrier?'#388587':'#253343'
  path(g,[[-30,-46],[-21,-111],[-12,-123],[14,-123],[23,-110],[30,-46],[6,-43]],coat)
  for(let j=-2;j<=2;j++)path(g,[[j*6,-83],[j*11,-46]],'#101d2b85',2)
  block(g,-25,-91,50,8,'#15242b')
  circle(g,0,-131,17,'#102332',21)
  if(d>-.5)circle(g,f*9,-130,10,'#a36b47',8)
  if(carrier){
   block(g,-21,-118,43,9,'#e46e43')
   path(g,[[6,-113],[46,-97],[64,-100],[42,-88]],'#cd5934')
   block(g,12,-110,24,39,'#895737');block(g,18,-110,3,39,'#f6bf77')
  }
  const hand=f*40+15*d
  path(g,[[0,-107],[hand*.6,-91],[hand,-88]],'#152631',13)
  if(!carrier){
   lamp(g,hand,-67+4*Math.sin(t*4),fuel,10)
   path(g,[[-47,-138],[1,-165],[47,-138]],'#b18b56')
   path(g,[[-47,-138],[47,-138]],'#e1bb78',3)
   for(let i=-4;i<=4;i++)path(g,[[1,-165],[i*9,-139]],'#6b5136',1.7)
   path(g,[[0,-119],[-29*f,-109],[-53*f,-113+Math.sin(t*5)*4]],'#a8482e',5)
  }
  g.restore()
 }
 return (g,w,h,s)=>{
  g.save();const scale=Math.min(w/1170,h/580);g.translate(w/2-720*scale,h/2-355*scale);g.scale(scale,scale)
  const t=s.tick/60
  g.drawImage(paper,0,0)
  const lit=s.lamps[0],sx=x=>720+x*202,ky=409+(s.position.z+4.214)*40
  if(lit){
   glow(g,348,464,180,'#ffc75975')
   for(let i=1;i<65;i++)block(g,355+Math.cos(i*1.7)*39,497+i*2.5,Math.sin(i*5)*39+7,2,'#f0bb7777')
  }
  person(g,sx(s.position.x),ky,207,s.position.yaw,t,false,Math.sin(t*7)*Math.min(1,Math.abs(s.position.z+4.214)),s.fuel)
  block(g,355,328,20,136,'#13222d');block(g,332,454,65,18,'#1b212b');lamp(g,365,310,lit,38)
  person(g,sx(s.runner.x),543,233,-1.72,t,true,s.phase==='crossing'?Math.sin(s.steps/s.duration*20):0)
  for(let j=0;j<310;j++){
   const x=(j*113.57-t*41+40000)%1440,y=(j*47.13+t*(266+j%75))%700
   path(g,[[x,y],[x-2,y+11]],'#d6efff52',1.25)
  }
  g.restore()
 }
}
