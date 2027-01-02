function reefSurvey(canvas,mini,s){
 const g=canvas.getContext('2d'),r=s.reef,h=s.hero
 const size=canvas.width
 const m=mini?7.4:size/86
 const pos=([x,z])=>[size/2+m*(x-(mini?h.p[0]:0)),size/2+m*(z-(mini?h.p[1]:-9))]
 g.fillStyle='#10263b';g.fillRect(0,0,size,size)
 function paint(rect,col){
  const [x,z,w,d]=rect,[u,v]=pos([x,z])
  g.fillStyle=col;g.fillRect(u-w*m/2,v-d*m/2,w*m,d*m)
 }
 const done=[r.live,r.east&&r.west,r.west,r.east,r.pearl,r.warden,s.has('storm')]
 const names=['Salt Stair','Court','Mirrors','Foundry','Archive','Gaoler','Storm']
 const k=reefRoom(h.p)
 for(let i=0;i<7;i++)paint(slabs[i],i===k?'#8d613e':done[i]?'#246463':r.seen&(1<<i)?'#3a5266':'#203950')
 for(const a of passages)paint(a,'#5c7880')
 for(const [x,z,i] of locks)paint([x,z,i===4?.89:4.5,i===4?3.9:.89],doorOpen(r,i)?'#79ffdd':'#ff7967')
 for(let i=0;i<7;i++){
  const [u,v]=pos(halls[i].slice(1))
  if(!mini){
   g.fillStyle='#fff3c8';g.textAlign='center';g.font='bold 17px Georgia'
   g.fillText(r.seen&(1<<i)?names[i]:'?',u,v-7)
  }
 }
 function dot(p,c,w){
  g.beginPath();g.arc(...pos(p),w,0,2*Math.PI);g.fillStyle=c;g.fill()
 }
 const a=reefPulse(s)
 if(a!==-1)dot(pads[a],'#ffcd58',8)
 for(const e of r.enemies)if(e.hp>0&&mini)dot(e.p,'#ff6961',5)
 for(const [id,x,z] of reefTargets)if((r.seen&(1<<reefRoom([x,z])))&&(id!=='lift'||s.has('storm'))&&(id!=='cache'||!r.pearl))dot([x,z],'#ffdda1',4)
 g.save();g.translate(...pos(h.p));g.rotate(-h.a)
 g.beginPath();g.moveTo(0,13);g.lineTo(-9,-10);g.lineTo(0,-5);g.lineTo(9,-10);g.closePath()
 g.strokeStyle='#171729';g.lineWidth=3;g.stroke();g.fillStyle='#fff';g.fill();g.restore()
}
function reefHud(s,set,label,mode){
 const r=s.reef,h=s.hero,p=h.p,d=q=>distance(p,q),n=reefRoom(p),i=reefPulse(s)
 set('place',n===-1?'Storm Reef':halls[n][0])
 set('goal',reefGoal(s))
 set('bag',h.hp+'/20　·　'+(r.pearl?'Pearl':'Ward')+'　·　'+(+r.west+ +r.east)+'/2')
 const boss=el('boss')
 boss.hidden=i<0||!!s.dialog||!!mode
 const j=i===0?'Sun plate':i===1?'Foundry':i===2?'Storm glass':'Storm drake　·　'+s.stage('storm')+' / 3'
 const k=i===0?'Hold K on the sun':i===1?'Ground a bolt to stun the guards':i===2?r.brittle?'Glass cracked　·　J to strike':'Lure him in, then guard on the sun':'Ward the wave, then the bolt'
 if(i>=0)set('boss','<small>'+j+'</small>'+k+'<i style="width:'+Math.floor((r.phase||0)*100)+'%"></i>')
 for(const e of r.enemies)if(e.hp>0&&d(e.p)<8.6)label(e.p,e.id==='C'?3:1.9,(e.id==='C'?'Gaoler':'Keeper')+'<i style="width:'+Math.ceil(e.hp/e.max*100)+'%"></i>',e.wind?'hot':'')
 const signs={exit:'Shore',lift:'Surface',cache:'Reliquary',glass:'Mirror',font:'Font',tablet:'Ledger',log:'Journal'}
 for(const [id,x,z] of reefTargets){
  if(id==='cache'&&r.pearl||id==='glass'&&r.west||id==='lift'&&!s.has('storm'))continue
  if(d([x,z])<7.6&&d([x,z])>2.41)label([x,z],1.91,signs[id])
 }
 if(n===1){
  if(!r.west)label([-6.3,5],.75,'‹  Mirrors')
  if(!r.east)label([6.3,5],.75,'Foundry  ›')
 }
 if(n===3&&!r.east&&r.enemies.slice(0,2).every(e=>e.hp<=0))label([20,0],3.42,'Bell')
 if(n===6&&i>=3&&d(pads[i])>2.33)label(pads[i],.71,'Ward','hot')
}
