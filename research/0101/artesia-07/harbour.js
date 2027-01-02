function harbour9({actor,role,head,torso,bead,cord,lock,portrait,group}){
 const ship=role==='morwen',gold=0xffc968,light=0xffebbd,leather=0x60302b,ink=0x2c1830
 const hair=ship?0x7c2b29:0x24182c,scarf=ship?0xb03526:0x187677
 bead(head,hair,0,-17,1648,141,143,107)
 bead(head,ship?0x501b2a:0x19162a,0,-76,1585,136,107,134)
 const root=group(head);root.position.set(0,-.121,1.65)
 function strand(ps,w,normal=[0,1,.26],parent=head){return lock(parent,ps,w,normal)}
 for(let j=-8;j<=8;j++){
  const a=j*.221,x=Math.sin(a),y=-Math.cos(a)
  strand([[0,0,1747],[x*96,y*104-19,1721],[x*145,y*156-21,1645],[x*144,y*158-21,1571],[x*109,y*134-32,1467+15*Math.cos(j*4)]],41,[x,y,.18])
 }
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5,x=Math.cos(a),y=Math.sin(a)
  if(ship){
   strand([[0,0,30],[75*x,42*y,122],[112*x,76*y,154],[94*x,76*y,202],[21*x,-6,205]],46,[x,y,.13],root)
  }else{
   strand([[0,0,30],[52*x,48*y-54,4],[68*x+28,63*y-97,-105],[59*x+52,44*y-128,-236],[52*x+102,49*y-105,-389],[48*x+144,28*y-61,-458+28*Math.sin(3*j)]],37,[x,y,.14],root)
  }
 }
 bead(root,hair,0,-24,ship?164:-25,ship?96:67,ship?67:58,ship?63:48)
 bead(root,gold,0,0,ship?78:7,ship?73:56,57,20)
 for(const a of [-1,1]){
  bead(head,ship?0xb86545:0xf8ac7c,a*114,30,1545,20,19,31)
  bead(head,gold,a*123,44,1522,9,10,9)
  if(!ship){
   cord(head,gold,3.6,Array.from({length:21},(_,i)=>[a*(128+16*Math.sin(i*Math.PI/10)),46,1499+23*Math.cos(i*Math.PI/10)]))
   bead(head,0x49e1d4,a*128,47,1479,8,9,12)
  }
  for(let j=0;j<3;j++){
   const x=130+8*j
   strand([[0,18,1741],[a*99,68,1691],[a*x,67-j*19,1621],[a*(x-1),61-j*19,1571],[a*(x+11),62-j*20,1510],[a*(x-10),76-j*22,ship?1480+j*21:1424+j*23]],22,[a*.73,1,.28])
  }
 }
 if(ship){
  for(let j=-2;j<3;j++){
   const x=j*48
   strand([[x*.65,33,1724],[x*.84-25,109,1698],[x,139-Math.abs(j)*15,1662],[x+35,138-10*Math.abs(j),1624],[x+45,129-12*Math.abs(j),1616+10*j]],32)
  }
  // Brass work lenses sit above the brow. Their strap passes behind the bun.
  cord(head,leather,13,Array.from({length:33},(_,i)=>[157*Math.sin(i*.19635),164*Math.cos(i*.19635)-15,1666+18*Math.cos(i*.19635)]))
  for(const a of [-1,1]){
   const g=group(head);g.position.set(.058*a,.13,1.693);g.rotation.z=-a*.32;g.rotation.x=.4
   for(const [z,r,c] of [[0,56,leather],[9,52,gold],[17,44,ink],[21,38,0x337b82]])bead(g,c,0,z,0,r,11,r)
   bead(g,0xc4fffc,12,32,15,12,2,7)
   cord(torso,leather,16,[[a*131,-9,1452],[a*130,123,1373],[a*101,163,1302],[a*88,142,1193]])
   bead(torso,gold,106*a,178,1316,13,7,13)
  }
  cord(torso,0x834328,14,[[109,164,1228],[171,158,1403]])
  cord(torso,gold,4,[[-105,164,1309],[-55,174,1297],[0,178,1292],[55,174,1297],[105,164,1309]])
  cord(torso,0x492536,22,[[136,158,1418],[207,158,1390]])
 }else{
  for(let j=0;j<5;j++){
   const x=18+j*14
   strand([[x,-6,1740],[x-28,109,1722-j*7],[x-64,146,1683-j*5],[x-121,139,1634-j*7],[x-154,78,1553+j*18]],38-j)
  }
  strand([[32,27,1732],[75,116,1692],[125,101,1631],[136,86,1573]],34)
  for(let i=0;i<3;i++)cord(head,i===1?gold:scarf,i===1?4:10,Array.from({length:27},(_,j)=>{
   const a=(j/26-.5)*Math.PI
   return [154*Math.sin(a),18+i*8,1587+Math.cos(a)*177]
  }))
  for(const a of [-1,1])for(const n of [0,1])cord(torso,n?gold:0x259394,n?3:16,[[a*167,55,1414],[a*144,126,1368],[a*83,161,1298],[0,164,1244]])
  for(const a of [-1,1])cord(torso,gold,3,[[a*166,65,1417],[a*145,143,1368],[a*83,178,1298],[0,183,1244]])
  bead(torso,0x70372d,0,175,1251,38,14,38)
  bead(torso,gold,0,184,1251,32,12,32);bead(torso,0x133253,0,191,1251,25,8,25)
  cord(torso,light,4,[[-11,202,1236],[11,202,1266]])
 }
 return {act(t,clip){
  const blink=Math.abs((t+(ship?1.27:.51))%4.4-1.78)<.079
  portrait(blink,Math.round(1.2*Math.sin(t*1.65)),clip==='wave'||!ship,false)
  root.rotation.x=ship?.041*Math.sin(t*3):.084+.104*Math.sin(t*2.71)
  root.rotation.y=(ship?.055:.145)*Math.cos(t*2.25)
 }}
}

