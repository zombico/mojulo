// All coordinates below are millimetres. The viewer maps B2 (X,Y,Z) into
// (X,Z,-Y). Only a rigid offset separates groups for exploded inspection.
const color={light:[230,234,231],alloy:[166,184,187],dark:[50,66,79],black:[26,35,47],tyre:[35,42,49],glass:[43,123,171],metal:[123,145,151],gold:[210,153,72],ocean:[18,144,164],amber:[255,126,36],saffron:[236,151,42],moss:[89,158,94],green:[31,106,89],sky:[128,210,236],cloth:[136,174,201]}
function assembly(id,p,mode,e,highlight){
  const items=[],scale=id==='d4'?50:135
  const paint=(c,active)=>highlight?(active?color.amber:[175,187,190]):color[c]
  let active=false
  function add(kind,x,y,z,w,h,d,c,...rot){
    items.push([kind,...[x,y,z,w,h,d].map(n=>n/scale),paint(c,active),...rot])
  }
  const B=(...a)=>add('box',...a),C=(...a)=>add('cyl',...a),S=(...a)=>add('ball',...a)
  const beam=(x1,z1,x2,z2,y,w,h,c)=>B((x1+x2)/2,y,(z1+z2)/2,Math.hypot(x2-x1,z2-z1),h,w,c,0,-Math.atan2(z2-z1,x2-x1)/rad)
  function mesh(v,t,c){
    const part=['mesh',0,0,0,0,0,0,paint(c,active)]
    const tri=[]
    for(let i=0;i<t.length;i+=3){
      const a=v[t[i]],b=v[t[i+1]],d=v[t[i+2]]
      const [u,f,g]=b.map((n,j)=>n-a[j]),[l,m,n]=d.map((n,j)=>n-a[j])
      const N=norm([f*n-g*m,g*l-u*n,u*m-f*l])
      tri.push([a,b,d].map(point=>[point,N]))
    }
    part.triangles=tri;items.push(part)
  }
  if(id==='d4'){
    const cam=p.camera
    const full=mode==='assembly',nose=mode==='module'
    if(full){
      for(const side of [-1,1])for(const fore of [-1,1]){
        const x=side*(p.arm.x+25*e),z=fore*(p.arm.z+12*e)
        beam(side*34,fore*58,x,z,4,20,16,'dark')
        beam(side*40,fore*60,x*.91,z*.91,13,15,3,'alloy')
        beam(x*.69,z*.72,x*.87,z*.88,15,16,2,fore===1?'ocean':'amber')
        C(side*42,8,fore*61,23,23,23,'metal')
        C(side*42,20,fore*61,17,2,17,'dark')
        C(x,6,z,29,17,29,'dark')
        C(x,17,z,24,6,24,'alloy')
        C(x,26,z,24,14,24,'black')
        C(x,33,z,23,2,23,'ocean')
        C(x,-15,z,13,27,13,'dark')
        S(x,-31,z,15,10,15,'tyre')
        const y=39+e*40
        C(x,y,z,14,14,14,'metal');C(x,y+8,z,9,4,9,'black')
        const hand=side*fore
        for(const dir of [-1,1]){
          const angle=dir===1?hand*.42:PI+hand*.42
          const v=[],t=[]
          for(const [i,[r,w,sweep]] of [[5,3,0],[22,8,0],[67,10,4],[108,7,13],[119,4,16],[120,.1,19]].entries()){
            for(const sign of [-1,1]){
              const f=r*p.arm.rotorDiameter/240,offset=hand*(sweep+sign*w)
              v.push([(x+Math.cos(angle)*f-Math.sin(angle)*offset)/scale,(y+sign*w*.22)/scale,(z+Math.sin(angle)*f+Math.cos(angle)*offset)/scale])
            }
            if(i)t.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1)
          }
          mesh(v,t,'dark')
          const r=109,off=hand*13
          B(x+Math.cos(angle)*r-Math.sin(angle)*off,y+1,z+Math.sin(angle)*r+Math.cos(angle)*off,4,2.4,12,fore===1?'ocean':'alloy',0,-angle/rad)
        }
      }
    }
    if(!nose){
      for(const [key,obj] of Object.entries(partsB2)){
        const offsets={fixed:0,sled:-67,upper:101,bridge:35}
        const v=[]
        for(let i=0;i<obj.v.length;i+=3)v.push([obj.v[i]/scale,(obj.v[i+2]+e*offsets[key])/scale,-obj.v[i+1]/scale])
        mesh(v,obj.t,{fixed:'dark',upper:'light',bridge:'metal',sled:'black'}[key])
      }
      for(const [key,{center:[x,y,z],size:[w,d,h]}] of Object.entries(b2.packages)){
        if(key==='board'||key==='header')continue
        const lift=key==='pack'?-67:key==='fc'?67:55
        B(x,z+lift*e,-y,w,h,d,key==='pack'?'dark':key==='fc'?'black':'green')
        if(key==='fc')for(let i=0;i<4;i++)B(x-9+6*i,z+lift*e+h/2+.5,-y,3,1,16,'metal')
      }
      const boardY=20.3+56*e
      B(0,boardY,35,p.board.width,1.6,p.board.length,'green')
      for(const pad of b2.pads){
        C(pad.x,boardY+1,35-pad.y,pad.d,.45,pad.d,'gold')
        C(pad.x,boardY+1.3,35-pad.y,pad.drill,.3,pad.drill,'black')
      }
      for(const t of b2.tracks.filter(t=>t.layer==='F'))for(let i=1;i<t.points.length;i++){
        const [x,z]=t.points[i-1],[x2,z2]=t.points[i]
        beam(x,35-z,x2,35-z2,boardY+.94,t.width,.18,'gold')
      }
      B(0,boardY+7,25.525,7.6,12,5.95,'light')
      for(let i=0;i<7;i++)B(0,40.1+101*e,-29+i*7,27,1,2,'dark')
      for(const x of [-1,1]){
        B(34*x,31+101*e,43,5,3,55,'ocean')
        B(34*x,29+101*e,76,6,3,6,'sky')
      }
    }
    if(mode!=='core'){
      const w=cam.width,g=cam.height,d=cam.length,z=111+e*49,y=-24-e*40
      B(0,-9,93,p.bay.inner+12,8,38,'metal')
      for(const sign of [-1,1]){
        B(sign*(p.bay.inner/2+2),-23,106,4,26,23,'dark')
        B(sign*(p.bay.mouth/2+3),-23,120,6,26,4,'ocean')
      }
      active=true
      B(0,y,z,w,g*.73,d*.77,'black')
      B(0,y+g*.37,z,w,4,d*.82,cam.accent)
      for(const s of [-1,1])C(s*(w/2-1),y,z,22,5,22,cam.accent,90)
      C(0,y,z+d*.40,30,12,30,cam.accent,0,0,90)
      C(0,y,z+d*.52,25,7,25,'black',0,0,90)
      C(0,y,z+d*.61,20,1,20,'glass',0,0,90)
      C(0,y,z+d*.63,13,1,13,'black',0,0,90)
      S(-3,y+3,z+d*.65,4,4,1,'sky')
    }
  }else if(id==='folder'){
    const a=p.collector,w=a.width,bed=p.bed.throat
    if(mode==='assembly'){
      B(0,324,0,860,72,720,'dark');B(0,365,0,850,12,710,'light')
      for(const x of [-390,390])for(const z of [-315,315]){
        B(x,160,z,44,305,46,'metal');C(x,10,z,61,20,61,'tyre')
      }
      for(const s of [-1,1]){
        B(s*282,375,60,179,13,430,'alloy')
        B(s*191,383,60,9,6,430,'saffron')
        C(s*365,433,-110,110,121,110,'dark')
        C(s*365,497,-110,94,9,94,'saffron')
        const x=s*365,z=-110,tx=s*323,tz=161
        beam(x,z,tx,tz,533,62,58,'light')
        C(tx,546,tz,79,112,79,'metal')
        C(tx,603,tz,68,7,68,'saffron')
        beam(tx,tz,s*154,64,575,48,46,'light')
        C(s*154,496,64,52,188,52,'dark')
        B(s*154,400,64,46,33,39,'saffron')
      }
      B(0,376,88,bed,9,414,'cloth')
      for(let i=0;i<5;i++)B(0,p.bed.rearSupport+(i+.5)*p.trials.settings[a.gap][0]/5,-250,238,p.trials.settings[a.gap][0]/5-4,164,'cloth')
      B(0,385,-250,315,48,201,'metal')
    }
    const y=mode==='assembly'?730:400
    for(const s of [-1,1]){
      B(s*(bed/2+10),y-160,-98,20,360,41,'metal')
      B(s*(p.hatch.width/2+8),y-107,-124,16,198,14,'saffron')
    }
    B(0,y+26,-98,bed+60,55,62,'dark')
    C(0,y+61,-98,87,35,87,'saffron')
    B(0,y-22,-98,72,55,53,'metal')
    const z=-48+e*154
    active=true
    B(0,y-56,z,w,35,56,'dark')
    for(const s of [-1,1]){
      B(s*(w/2-13),y-100,z,26,111,53,a.accent)
      B(0,y-121+s*(a.gap/2+6),z+55,w-45,12,132,'light')
      B(0,y-121+s*(a.gap/2+6),z+122,w-45,11,8,'dark')
      C(s*(w/2-13),y-97,z+29,18,7,18,'black',0,0,90)
    }
  }else{
    const a=p.head,w=a.width,h=p.carrier.height
    if(mode==='assembly'){
      B(0,208,-220,570,131,548,'dark');B(0,299,-253,565,87,443,'moss')
      B(0,425,-323,518,239,312,'light');B(0,552,-323,547,31,342,'dark')
      for(let j=0;j<6;j++)B(0,413+j*17,-158,313,7,6,'metal')
      for(const x of [-326,326]){
        B(x,133,-223,111,214,411,'black')
        for(const z of [-422,-24]){
          C(x,129,z,248,116,248,'tyre',90)
          C(x+Math.sign(x)*59,129,z,181,9,181,'metal',90)
          C(x+Math.sign(x)*66,129,z,121,12,121,'moss',90)
          for(let i=0;i<12;i++)B(x,129+124*Math.cos(i*PI/6),z+124*Math.sin(i*PI/6),115,8,19,'dark',0,0,i*30)
        }
        for(let j=0;j<=12;j++)B(x,248,-418+j*32,114,18,13,'dark')
        B(x*.72,161,78,35,60,248,'alloy',0,0,22)
      }
      C(0,356,-52,138,190,138,'metal',0,0,45)
      B(0,194,84,362,183,85,'dark')
    }
    for(const s of [-1,1]){
      B(s*(p.carrier.inner/2+8),h,190,16,95,117,'metal')
      B(s*(p.gate.width/2+5),h,251,10,95,8,'moss')
    }
    active=true
    const z=204+e*191
    C(0,h,z,74,w,74,'dark',90)
    B(0,h+a.face/2,z-14,w-11,a.face,a.thickness,a.accent)
    B(0,h+a.face,z-10,w-11,10,22,'metal')
    for(let i=0;i<26;i++){
      const x=(i/25-.5)*(w-20)
      B(x,h-a.reach/2,z,9,a.reach,13,'metal')
      B(x,h-a.reach+3,z+a.lip/2,10,6,a.lip+13,'dark')
      C(x,h,z+39,12,4,12,a.accent,0,0,90)
    }
    for(const x of [-w/2,w/2])C(x,h,z,89,12,89,'moss',90)
  }
  return items
}
