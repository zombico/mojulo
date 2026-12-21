const allowed=name=>permitted.parts.includes(name)
const irregular=(i,j)=>.5+.5*sin(i*47.3+j*17.1+sin(j*8.7)*3)
// A front bevel, four chamfers and a backing block. The hidden core and
// pane stay put. Each stone returns into the opening at the window reveal.
function course(i,j,c){
 const z=j*.64+(i%2)*.29,y=i*.29+.15
 const near=allowed('facade')&&z>=5.65&&z<11.5
 const far=allowed('gallery')&&z>=11.5&&z<21
 if(!near&&!far)return box(face(z,y,.024),.105,.276,.63,c,-.202)
 const depth=.166+.077*irregular(i,j)
 const openings=[[9,1.38,1.23,1.24,.58],[13.3,.14,.71,1.9,1],[17.45,.75,.8,1.34,1]]
 const w=near?openings[0]:openings[z<15.45?1:2]
 const [mid,sill,r,h,s]=w
 const width=t=>sqrt(max(0,r*r-(max(0,t-sill-h)/s)**2))
 const lo=y-.138,hi=y+.138
 function block(l,r0,a,b){
  if(r0-l<.015||b-a<.014)return
  const cut=min(.026,(r0-l)/4,(b-a)/4)
  const ring=(d,t)=>[face(l+t,a+t,d),face(r0-t,a+t,d),face(r0-t,b-t,d),face(l+t,b-t,d)]
  const base=ring(-.008,0),rim=ring(depth-cut,0),top=ring(depth,cut)
  for(let n=0;n<4;n++){
   const k=(n+1)%4
   quad(base[n],base[k],rim[k],rim[n],tone(c,[.39,.59,.92,.48][n]))
   quad(rim[n],rim[k],top[k],top[n],tone(c,[.46,.74,1.02,.56][n]))
  }
  quad(...top,tone(c,.63))
 }
 const l=z-.312,u=z+.312
 if(hi<=sill||lo>=sill+h+r*s||abs(z-mid)>r+.32)return block(l,u,lo,hi)
 if(lo<sill)block(l,u,lo,sill)
 // The stone surround overlaps the stepped cuts. Cut conservatively at
 // the widest point to keep the full glass aperture exposed.
 const half=width(max(lo,sill))+.024
 block(l,min(u,mid-half),max(lo,sill),hi)
 block(max(l,mid+half),u,max(lo,sill),hi)
}
function surround(d,y,w,h,k){
 if(!(d===9?allowed('facade'):allowed('gallery'))||d===16.3)return
 const rise=d===9?.58:1
 for(let i=0;i<16;i++){
  const l=i*PI/16+.004,r=(i+1)*PI/16-.004
  const depth=.27+.04*irregular(i,d)+(i===7||i===8?.045:0)
  const stone=t=>[ [l,w],[r,w],[r,w+.245],[l,w+.245] ].map(([a,q])=>
   face(d+cos(a)*q,y+h+sin(a)*(q*rise+(q-w)*(1-rise)),t))
  const a=stone(k+.113),b=stone(depth)
  const c=tone(0x946050,.72+.28*irregular(i,d))
  for(let n=0;n<4;n++){const j=(n+1)%4;quad(a[n],a[j],b[j],b[n],tone(c,n===0?.36:.62))}
  quad(...b,tone(c,.72))
 }
 for(const s of [-1,1]){
  const at=(q,t)=>face(d+s*(w+q),y+t,.203)
  beam(at(.049,0),at(.049,h),.096,wood)
  for(let j=0;j<5;j++)box(face(d+s*(w+.162),y+h*(j+.5)/5,.155),.22,h/5-.012,.15,tone(0x945c44,.72+.28*irregular(j,s)),-.202)
 }
 box(face(d,y-.062,.222),.48,.123,2*w+.45,0x845d4c,-.202)
}
function slab(p,w,c,i,j){
 if(!allowed('paving')||p[2]<3||p[2]>21)return box(p,w,.115,.56,c,-.22)
 const y=.002+irregular(i,j)*.011
 const ring=(t,h)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[p[0]+u*(w/2-t)-.22*v*(.28-t),h,p[2]+v*(.28-t)])
 band(ring(0,-.084),ring(0,y-.017),tone(c,.72))
 band(ring(0,y-.017),ring(.022,y),c)
}
function joinery(d){
 if(!allowed('supports'))return
 for(const h of [.51,2.78,3.81]){
  box(face(d,h,.44),.312,.106,.31,iron)
  for(const z of [-.081,.081])box(add(face(d,h,.61),[0,0,z]),.036,.048,.045,0x94796a)
 }
 for(let j=0;j<3;j++)box(face(d,3.96+j*.075,.54+j*.064),.47+j*.16,.069,.32,tone(wood,.84+.15*j))
}
