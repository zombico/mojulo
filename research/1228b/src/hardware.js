// Machined equipment, in metres in the campaign rig's local +Z up, +Y forward space.
// Primary load paths stay visible. Fine fittings are an optional second draw range.
function markings(id,number=12){
 const c=document.createElement('canvas');c.width=512;c.height=256
 const g=c.getContext('2d')
 if(id===2){
   g.fillStyle='white'
   g.textAlign='center'
   g.font='900 163px Arial, sans-serif'
   g.fillText('RH '+String(number).padStart(2,'0'),256,185,502)
   let badge=new T.CanvasTexture(c);badge.anisotropy=4;return badge
 }
 g.fillStyle='white';g.textAlign='center';g.font='900 194px Arial, sans-serif'
 g.fillText(['07','21'][id],246,179)
 g.clearRect(0,108,512,6);g.fillRect(134,209,239,9)
 for(let k=0;k<5;k++)g.fillRect(86+13*k,49,7,53)
 g.font='bold 22px Arial, sans-serif';g.fillText(['V G','C L'][id],395,176)
 let tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex
}
function armour(rig,bone,obj){
 const id=rig.id,name=bone.id,sg=name.endsWith('L')?-1:1,h=id===2
 const paint=[0x495f6f,0xb82f27][id],trim=[0xe9962f,0xe2ddc7][id]
 const aux=[0x233447,0x7c2125][id],alloy=0x817971,black=0x10161c,matt=0x202931
 const lamp=0x87ecff
 const bulk=[[],[]]
 let set=0,transform=null
 function quad(a,b,c,d,r,k=0,mapping=false){
  if(transform){
   a=transform(a);b=transform(b);c=transform(c);if(d)d=transform(d)
  }
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
  const channel=bulk[set]
  const color=[(r>>16)/255,((r>>8)&255)/255,(r&255)/255]
  for(const j of d?[0,1,2,0,2,3]:[0,1,2]){
   const x=[a,b,c,d][j]
   channel.push(x.x,x.y,x.z,n.x,n.y,n.z,...color,k,mapping?(j===0||j===3?0:1):0,mapping?(j<2?0:1):0,mapping?1:0)
  }
 }
 // Eight-corner tapered pressing with a returned edge.
 function slab(x,y,z,w,d,l,r,bevel=.07,tx=0,ty=0,taper=1,k=0){
  const u=min(bevel,w*.22,d*.22),edge=min(l*.16,u*.64)
  function loop(level,shrink){
   const a=w*.5*mix(1,taper,level)-shrink,b=d*.5-shrink
   const t=min(u,a*.6,b*.6)
   return [[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]].map(([i,j])=>V(x+i+tx*(level-.5),y+j+ty*(level-.5),z+l*(level-.5)))
  }
  const rings=[loop(0,edge),loop(edge/l,0),loop(1-edge/l,0),loop(1,edge)]
  for(let i=0;i<8;i++){
   let j=(i+1)%8
   for(let a=0;a<3;a++)quad(rings[a][i],rings[a][j],rings[a+1][j],rings[a+1][i],r,a!==1&&k===0?6:k)
  }
  for(let i=1;i<7;i++){
   quad(rings[3][0],rings[3][i],rings[3][i+1],null,r,k)
   quad(rings[0][0],rings[0][i+1],rings[0][i],null,r,k)
  }
 }
 function rod(p,q,a,r,k=2,b=a,n=9){
  const v=V(...p),w=V(...q),axis=w.clone().sub(v).normalize()
  const u=axis.clone().cross(abs(axis.z)<.8?V(0,0,1):V(0,1,0)).normalize(),t=axis.clone().cross(u)
  const at=(e,R,i)=>e.clone().addScaledVector(u,R*cos(i*tau/n)).addScaledVector(t,R*sin(i*tau/n))
  for(let i=0;i<n;i++){
   let j=i+1,A=at(v,a,i),B=at(v,a,j),C=at(w,b,j),D=at(w,b,i)
   quad(A,B,C,D,r,k);quad(v,B,A,null,r,k);quad(w,D,C,null,r,k)
  }
 }
 const rail=(a,b,t=.034,r=alloy)=>rod(a,b,t,r,2,t,6)
 const stripe=(x,y,z,w,d,l,c)=>slab(x,y,z,w,d,l,c,.008)
 function serial(x,y,z,w,l,s){
  const at=(i,j)=>V(x-s*i*w,y,z+j*l)
  quad(at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5),0xffeacc,5,true)
 }
 function fasten(x,y,z,dir=1,r=.043){
  rod([x,y,z],[x,y+.032*dir,z],r,black,2,r,6)
  rod([x,y+.031*dir,z],[x,y+.051*dir,z],r*.64,alloy,1,r*.64,6)
 }
 function vent(x,y,z,w,l,dir,count){
  slab(x,y,z,w,.09,l,black,.024)
  for(let i=1;i<=count;i++)slab(x,y+.07*dir,z+l*(i/(count+1)-.5),w*.91,.095,l/(count+1)*.46,0x424448,.01,0,-.063*dir)
 }
 if(h){
  forgeHydra(rig,bone,{quad,slab,rod,rail,fasten,vent,stripe,
    detail:t=>{set=t},basis:fn=>{transform=fn}})
 }else if(name.startsWith('armUp')){
  const offset=sg*.30,z=.16
  slab(offset,-.05,z,1.41,1.9,1.12,aux,.23,-sg*.24,-.13,.83)
  slab(offset+sg*.04,-.05,z+.31,1.56,2.01,.60,trim,.24,-sg*.18,-.2,.8)
  slab(offset+sg*.10,-.005,z-.24,1.45,2.08,.54,paint,.17,-sg*.1,-.03,.98)
  slab(offset+sg*.65,-.13,z-.54,.35,1.53,.52,aux,.09,-sg*.22,-.06,.95)
  slab(offset+sg*.16,-.06,z+.64,.86,1.49,.12,paint,.075)
  set=1
  for(let e of [-1,1]){
   let y=-.01+e*(1.04+.012)
   stripe(offset+.10*sg,y,z-.24,1.11,.088,.42,sg===1?aux:matt)
   if(sg===1)serial(offset+.10*sg,y+e*.05,z-.24,.74,.406,e)
   else vent(offset+.1*sg,y+.035*e,z-.24,.66,.35,e,3)
   for(let i of [-1,1])fasten(offset+.10*sg+i*.476,y+.038*e,z-.24,e,.044)
   for(let j=0;j<3;j++)slab(offset+sg*(.045+j*.173),-.05+e*(1.001),z+.245,.095,.094,.35,aux,.012,sg*.135,-.115,.92)
  }
  for(let i=0;i<6;i++)stripe(offset+.14*sg,i*.177-.56,z+.705,.61,.082,.025,black)
  // Access hatch, heat sinks and tie-downs, at a mechanic's scale.
  const wall=offset+sg*.807
  for(let i=0;i<6;i++){
   slab(wall,-.67+.204*i,z-.22,.136,.123,.373,black,.035,-sg*.09,.125)
   slab(wall+sg*.052,-.68+.204*i,z-.203,.112,.054,.295,alloy,.026,-sg*.09,.125)
  }
  for(let s of [-1,1]){
    const X=offset+sg*.756
    for(let j=0;j<2;j++)rod([X,s*.725,z-.324+j*.183],[X+sg*.121,s*.725,z-.324+j*.183],.038,alloy,1,.038,6)
    const plateX=offset+sg*.264
    for(let j=0;j<3;j++)stripe(plateX-sg*.09*j,s*1.09,z-.112,.045,.04,.057,trim)
  }
  const x=offset+sg*.54
  for(let q of [-.58,.43])rail([x,q,z+.46],[x,q,z+.85])
  rail([x,-.58,z+.85],[x,.43,z+.85])
  for(let j=0;j<2;j++)rod([sg*.49,.2+.32*j,-.5],[sg*.4,.47+.32*j,-1.47],.071,alloy,1)
 }else if(name==='core'){
   // Protect the sensor assembly. The two outriggers leave its forward view open.
   slab(0,2.56,1.04,1.17,1.19,.84,paint,.19,0,-.24,.82)
   slab(0,3.11,1.05,1.03,.26,.58,aux,.09,0,-.06,.9)
   slab(0,3.248,1.057,.84,.085,.33,black,.04)
   slab(0,3.301,1.07,.54,.047,.068,lamp,.018,0,0,1,3)
   slab(0,3.171,.764,.674,.248,.243,black,.063)
   for(let i=0;i<6;i++)stripe((i-2.5)*.091,3.296,.77,.028,.06,.171,alloy)
   for(let j=0;j<3;j++)stripe(-.207+j*.073,3.327,1.058,.02,.035,.096,matt)
   for(let d of [-1,1]){
    rail([d*.423,3.128,.864],[d*.572,2.31,.526],.029,black)
    rail([d*.572,2.31,.526],[d*.88,1.235,.482],.038,black)
    for(let i=0;i<3;i++)stripe(d*(.148+.09*i),3.427,1.304,.045,.052,.056,aux)
   }
   slab(0,2.96,1.314,1.07,.97,.117,trim,.046)
   for(let d of [-1,1]){
    slab(d*.888,.93,1.07,.76,1.04,1.47,paint,.137,-d*.16,-.37,.92)
    slab(d*.592,1.85,.915,.372,1.54,.535,aux,.067,-d*.068,-.15,.75)
    slab(d*.952,.96,1.63,.75,1.07,.31,trim,.094,-d*.09,-.16,.87)
    set=1
    vent(d*.872,1.519,1.02,.458,.78,1,6)
    rail([d*.704,1.25,1.298],[d*.556,2.72,1.128],.043)
    for(let i=0;i<3;i++)fasten(d*(.647+i*.16),1.498,.48)
    rod([d*.34,3.24,1.105],[d*.34,3.352,1.105],.046,alloy,1)
    set=0
   }
 }else if(name==='booster'){
   for(let s of [-1,1]){
    const x=s*.799,z=.29
    slab(x,-.61,z,.582,1.34,1.848,aux,.13,-s*.105,.08,.84)
    slab(x,-.89,z+.524,.659,1.051,.724,paint,.105,-s*.086,.13,.88)
    slab(x,-1.087,z+.79,.408,.94,.19,trim,.046)
    rod([x,-.88,z+.719],[x*1.144,-1.52,z+2.371-(s>0?.435:0)],.042,black,2,.017)
    set=1
    vent(x,-1.47,z+.38,.456,.565,-1,4)
    slab(x,-1.38,z-.125,.361,.106,.065,lamp,.015,0,0,1,3)
    for(let i=0;i<2;i++)rail([x+s*(.19+i*.114),-.61,-.63],[x+s*(.28+i*.114),-1.26,.49],.051,alloy)
    set=0
   }
    for(const s of [-1,1]){
     for(let j=0;j<3;j++){
      const px=s*(.679+j*.092)
      rail([px,-1.105,-.28],[px,-1.445,-.746],.038,black)
      rail([px,-1.445,-.746],[px,-1.28,-.986],.038,black)
     }
    }
    slab(0,-1.23,.73,1.42,.77,.558,trim,.12,0,.07,.912)
    set=1;serial(0,-1.646,.728,.86,.422,-1)
 }else if(name==='root'){
   for(let i of [-1,1]){
    slab(i*.977,.28,.031,.822,1.212,.913,aux,.128,-i*.167,-.13,.764)
    set=1;vent(i*1.015,.918,.01,.415,.359,1,3);set=0
   }
   slab(0,.611,.012,.891,.657,.736,paint,.096,0,.05,1.33)
   stripe(0,.965,.121,.64,.047,.117,trim)
 }else if(/^thigh|^shin/.test(name)){
   const thigh=name.startsWith('thigh')
   const to=V(...(thigh?rig.leg.knee:rig.leg.ankle)).sub(V(...(thigh?rig.leg.hip:rig.leg.knee)))
   const x=sg*.385,y=to.y,z=to.z
   const y0=thigh?.20:.15,y1=thigh?.86:.83
   const zz=(y0+y1)*.5,w=thigh?.62:.48
   slab(x*.94,zz*y,zz*z,w,1.015,abs(z)*(y1-y0),paint,.119,sg*.12,y*(y0-y1),1.22)
   slab(x*.94,.31*y,.31*z,w+.051,1.015+.037,abs(z)*.072,trim,.035,sg*.011,-y*.072)
   const r=.406
   rod([sg*.14,0,0],[sg*.62,0,0],r,matt,2)
   rod([sg*.6,0,0],[sg*.704,0,0],r*.768,paint,0)
   set=1
   rod([sg*.705,0,0],[sg*.717,0,0],r*.5,alloy,1)
   rod([sg*.714,0,0],[sg*.76,0,0],r*.32,matt,2,r*.31,6)
   for(let i=0;i<7;i++){
    const e=tau*i/7,yy=sin(e)*r*.648,zz=cos(e)*r*.648
    rod([sg*.704,yy,zz],[sg*.739,yy,zz],.032,alloy,1,.032,6)
   }
   for(let sign of [-1,1]){
    const p=t=>[x+sg*(w*.52-.1*t),y*t+sign*.266,z*t]
    rod(p(.138),p(.569),.087,black)
    rod(p(.503),p(.577),.098,trim,0)
    rod(p(.577),p(.878),.046,alloy,1)
   }
   if(!thigh){
    for(let j=0;j<4;j++)stripe(x,.61*y+.35,.61*z+j*.105,.33,.327,.042,black)
   }
 }else if(name.startsWith('foot')){
   const h0=-rig.leg.ankle[2]
   // The skid and cleats terminate on the original bearing plane.
   slab(0,.271,h0+.216,1.382,2.244,.417,aux,.147,0,-.21,.82)
   slab(0,.19,h0+.119,1.45,2.32,.216,matt,.086)
   slab(0,.42,h0+.474,1.017,1.52,.47,paint,.151,0,-.636,.842)
   for(let d of [-1,1]){
    slab(d*.43,1.177,h0+.213,.46,1.22,.426,paint,.105,0,-.218,.89)
    stripe(d*.43,1.723,h0+.325,.31,.091,.077,trim)
    set=1
    for(let i=0;i<9;i++)slab(d*.653,-.795+i*.267,h0+.099,.239,.172,.198,0x4a4140,.036)
    for(let i=0;i<3;i++)rail([d*.515,-.471+i*.292,h0+.414],[d*.327,-.413+i*.26,h0+.754],.053)
    set=0
   }
 }else if(name.startsWith('armLow')){
   slab(sg*.156,.939,-.14,.732,1.733,.897,paint,.114,sg*.163,.335,.91)
   slab(sg*.225,1.425,-.13,.746,.268,.924,trim,.043,sg*.122,.335)
   set=1
   for(let i=0;i<4;i++)stripe(sg*.248,.38+.182*i,.317,.437,.094,.066,matt)
   for(let i of [-1,1])rail([sg*.458,.006,-.174+i*.197],[sg*.54,1.37,-.215+i*.197],.052)
   const mount=rig.mounts['arm'+name.slice(-1)]
   if(mount){
    const [x,y,z]=V(...mount.at).sub(V(...bone.head)).toArray()
    const r=id===0&&sg===-1?.322:.198
    const pipe=(f,b,rad,paint,metal=2)=>rod([x,y+f,z],[x,y+b,z],rad,paint,metal,rad,14)
    pipe(-.544,-.104,r*1.16,aux,2);pipe(-.088,.052,r*1.08,alloy,1)
    pipe(.052,.066,r*.859,black);pipe(.066,.073,r*.45,0x050507)
    pipe(.073,.079,r*.232,sg>0?lamp:0xb86227,3)
    for(let j=0;j<8;j++){
     const a=tau*j/8,dx=x+r*1.137*cos(a),dz=z+r*1.137*sin(a)
     rod([dx,y-.56,dz],[dx,y-.196,dz],.032,matt)
     rod([x+r*.951*cos(a),y+.045,z+r*.951*sin(a)],[x+r*.951*cos(a),y+.067,z+r*.951*sin(a)],.018,matt)
    }
    for(let i=0;i<3;i++)pipe(-.661-i*.185,-.611-i*.185,r*1.089,paint,0)
    slab(x,y-.89,z+r*1.02,r*1.28,1.105,.188,aux,.048)
    stripe(x,y-.523,z+r*1.118,r*1.09,.284,.038,trim)
   }
 }else if(name.startsWith('back')){
   set=1
   for(let i of [-1,1])rail([i*.308,-.233,.741],[i*.308,.788,1.127],.045)
 }
 const [a,b]=bulk, g=obj.geometry, count=g.attributes.position.count
 if(!a.length&&!b.length)return
 const total=count+(a.length+b.length)/13
 for(const [key,start,size] of [['position',0,3],['normal',3,3],['tint',6,3],['mat',9,1],['stamp',10,3]]){
   const out=new Float32Array(total*size);out.set(g.attributes[key].array)
   let at=count*size
   for(const v of bulk)for(let i=start;i<v.length;i+=13)for(let j=0;j<size;j++)out[at++]=v[i+j]
   g.setAttribute(key,new T.BufferAttribute(out,size))
 }
 return {g,low:count+a.length/13,full:total}
}

// A coarse, rest-space occupancy field shades sheltered fasteners and recesses.
// It stays on the part as it moves. Moving shadows are a separate light pass.
function shadeRecesses(rig){
 const parts=[...Object.values(rig.by),...rig.fittings]
 const N=96,grid=new Uint8Array(N*N*N),stride=N*N
 const index=(x,y,z)=>floor(48+x*7)+N*floor(34+y*7)+stride*floor(8+z*7)
 const a=V(),b=V(),c=V()
 for(const {e,rest} of parts){
  const p=e.geometry.attributes.position
  for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i).add(rest)
   b.fromBufferAttribute(p,i+1).add(rest).sub(a)
   c.fromBufferAttribute(p,i+2).add(rest).sub(a)
   const n=max(1,Math.ceil(max(b.length(),c.length())*8))
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++)
    grid[index(a.x+(u*b.x+v*c.x)/n,a.y+(u*b.y+v*c.y)/n,a.z+(u*b.z+v*c.z)/n)]=1
  }
 }
 const dirs=[]
 for(let i=0;i<22;i++){
  const z=(i+.5)/11-1,r=sqrt(1-z*z)
  dirs.push(V(cos(2.4*i)*r,sin(2.4*i)*r,z))
 }
 for(const {e,rest} of parts){
  const {position:p,normal:n}=e.geometry.attributes,res=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
   a.fromBufferAttribute(p,i).add(rest);b.fromBufferAttribute(n,i)
   res[2*i]=a.z; a.addScaledVector(b,.107)
   let w=0
   for(const dir of dirs){
    const l=b.dot(dir);if(l<=0)continue
    for(let j=.127;j<1.1;j=j*1.82+.059){
     if(grid[index(a.x+dir.x*j,a.y+dir.y*j,a.z+dir.z*j)]){w+=l/(1+.89*j);break}
    }
   }
   res[2*i+1]=clamp(1.025-w*.164,.38,1)
  }
  e.geometry.setAttribute('shelter',new T.BufferAttribute(res,2))
 }
}
