import {g12} from './ground.mjs';import {rocker13} from './foot.mjs'
// Continue each original thigh boundary into a knee, shin, ankle and closed shoe.
export function extend12(P,faces,step,side,prev){
 const rows=[]
 for(let row=step;row<=76;row+=step){
  const ring=[]
  for(let a=0;a<84;a+=step){
   ring.push(P.length/6)
   P.push(side*(96+44*Math.sin((a-12)*Math.PI/42)),40*Math.cos((a-12)*Math.PI/42),1129+row*7,0,248+row,0)
  }
  for(let i=0;i<prev.length;i++){
   const j=(i+1)%prev.length,u=side>0?i:j,v=side>0?j:i
   faces.push(prev[u],prev[v],ring[u],prev[v],ring[v],ring[u])
  }
  rows.push(ring);prev=ring
 }
 // Pair medial and lateral points at equal distances along the sole.
 // No triangle spans the bend from heel to toe.
 const at=k=>prev[(k+12/step+prev.length)%prev.length]
 const tri=(a,b,c)=>faces.push(a,side>0?b:c,side>0?c:b)
 for(let k=0;k<42/step;k++){
  if(k)tri(at(k),at(k+1),at(-k))
  if(k<42/step-1)tri(at(k+1),at(-k-1),at(-k))
 }
 return {rows}
}
const shin12=[[-225,79,87,94],[-159,70,80,82],[-108,62,68,69],[-66,54,59,56],[-39,52,56,52],[-16,53,57,48],[5,51,54,46],[24,47,47,46],[51,46,43,50],[90,48,42,61],[130,50,40,74],[161,48,38,77],[196,44,36,70],[245,36,32,56],[293,31,31,42],[325,30,30,37],[363,31,32,32]]
// Row, radius, fore extent, heel extent, height above sole.
const boot12=[[52,31,32,34,158],[54,34,37,39,140],[56,36,40,43,127],[58,37,44,47,111],[60,40,51,54,96],[62,41,66,60,84],[64,43,91,65,74],[66,47,122,68,64],[68,51,175,70,55],[70,53,197,70,43],[72,54,203,71,28],[74,55,205,72,17],[76,54,201,70,0]]
function lookup12(K,u){
 let i=0
 while(i<K.length-2&&K[i+1][0]<u)i++
 let a=K[i],b=K[i+1],l=K[i-1]||a,r=K[i+2]||b
 let h=b[0]-a[0],t=Math.max(0,Math.min(1,(u-a[0])/h))
 return a.slice(1).map((x,k)=>x+(b[k+1]-x)*t*t*(3-2*t)+h*t*(1-t)*((1-t)*(b[k+1]-l[k+1])/(b[0]-l[0])-t*(r[k+1]-a[k+1])/(r[0]-a[0])))
}
export function legSurface12(mesh,m,cfg){
 const {unit,cross,dot,mix,ease,sum}=g12
 const {step,v}=mesh,G=m.ground
 const B=x=>Math.exp(-x*x),size=cfg.actor==='Erik'?1.04:cfg.actor==='Anika'?.952:1
 for(const tr of mesh.fork.tracks){
  const {side,extension}=tr,leg=G.legs[side===1?1:0]
  const {upper,lower,knee,x,ankle,X,F,sole}=leg
  const lane=[]
  for(let a=0;a<84;a+=step){
   const angle=(a-12)*Math.PI/42,lat=Math.sin(angle),fore=Math.cos(angle)
   lane.push({lat,fore})
  }
  for(let row=-12;row<=76;row+=step){
   const ring=row<=0?tr.rows[(row+26)/step]:extension.rows[row/step-1]
   const d=row<=0?-35+15*row:row<14?-35+5*row:35+(G.S-105)*(row-14)/38
   const blend=ease(-12,-2,row)
   const t=ease(-114,114,d),D=unit(mix(upper,lower,t))
   const top=unit(cross(x,D)),out=unit(cross(D,top))
   const round=Math.max(0,34-Math.abs(d))**2/136
   const ctr=sum(sum(knee,d<0?upper:lower,d),sum(lower,upper,-1),round)
   const [rx,rf,rb]=lookup12(shin12,d)
   const boot=lookup12(boot12,row)
   const heel=ease(39,55,row)
   const load=leg.bend/90
   for(let a=0;a<ring.length;a++){
    const {lat,fore}=lane[a],i=ring[a]*10
    // A broad inner quad, the patella, paired calf heads and a shin ridge.
    const kneecap=B((d+10)/31)*B(lat/.49)*Math.max(0,fore)
    const med=B((lat+.6)/.34)*Math.max(0,fore)
    const bulge=(5*B((d+63)/43)*med+3.8*B((d-10)/26)*Math.abs(lat)+4*B((d-121+22*lat)/66)*Math.max(0,-fore))
    let u=side*lat*(rx+bulge)*size
    let w=fore*(fore>=0?rf:rb)*size
    w+=(7.3+3.5*load)*kneecap+6*B((d+62)/44)*med
    w+=Math.max(0,fore)*(3.9*B((d-146)/119)*B((lat+.12)/.22)-3.2*B((d-21)/9))
    w+=Math.max(0,-fore)*((3+4*load)*B(d/23)-4.7*B((d-147-20*lat)/68)*B((lat+.42)/.45))
    u+=side*(3.5*B((d-90)/55)-4*B((d-185)/86))
    // Shortening the calf moves its fullest section up the shin.
    const tension=leg.foot.load*Math.sin(leg.foot.pitch)
    w-=tension*Math.max(0,-fore)*(8*B((d-132)/56)-5*B((d-225)/62))
    u*=1+.069*tension*B((d-138)/62)
    let pos=sum(sum(ctr,out,u),top,w)
    if(row>39){
     const [radius,toe,back,h]=boot
     const flat=ease(60,72,row)
     const power=.99-.38*flat
     const y=(toe-back)*.5+(toe+back)*.5*Math.sign(fore)*Math.pow(Math.abs(fore),power)
     const lateral=radius*Math.sign(lat)*Math.pow(Math.abs(lat),power)*(1+flat*(.08*B((y-136)/40)-.19*B((y+40)/64)-.13*B((y-33)/43)))
     const r=leg.foot
     const stretch=1+.055*r.load*flat*B((y-128)/56)
     const lateralFit=side*(lateral*stretch-4*flat*ease(122,197,y))*size
     const height=h+Math.max(0,52-row)*(G.S-105)/38
     const cushion=r.compression*ease(0,29,height)*(1-.62*ease(143,200,y))
     const arch=ease(62,68,row)*(1-ease(72,76,row))*4.4*ease(152,200,y)
     const [yy,zz]=rocker13(y,height+arch-cushion,r)
     const sh=sum(sum(leg.origin,X,lateralFit),F,yy)
     sh[2]+=zz
     // Turn the cuff onto the shin axis above the articulated ankle.
     const follow=ease(72,160,height)
     const collar=sum(sum(sum(ankle,lower,88-height),out,lateralFit),top,y)
     pos=mix(pos,mix(sh,collar,follow),heel)
    }
    for(let c=0;c<3;c++)v[i+c]+=blend*(pos[c]-v[i+c])
    if(row>=-8){
     v[i+6]=lat;v[i+7]=row;v[i+8]=fore;v[i+9]=2
    }
   }
  }
  leg.minZ=Math.min(...extension.rows.at(-1).map(i=>v[10*i+2]))
 }
}
