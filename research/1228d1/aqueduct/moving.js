function finish(){
 const data=new Float32Array(verts);verts=null
 if(!data.every(Number.isFinite))fail('Degenerate mesh')
 return data
}
function deck(){
 verts=[];seed=678
 for(const i of [-1,1]){
  for(let j=0;j<19;j++){
   const x=(j-9)*.536
   chunk(x,i*1.134,deckZ+.399,.53,.215,.74,randomStone(),.025)
   chunk(x,i*1.16,deckZ+.837,.532,.296,.117,marble,.018)
   if(j%3===0){
    bevel(x,i*1.293,deckZ+.412,.135,.092,.646,patina,1,.015)
    for(let z of [.24,.56])line([x,i*1.295,deckZ+z],[x,i*1.371,deckZ+z],.056,brass,1,9)
   }
  }
  for(let z of [.07,.69])bevel(0,i*1.248,deckZ+z,10.21,.09,.088,brass,1,.016)
  for(let y of [.68,.8])bevel(0,i*y,deckZ+.31,10.22,.073,.14,ore,1,.018)
 }
 for(let j=0;j<16;j++)chunk((j-7.5)*.639,0,deckZ+.12,.634,2.16,.24)
 slab(0,0,deckZ+.265,10.18,1.83,.04,0x327f80,4)
 for(let x of [-4.9,-2.95,0,2.95,4.9]){
  for(let y of [-1,1])bevel(x,y,deckZ+.47,.103,.08,.92,ore,1)
  bevel(x,0,deckZ+.96,.104,2.06,.09,ore,1)
 }
 return finish()
}
function carriage(x){
 const z=deckZ+1.58
 for(let y of [-1,1]){
  const centre=[x,y*.89,z]
  for(let [r,w,c] of [[.82,.079,ore],[.77,.047,brass],[.62,.034,brass],[.34,.058,patina],[.19,.081,brass]])ring(centre,X,Z,r,w,c,1,36)
  for(let k=0;k<16;k++){
   const u=[cos(k*T/16),0,sin(k*T/16)]
   line(add(centre,u,.2),add(centre,u,.78),.033,brass,1,6)
   line(add(centre,u,.815),add(centre,u,.93),.071,brass,1,6)
  }
  for(let i of [-1,1]){
   line([x+i*.65,y*.85,deckZ+.44],centre,.09,patina,1,7)
   line([x+i*.65,y*.64,deckZ+.63],[x+i*.65,y*.88,deckZ+.63],.26,ore,1,17)
  }
 }
 line([x,-1.16,z],[x,1.16,z],.167,brass,1,17)
 for(let i=-4;i<=4;i++)ring([x,i*.169,z],X,Z,.46,.095,i%3?patina:brass,1,20)
 for(let y of [-1.18,1.18])line([x,y,z],[x,y*1.085,z],.136,0xffdd88,1,8,.04)
}
function pillar(s,x,k,t){
 const lost=s.phases.find(b=>b.lost===k)?.begin??(s.gone.includes(k)?releaseAt:Infinity)
 const dt=t-lost
 const recovered=s.commands.includes(k)
 if(dt>=0&&recovered)return
 const failed=dt>=0
 if(!failed||!s.clear){
  for(let j=0;j<3;j++)chunk(x,0,.47+j*.178,1.04,1.49,.166,j===1?rock:chalk)
 }
 if(failed){
  const strength=clamp((s.history[0].contacts.find(a=>a.id===k)?.N??60000)/60000,.72,1.4)
  seed=711
  for(const {p,v,faces} of cuts){
   const [cx,cy,h]=p,b=.35+rand()*.65
   let vx=2.1*cx+1.3*(rand()-.5),vy=Math.sign(cy)*(.88+rand()*.92)+1.54*cy
   const launch=(rand()-.47)*1.5,ground=.01+v**(1/3)*.28
   const limit=(launch+sqrt(launch*launch+2*gravity*(h-ground)))/gravity
   const u=min(dt,limit),a=u*(2+rand()*4),j=u*(rand()-.5)*8
   const r=u*strength+.073*(1-exp(-10*max(0,dt-u)))
   const at=[x+cx+vx*r,cy+vy*r, h+launch*u-gravity*u*u*.5]
   for(const [inside,...corners] of faces){
    const pts=corners.map(q=>{
     let [l,m,n]=sub(q,p),e=l*cos(a)+n*sin(a),f=n*cos(a)-l*sin(a)
     return add(at,[e,m*cos(j)+f*sin(j),f*cos(j)-m*sin(j)],.98)
    })
    for(let i=2;i<pts.length;i++){
     const A=pts[0],B=pts[i-1],C=pts[i],n=cross(sub(B,A),sub(C,A)),m=hypot(...n)
     if(m<.000001)continue
     const col=rgb(inside?0xb48155:chalk)
     for(const q of [A,B,C])verts.push(...q,...mul(n,1/m),...col,inside?5:0,0,0,0)
    }
   }
  }
  return
 }
 for(let i=0;i<7;i++){
  const h=.95+i*.444
  chunk(x,0,h+.216,.76,.96,.435,randomStone(),.022)
  for(let j of [-1,1]){
   drum(x+j*.31,-.433,h,.12,.43,chalk,0,undefined,9)
   drum(x+j*.31,.433,h,.12,.43,chalk,0,undefined,9)
  }
 }
 for(let h of [.97,1.14,3.96,4.14,4.32])chunk(x,0,h,.8,1.35+.62*(h>3),.155,marble)
 bevel(x,0,4.44,.8,2.08,.12,patina,1)
 for(let z of [1.31,3.81])bevel(x,0,z,.859,1.17,.094,ore,1)
 if(k==='east'&&s.commands.includes('sleeve')){
  for(let j=0;j<6;j++)bevel(x,0,1.49+j*.415,.926,1.26,.309,patina,1)
  for(let l of [-1,1])bevel(x+.34*l,-.644,2.53,.114,.176,2.92,brass,1)
 }
}
function moving(s,t){
 seed=902;verts=[]
 const pose=s.pose(t),cart=s.cart
 const tr=(x,y,z)=>[pose.p+(x-(pose.local??pose.p))*cos(pose.a)+z*sin(pose.a),y,pose.z+z*cos(pose.a)-(x-(pose.local??pose.p))*sin(pose.a)]
 if(cart!==null)carriage(cart*smooth(0,1.16,t))
 for(let i=0;i<deckMesh.length;i+=1)verts.push(deckMesh[i])
 for(let i=0;i<verts.length;i+=13){
  let [x,y,z]=tr(verts[i],verts[i+1],verts[i+2]-deckZ)
  verts[i]=x;verts[i+2]=z
  const n=verts[i+3],m=verts[i+5]
  verts[i+3]=n*cos(pose.a)+m*sin(pose.a);verts[i+5]=m*cos(pose.a)-n*sin(pose.a)
 }
 pillar(s,-3,'west',t);pillar(s,3,'east',t)
 if(s.commands.includes('shore')&&t<(s.phases.find(a=>a.lost==='shore')?.begin??(s.crushed.includes('shore')?releaseAt:Infinity))){
  for(let y of [-.78,.78]){bevel(1.8,y,2.18,.28,.3,4.46,wood,6);for(let z of [.37,3.65])bevel(1.8,y,z,.325,.35,.12,brass,1)}
  for(let y of [-1,1])line([1.8,.78*y,.37],[1.8,-.78*y,4.21],.083,wood,6,5)
  bevel(1.8,0,4.38,.3,2.38,.24,wood,6)
 }
 return finish()
}
