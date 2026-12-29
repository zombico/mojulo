// Append contiguous ranges to each original batch. Switch only its draw range.
const treatments=['Original','Iron Rose','Harmony']
let treatment=['original','ship','harmony'].indexOf(opt.get('art'))
if(treatment<0)treatment=2
const exhibits=new Map()
function range(g){
 const a=g.userData.ends
 g.setDrawRange(0,a[treatment])
}
function fitParts(parts,role,count,common,extra){
 const old=parts.bake().index.count
 common()
 const shared=parts.bake().index.count
 if(extra)extra()
 const g=parts.bake(),all=g.index.count
 if(shared-old!==36*count || all-shared!==(extra?36*320:0))throw Error('Fitting budget '+role)
 g.userData.ends=[old,extra?all:old,shared]
 g.userData.craft=role
 const key=role===4?'cab':exhibits.size
 exhibits.set(key,g)
 range(g)
 return g
}
function issue(next){
 treatment=next
 exhibits.forEach(range)
}
// A forged collar, dark insulating seat and ceramic service plates. One unit is
// a box in an existing mesh. No changes to the simulation or placement seeds.
function roseFit(a){
 const plate=0xd9cfb8, seat=0x161f29, steelBlue=0x627584, oxide=0xa4482b
 function panels(){
  for(const s of [-1,1]){
   for(let j=0;j<6;j++){
    const x=-30+j*9
    a.box([x,4,s*11.1],[6.5,6.85,.56],seat)
    a.box([x,4.4,s*11.59],[5.8,5.25,.53],j===1?signal:steelBlue)
    a.box([x,6.94,s*11.95],[5.8,.29,.25],plate)
    a.box([x,.6,s*11.8],[4.1,.36,.38],j%3===1?cold:iron,[0,0,0],j%3===1?3:2)
    const u=-5+j*6.8
    a.box([u,0,s*23.64],[6.44,8.7,.52],seat)
    a.box([u,.2,s*24.06],[5.92,7.22,.57],j===2?oxide:plate)
    a.box([u,4.69,s*19],[6.21,.6,8.6],j===2?signal:steelBlue)
    a.box([u,-2.3,s*24.46],[3.3,.74,.22],iron)
   }
   for(let j=0;j<8;j++){
    const u=j*PI/4
    for(const x of [36,48])a.box([x,5.51*cos(u),s*19+5.51*sin(u)],[x===36?4:2.45,.98,4.4],j%2?steelBlue:iron,[u,0,0],2)
   }
   for(let j=0;j<3;j++){
    a.box([-48+5.5*j,12.56,s*4],[5.1,1.54,5.23],j===2?oxide:plate)
    a.box([-49+j*5,6,s*8],[4.55,3.14,.93],0x293440)
   }
   for(let j=0;j<5;j++){
    a.box([-19+j*7,7.56,s*4],[6.35,3.4,6.23],j%3===0?iron:plate)
    a.box([51.74,-4.4+j*2.25,s*4.2],[1.47,1.45,7.66],j===2?oxide:seat,[0,0,.27],2)
   }
  }
 }
 function shipOnly(){
  for(const s of [-1,1]){
   for(let j=0;j<10;j++){
    const u=j*PI/5
    for(let k=0;k<5;k++)a.box([32+k*4.6,5.85*cos(u),s*19+5.85*sin(u)],[2.1,.77,3.45],k===4?cold:k===2?oxide:plate,[u,0,0],k===4?3:2)
    for(let k=0;k<4;k++){
     a.box([-47+j*4.55,-2+k*1.21,s*9.04],[3.98,.86,.85],k===0?steelBlue:k===2?seat:iron)
     a.box([29+j*2.29,6.84,s*(.98+k*1.98)],[1.87,.94,1.61],k===3?plate:j%3?steelBlue:seat)
    }
   }
   for(let j=0;j<5;j++)for(let k=0;k<6;k++)
    a.box([-5+j*6.8,5.37,s*(15.9+k*1.24)],[4.8,.93,.74],j===2?oxide:seat)
  }
 }
 return fitParts(a,1,160,panels,shipOnly)
}
function towerFit(a,h){
 return fitParts(a,2,48,()=>{
  for(let i=0;i<4;i++){
   const u=i*PI/2
   function clampAt(r,y,w,l,d,c,mat=0,roll=0){
    a.box([r*sin(u),y,r*cos(u)],[w,l,d],c,[0,u,roll,'YXZ'],mat)
   }
   clampAt(1.5,h*.21,.37,h*.40,.42,iron,2,.35)
   clampAt(1.5,h*.21,.37,h*.40,.42,iron,2,-.35)
   clampAt(2.32,h*.12,1.14,h*.17,.95,0x73452f)
   clampAt(2.32,h*.40,.91,h*.31,.75,cream)
   clampAt(2.78,h*.39,.56,h*.23,.2,0x1b2534)
   clampAt(2.91,h*.42,.18,h*.115,.1,0xff8b42,3)
   for(let j=0;j<3;j++)clampAt(2.48,h*(.21+j*.13),1.25,.43,1.13,iron,2)
   clampAt(1.97,h*.56,3.74,1.3,1.41,0x884632)
   clampAt(2.16,h*.65,3.89,.38,1.01,iron,2)
   clampAt(1.4,h*.69,2.94,1.22,1.42,0xcebe9e)
  }
 })
}
function anchorFit(a){
 return fitParts(a,3,64,()=>{
  for(let i=0;i<8;i++){
   const u=i*PI/4
   function shoe(r,y,w,h,d,c,mat=0){
    a.box([r*sin(u),y,r*cos(u)],[w,h,d],c,[0,u,0],mat)
   }
   shoe(9.9,1.13,6.41,.3,2.81,black)
   shoe(9.96,1.28,4.56,.23,1.53,0x8b461c)
   shoe(11.35,1.26,6.85,.65,.66,0xb3a88e,2)
   shoe(7.9,1.08,5.85,.64,1.38,0x707b83,2)
   shoe(6.27,.88,3.91,.43,1.87,black)
   shoe(5.55,1.13,2.87,.26,.33,0x9da8a6,2)
   shoe(3.49,.85,2.57,.35,2.73,iron)
   shoe(2.91,1.07,1.98,.26,.51,0xe78239)
  }
 })
}
function canopyFit(set,W,tile){
 return fitParts(set,4,48,()=>{
  for(const s of [-1,1]){
   const x=W-.116
   tile(s*x,.888,.746,.199,.119,.028,black,0,-s*.23)
   tile(s*x,.886,.719,.168,.093,.014,0x4a5563,0,-s*.23)
   for(let j=0;j<8;j++)tile(s*(x-.055+j*.015),.875+.0035*j,.696,.009,.063,.014,0x121926,0,-s*.23)
   tile(s*x,.859,.684,.122,.004,.01,0xd48339,0,-s*.23)
   tile(s*(x+.045),.927,.69,.052,.009,.01,0xeeb873,3)
   for(let j=0;j<4;j++){
    const m=W-.028-j*.012,y=.662-j*.089
    tile(s*m,y,.82,.051,.046,.035,iron,0,-s*.13)
    tile(s*m,y,.79,.04,.024,.021,black,0,-s*.13)
    tile(s*m,y,.765,.026,.006,.013,j===3?0xff9e48:0xb9b49c,j===3?3:0)
   }
  }
 })
}
