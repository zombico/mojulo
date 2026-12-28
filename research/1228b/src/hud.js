// Pilot symbology. All ranges and decisions below are readings of this Visit.
// Only the placement of the instruments depends on the seat.
function instruments(){
 const s=run,c=ctx,h=620,scale=hud.height/h,w=hud.width/scale,m=w/2,t=s.time
 const bone='#f3f9ff',blue='#8de7ff',yellow='#ffcd7b',red='#ff7453',mint='#81ffcc',ink='#081322'
 const goal=playerDest(),combat=s.phase===2||s.phase===4,scan=s.phase===0||s.phase===3
 const range=q=>hypot(q.x-s.p.x,q.z-s.p.z)
 const speed=Math.round(s.v.length()),near=scan&&range(goal)<19
 const shell=s.shells.find(a=>a.heavy),blast=s.warning||shell?.to
 const outside=blast&&range(blast)>=12.8
 const eta=s.warning?4.04-s.cycle+.94:shell?shell.life+shell.start-t:0
 const open=s.phase===4&&s.cycle>=2.25&&s.cycle<5.58
 const mat=cam.matrixWorld.elements,heading=atan2(-mat[8],mat[10])
 const ca=cos(heading),sa=sin(heading)
 c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);c.save()
 function fill(x,y,width,height,col){c.fillStyle=col;c.fillRect(x,y,width,height)}
 function line(points,col,width=1,solid=false){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  if(solid){c.fillStyle=col;c.fill()}else{c.lineWidth=width;c.strokeStyle=col;c.stroke()}
 }
 function arc(x,y,r,col,width=1,start=0,end=tau,solid=false){
  c.beginPath();c.arc(x,y,r,start,end)
  if(solid){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=width;c.stroke()}
 }
 function label(str,x,y,size=13,col=bone,align='left',space=1.2,weight=700){
  text2(c,String(str),x,y,size,col,align,weight,space)
 }
 function diamond(x,y,r,col,solid=false){
  line([[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]],col,1.8,solid)
 }
 function shadow(){
  c.shadowColor='#030711';c.shadowOffsetY=1*scale;c.shadowBlur=3.2*scale
 }
 function strip(x,y,l,ht,col='#081322dd'){
  line([[x,y],[x+l,y],[x+l,y+ht-6],[x+l-6,y+ht],[x,y+ht]],col,1,true)
 }
 // Dials share a reference point and a horizontal plane even while looking up.
 function radar(x,y,r){
  c.save();c.translate(x,y)
  const zoom=r/73,frustum=Math.atan(Math.tan(cam.fov*PI/360)*cam.aspect)
  const local=q=>{
   const dx=(q.x-s.p.x)*zoom,dz=(q.z-s.p.z)*zoom
   return [dx*ca+dz*sa,dz*ca-dx*sa]
  }
  const plot=q=>{
   const [px,py]=local(q),k=min(1,(r-6)/max(.1,hypot(px,py)))
   return [px*k,py*k]
  }
  arc(0,0,r+2,'#040b14e0',1,0,tau,true)
  arc(0,0,r,'#8ddee983',1.3)
  arc(0,0,r-.5,'#071e2bf7',1,0,tau,true);c.clip()
  for(const rad of [20,40,60])arc(0,0,zoom*rad,'#9cdeff32')
  for(let a=0;a<36;a++){
   c.rotate(tau/36);fill(-.6,-r,1.2,a%9?2:6,a%9?'#759bafad':blue)
  }
  line([[-r,0],[r,0]],'#6d9cbc55');line([[0,-r],[0,r]],'#6d9cbc55')
  c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-PI/2-frustum,-PI/2+frustum);c.closePath()
  c.fillStyle='#97dbff1c';c.fill();c.strokeStyle='#91dcff6a';c.stroke()
  if(!combat&&goal)diamond(...plot(goal),4.1,blue)
  if(cole.parent.visible&&range(cole.parent.position)<105)arc(...plot(cole.parent.position),2.8,mint,1.6)
  if(s.phase===2)for(const a of s.mobs)if(a.hp>0){
   diamond(...plot(a.pos),4,red,true)
   if(a===s.target)diamond(...plot(a.pos),6.25,yellow)
  }
  if(s.phase===4)diamond(...plot(s.boss),5.3,red,true)
  function area(pos,rad){
   const [px,py]=local(pos)
   arc(px,py,rad*zoom,'#ff563fb8',1,0,tau,true)
   arc(px,py,rad*zoom,'#ffb590',1.5)
  }
  if(blast)area(blast,12.8)
  for(const a of s.shells)if(!a.heavy)area(a.to,5.87)
  const arrow=[[0,-5],[3.8,3.5],[0,1.8],[-3.8,3.5],[0,-5]]
  line(arrow,'#031624',2.7);line(arrow,bone,1,true)
  c.restore()
 }
 function meter(x,y,name,n,pct,col){
  label(name,x,y,13,col,'left',1.65)
  label(n,x+185,y,16,bone,'right',.62)
  fill(x,y+7,185,5,'#42566b')
  fill(x,y+7,185*clamp(pct),5,col)
  for(let i=1;i<20;i++)fill(x+i*9.25-1,y+7,1.55,5,ink)
 }
 // Movement is the primary read. Keep the generator continuous and wide,
 // with the same fill direction and scale through both camera projections.
 function generatorBar(width,y){
  const {restart,charge}=mission.generator
  const v=clamp(s.boost),low=v<=.20,out=!!s.empty
  const tint=out?'#ff785d':low?'#ffc362':'#9efaff'
  const edge=out?'#f3462e':low?'#ff9431':'#1acdf8'
  const L=m-width/2,R=m+width/2
  const g=c.createLinearGradient(0,y-41,0,y+23)
  g.addColorStop(0,'#02081100');g.addColorStop(.45,'#03101ec9')
  g.addColorStop(.88,'#03101ef4');g.addColorStop(1,'#03101e00')
  c.save();c.translate(m,y)
  c.transform(1,0,-.404,1,0,0)
  c.translate(-m,-y)
  fill(L-14,y-41,width+28,64,g)
  // Fine dark keyline against sunlit rock. The first notch gives the
  // precise point the engine must pass to rearm after running dry.
  fill(L-3,y-2,width+6,21,'#010811de')
  fill(L-1,y-1,width+2,19,tint)
  fill(L,y,width,17,'#081c2b')
  const len=width-6,cut=L+3+len*restart
  fill(L+3,y+3,len,11,'#203b4a')
  if(out){
   fill(L+3,y+3,len*restart,11,'#46191e')
   for(let j=cut+8;j<R-9;j+=10)fill(j,y+3,2.5,11,'#131f2c')
  }
  const glow=c.createLinearGradient(L,0,L+len*v,0)
  glow.addColorStop(0,edge);glow.addColorStop(1,tint)
  c.shadowBlur=(out||low?9:4)*scale;c.shadowColor=edge
  fill(L+3,y+3,len*v,11,glow)
  c.shadowBlur=0
  if(v>.009)fill(L+3+len*v-3,y+3,3,11,bone)
  for(const f of [.5,.75])fill(L+3+len*f-1,y+9,2,5,'#08314499')
  fill(cut-1.4,y+2,2.8,13,'#001020')
  line([[cut-5,y+22],[cut,y+15],[cut+5,y+22]],out?bone:tint,1,true)
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=(side===-1?L:R)+side*(7+6*i)-1.5
   fill(x,y,3,17,'#031221');fill(x,y,3,17,i===0?tint:edge+(i===1?'bc':'70'))
  }
  c.restore()
  c.save();shadow()
  label('EN',L+8,y-8,15,tint,'left',1)
  label('/',L+38,y-8,16,tint)
  label('BOOST',L+52,y-8,17,bone,'left',2.1)
  if(out){
   const {wait}=resourceMargin(v,restart,{strict:true,rate:charge,quantum:.1})
   label('EN OUT   /   '+wait.toFixed(1)+' S',m,y-8,17,tint,'center',1.35)
  }else if(low)label('LOW',m,y-8,17,tint,'center',2)
  label((out?floor(v*100):max(1,Math.round(v*100)))+'%',R+6,y-8,22,tint,'right',.35)
  c.restore()
 }
 function panels(){
  const hot=s.over>0,heatColor=hot||s.heat>.78?red:yellow
  const hullColor=s.hp<30?red:bone
  const width=min(655,w*.54)
  const left=m-width*.5,right=m+width*.5
  if(inCab){
   // Keep the physical console for secondary information. The primary
   // scale lives on the coaming, directly under the pilot's line of sight.
   const a=m-284,b=m+99
   for(const x of [a,b]){
    fill(x-9,530,203,84,'#03101cd4');fill(x-9,530,203,1,'#558aab7b')
   }
   meter(a,553,'HULL',s.hp,s.hp/100,hullColor)
   meter(b,553,'CUTTER HEAT',Math.round(s.heat*100)+'%',s.heat,heatColor)
   label('SPEED',a,597,13,blue,'left',1.6)
   label(speed,a+149,599,23,bone,'right',.13)
   label('M/S',a+185,599,12,blue,'right',.53)
   label(hot?'COOLING':s.target?'LOCKED':'STANDBY',b,597,13,hot?red:blue,'left',1.6)
   if(hot||s.target)label(hot?s.over.toFixed(1)+' S':s.target.boss?'RHINO':'GNAT',b+185,597,15,bone,'right',.72)
   radar(m,562,50)
   generatorBar(width,483)
  }else{
   // Thin armour and weapon lines share the old frame HUD's baseline.
   const y=500
   const q=width*.31
   const shade=c.createLinearGradient(0,y-31,0,y+17)
   shade.addColorStop(0,'#030b1500');shade.addColorStop(.52,'#030b1578');shade.addColorStop(1,'#030b1500')
   fill(left-9,y-31,width+28,48,shade)
   c.save();shadow()
   label('HULL  '+s.hp,left+8,y,15,hullColor,'left',.9)
   label(speed+'  M/S',m,y,16,bone,'center',.7)
   label(hot?'COOLING  '+s.over.toFixed(1)+' S':'CUTTER  '+Math.round(s.heat*100)+'%',right+7,y,14.5,heatColor,'right',1)
   c.restore()
   fill(left+8,y+5,q,3,ink);fill(left+8,y+5,q*s.hp/100,3,hullColor)
   fill(right+6-q,y+5,q,3,ink);fill(right+6-s.heat*q,y+5,q*s.heat,3,heatColor)
   generatorBar(width,544)
   if(touching)radar(w-77,158,46)
   else radar(w-88,533,54)
  }
 }
 function orders(){
  let cue
  const pad=navigator.getGamepads?.()[0],fire=pad?'RT':touching?'FIRE':'SPACE',advance=pad?'LEFT STICK':touching?'STICK':'W'
  if(near)cue=s.v.length()<9?'SCANNING  '+floor(100*s.scan)+'%':'STOP TO SCAN'
  else if(scan)cue=s.age<5.7&&s.phase===0?advance+'   /   MOVE TO RELAY':'STOP INSIDE THE RING'
  else if(s.phase===2)cue=fire+'   /   CUTTER     '+s.mobs.filter(a=>a.hp>0).length+' LEFT'
  else if(s.phase===4)cue=open?'RADIATORS OPEN':'WAIT FOR THE BRACE'
  else if(s.phase===5)cue=advance+'   /   PUSH FORWARD'
  else cue='FOLLOW THE BEACON'
  const grad=c.createLinearGradient(0,0,345,0)
  grad.addColorStop(0,'#030b18d9');grad.addColorStop(.73,'#030b1899');grad.addColorStop(1,'#030b1800')
  fill(0,0,345,94,grad)
  const x=26
  for(let j=0;j<6;j++)fill(x+26*j,23,22,2.9,j===s.phase?yellow:j<s.phase?'#7fbbc9':'#516173')
  if(near)fill(x,23,152*clamp(s.scan),2.9,mint)
  label(missions[s.phase],x,52,20,bone,'left',.12)
  label(cue,x,75,12.5,near||open?mint:yellow,'left',1.18)
 }
 function tape(){
  const deg=heading*180/PI
  const labels=['N','NE','E','SE','S','SW','W','NW']
  c.save();c.translate(m,inCab?8:18)
  if(!inCab){shadow();fill(-129,-4,258,32,'#08162959')}
  for(let j=floor(deg/5)-7;j<=floor(deg/5)+8;j++){
   const n=j*5,x=(n-deg)*3.45
   if(abs(x)>120)continue
   c.globalAlpha=clamp((125-abs(x))/32)
   fill(x-.65,0,1.3,j%3?4:7,blue)
   if(j%3===0)label(j%9===0?labels[(j/9+8)%8]:(n+360)%360,x,21,11.5,bone,'center',.4)
  }
  c.globalAlpha=1;line([[-4,27],[0,22],[4,27]],yellow,1,true)
  c.restore()
 }
 function contact(){
  const obj=s.target?.pos||goal
  if(!obj||near&&s.v.length()<9)return
  const foe=!!s.target,xz=range(obj),tag=foe?yellow:blue
  const q=foe?obj:relative(obj,0,3,0),f=q.clone().applyMatrix4(cam.matrixWorldInverse)
  const v=q.clone().project(cam),dx=v.x*m,dy=-v.y*310
  const limitX=m*(inCab?.784:.9),limitY=inCab?125:146
  const edge=f.z>=0||abs(dx)>limitX||dy>limitY||dy< -177
  const dist=Math.round(xz)+' M'
  c.save();shadow()
  if(edge){
   const a=f.z>=0?atan2(f.z,f.x):atan2(dy,dx)
   const k=min(limitX/max(.001,abs(cos(a))),limitY/max(.001,abs(sin(a))))
   const x=m+k*cos(a),y=296+k*sin(a)
   c.save();c.translate(x,y);c.rotate(a)
   line([[-6,-9],[4,0],[-6,9]],tag,3.5);c.restore()
   label(dist,x-24*cos(a),y-21*sin(a)+5,14,bone,abs(cos(a))<.3?'center':cos(a)>0?'right':'left',.6)
  }else if(!foe){
   const x=m+dx,y=310+dy
   diamond(x,y,11,tag);fill(x-1.7,y-1.7,3.4,3.4,bone)
   label(dist,x,y-19,14,bone,'center',.65)
  }else{
   const boss=s.target.boss
   const d=310/(Math.tan(PI*cam.fov/360)*max(1,-f.z))
   const r=clamp(d*(boss?5.75:3.52),boss?43:25,boss?125:55)
   const x=clamp(m+dx,15+r,w-15-r),y=310+dy,ry=r*(boss?1.05:.61)
   const name=boss?'RHINO':'GNAT',hp=clamp(boss?s.ap/recipe.rhinoArmour:s.target.hp/recipe.droneHull)
   const yy=max(blast?153:110,y-ry-(boss?28:13))
   for(const side of [-1,1])for(const row of [-1,1]){
    const a=x+side*r,b=y+row*ry,l=min(r*.32,12)
    line([[a-side*l,b],[a,b],[a,b-row*l]],tag,2)
   }
   if(s.hitGlow>0){
    c.globalAlpha=clamp(s.hitGlow)
    for(const i of [-1,1])line([[x+9*i,y+4],[x+14*i,y],[x+9*i,y-4]],bone,1.6)
    c.globalAlpha=1
   }
   label(name+'   '+dist,x,yy-8,13,bone,'center',.98)
   fill(x-48,yy-3,96,3.4,'#162333');fill(x-48,yy-3,96*hp,3.4,red)
  }
  c.restore()
 }
 function callout(){
  if(!blast)return
  const col=outside?mint:'#ffb47e',x=m,y=w<1050?104:88
  const msg=outside?'CLEAR':s.empty?'MOVE':touching?'BOOST SIDEWAYS':navigator.getGamepads?.()[0]?'A   /   BOOST SIDEWAYS':'SHIFT   /   BOOST SIDEWAYS'
  const width=outside?168:s.empty?163:touching?246:326
  strip(x-width/2,y-19,width,34,outside?'#062227ec':'#45171bf2')
  fill(x-width/2,y+13,width*clamp(eta/2.73),2.75,col)
  label(msg,x-width/2+14,y+4,14.5,col,'left',1.25)
  label(eta.toFixed(1)+' S',x+width/2-13,y+4,14.5,bone,'right',.85)
  if(!outside){
   for(const sign of [-1,1]){
    const j=x+(width*.5+12)*sign
    line([[j,y-10],[j+sign*7,y-2],[j,y+6]],col,2.6)
   }
  }
 }
 function radio(){
  const sub=mission.notice
  if(!sub)return
  const [a,b,name,lineText]=sub
  c.save();c.globalAlpha=clamp((b-t)*5)*clamp((t-a)*7)
  const y=inCab?429:598
  const font=17
  c.font='600 '+font+'px Arial, sans-serif'
  const len=c.measureText(lineText).width
  const limit=w*(touching?.64:inCab?.71:.73),space=min(limit,len+123)
  const wrap=len>limit-122
  const r=space/2+29
  const g=c.createLinearGradient(m-r,0,m+r,0)
  for(const j of [0,.1,.9,1])g.addColorStop(j,j===0||j===1?'#03071200':'#030712bf')
  fill(m-r,y-(wrap?36:21),2*r,wrap?52:31,g)
  shadow()
  label(name,wrap?m:m-space*.5,y-(wrap?18:0),13,name==='VANGUARD'?blue:yellow,wrap?'center':'left',1.5)
  if(!wrap)fill(m-space*.5+100,y-12,1,13,'#91bdcd85')
  label(lineText,m+(wrap?0:57),y+(wrap?5:0),min(font,(limit-12)/len*font),bone,'center',0,600)
  c.restore()
 }
 if(s.flash){
  const g=c.createRadialGradient(m,310,125,m,310,w*.52)
  g.addColorStop(0,'#e7331a00');g.addColorStop(1,'#e7331ad6')
  c.save();c.globalAlpha=s.flash;fill(0,0,w,h,g);c.restore()
 }
 tape();orders();contact();callout();radio();panels()
 c.restore()
}
