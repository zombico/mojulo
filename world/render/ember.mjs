// Resident-only reconstruction. The input slots and their exact physical
// shadow proxies remain the authority for movement and interaction.
const {PI,cos,sin}=Math
const tint=(hex,k)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('')
const dark='#322539',brass='#eda34e',ink='#22243a',cedar='#97332a'
export function reconstructPass(packet){
  const {slots,faces}=packet
  if(slots?.[0]?.key!=='pass-v1/court')return
  const snow=packet.bg==='#eb957f',frost=snow?'#cbd6eb':'#d85e28'
  const keep=[],extra=[]
  let part,id
  function quad(fill,a,b,c,d,ember=1){
    extra.push({part,address:part+'@'+id++,corners:[a,b,c,d],fill,ember})
  }
  function box(x,y,z,w,l,h,fill,m=1){
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+w*u/2,y+l*v/2,z])
    const top=pts.map(([x,y])=>[x,y,z+h])
    quad(tint(fill,1.22),...top,m)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      quad(tint(fill,[.88,1.13,.7,.61][i]),pts[i],pts[j],top[j],top[i],m)
    }
  }
  function taper(x,y,z,r,R,h,n,colour,m=1,rough=0){
    const points=Array.from({length:n},(_,i)=>{
      const a=2*PI*i/n+.13,k=1+rough*sin(i*37+z)
      return [[x+cos(a)*r*k,y+sin(a)*r*k,z+rough*h*cos(i*11)],
        [x+cos(a)*R,y+sin(a)*R,z+h]]
    })
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      quad(tint(colour,.84+.23*cos(2*PI*(i+.5)/n+.73)),points[i][0],points[j][0],points[j][1],points[i][1],m)
    }
  }
  // Swept roof tiles over a flared hipped roof. Each panel is a quad
  // between successive rings. Corners rise independently of ridge height.
  function roof(x,y,z,w,l,h){
    const ring=(scale,rise,curl)=>{
      const pts=[]
      for(let edge=0;edge<4;edge++)for(let i=0;i<8;i++){
        const t=i/4-1,[a,b]=[[t,-1],[1,t],[-t,1],[-1,-t]][edge]
        pts.push([x+a*w*.5*scale,y+b*l*.5*scale,z+rise+curl*t**4])
      }
      return pts
    }
    const rings=[ring(1,-.09,.32),ring(1,.03,.32),ring(.76,.15,.13),ring(.51,h,.018)]
    for(let j=0;j<3;j++)for(let i=0;i<32;i++){
      const a=rings[j],b=rings[j+1],k=(i+1)%32
      quad(tint(j===0?'#e8a754':j===1&&snow?'#b2c2d9':'#313655',
        (.74+.23*sin(i*.19))*(i%2?1:.88)),a[i],a[k],b[k],b[i],j===0?1:6)
    }
  }
  const originals=new Map()
  for(const face of faces){
    if(!originals.has(face.part))originals.set(face.part,[])
    originals.get(face.part).push(face)
  }
  for(const slot of slots){
    part=slot.key;id=0
    const k=part.slice(8),[x,y,z]=slot.pose[0],[w,l,h]=slot.shape,paint=slot.material[1]
    const all=originals.get(part)??[]
    const retain=(m=1)=>{for(const f of all){f.ember=m;keep.push(f)}}
    if(/^(sun|cloud)\//.test(k))continue
    if(k==='mist'){retain(4);continue}
    if(k==='watch/crag'){
      taper(x,y,z,5.7,2.9,h,11,'#544665',4,.07)
      taper(x,y,z+h-.37,3,2.9,.37,11,frost,5,.1)
      continue
    }
    if(k.startsWith('ridge/')){
      if(k.endsWith('/0')){
        const peak=h*3+1+4*sin(x+.5)**2
        taper(x,y,z,8,.1,peak,9,paint,4,.13)
        taper(x,y,z+peak*.71,2.61,.05,peak*.30,9,snow?'#dbcdda':'#bf7470',4,.18)
      }
      continue
    }
    if(k.includes('/fir/')){
      if(k.endsWith('/trunk')){retain();continue}
      if(k.includes('/tip/'))continue
      const tier=Number(k.at(-1)),radius=w*.68
      taper(x,y,z,radius,.03,h*1.81,12,paint,5,.15)
      taper(x,y,z+h*.29,radius*.91,.01,h*1.58,12,frost,5,.13)
      // Fans at different azimuths break the silhouette of each branch.
      for(let i=0;i<15;i++){
        const a=i*2.4+tier*.7,dx=cos(a),dy=sin(a),r=radius*(.78+.22*sin(i*33+y))
        const Z=z+h*(.12+.28*cos(a*4))
        const p=(u,v,H)=>[x+r*(dx*u-dy*v),y+r*(dy*u+dx*v),Z+h*H]
        quad(tint(paint,.72+.26*dx),p(1.3,0,-.1),p(.72,.4,.08),p(.28,0,.96),p(.72,-.4,.08),5)
        quad(tint(frost,.79+.2*dx),p(1.26,0,.03),p(.7,.31,.22),p(.28,0,1),p(.7,-.31,.22),5)
      }
      continue
    }
    if(/^hall\/\d+\/cap$|watch\/\d+\/snow|^gate\/|^cornice$|^crest$/.test(k))continue
    if(k==='canopy'||k.endsWith('/eave')||k.endsWith('/roof')){
      roof(x,y,z,w,l,k==='canopy'?.58:.49)
      for(let i=-3;i<=3;i++)box(x+i*w*.106,y-l*.38,z-.22,.1,l*.24,.15,cedar)
      continue
    }
    if(k.endsWith('/paper')||k.endsWith('/lit')){
      if(k.includes('/lamp/')){
        taper(x,y,z,.13,.205,h*.45,10,'#ffaf51',3)
        taper(x,y,z+h*.45,.205,.13,h*.55,10,'#ffd985',3)
        for(let i=0;i<4;i++){
          const a=i*PI/2+.7
          box(x+.209*cos(a),y+.209*sin(a),z,.034,.034,h,dark)
        }
        continue
      }
      retain(3)
      for(const t of [.17,.65,.8])box(x,y-l*.55,z+h*t,w,.055,.044,beamColour(t))
      continue
    }
    if(k.endsWith('/lid')||k.endsWith('/finial')){
      if(k.endsWith('/finial'))taper(x,y,z+h,.067,.003,.13,8,brass)
      taper(x,y,z,w*.94,w*.45,h,8,k.endsWith('/lid')?ink:frost)
      continue
    }
    if(k==='offering'){
      // All fittings are relative to the movable slot, including its yaw.
      const start=extra.length
      retain(2)
      for(const s of [-1,1]){
        box(x+s*.365,y,z-.004,.092,1.035,h+.022,dark)
        box(x+s*.365,y,z+.02,.035,1.04,h+.002,brass)
        for(const t of [.1,.54,.78])box(x+s*.365,y-.526,z+t,.06,.024,.041,brass)
      }
      for(const t of [.015,.58,.805])box(x,y,z+t,1.045,1.045,.05,dark)
      box(x,y-.53,z+.44,.23,.043,.27,brass)
      box(x,y-.562,z+.52,.1,.035,.12,dark)
      box(x,y-.584,z+.54,.04,.02,.074,brass)
      const a=slot.pose[1]*PI/180
      if(a)for(const p of new Set(extra.slice(start).flatMap(f=>f.corners))){
        const dx=p[0]-x,dy=p[1]-y
        p[0]=x+cos(a)*dx-sin(a)*dy;p[1]=y+sin(a)*dx+cos(a)*dy
      }
      continue
    }
    if(k==='lintel'){
      retain(2)
      // A braided cord below the lintel, with folded paper streamers.
      const rope=t=>[1.51*t,y-.29,z-.49+.41*t*t]
      for(let i=0;i<24;i++){
        const a=rope(i/12-1),b=rope((i+1)/12-1)
        quad(i%2?'#eeeeac':'#b87532',a,b,[b[0],b[1],b[2]-.068],[a[0],a[1],a[2]-.068])
        if(i%3===1){
          const [X,Y,Z]=a
          quad('#fff0b8',[X,Y,Z],[X+.124,Y,Z],[X+.05,Y-.05,Z-.2],[X-.09,Y-.05,Z-.2])
          quad('#eed7ba',[X+.05,Y-.05,Z-.18],[X+.15,Y-.05,Z-.18],[X+.08,Y,Z-.38],[X-.04,Y,Z-.38])
        }
      }
      continue
    }
    if(k==='walk'){
      retain(7)
      for(const s of [-1,1])for(const u of [.04,.32]){
        box(x+s*(w/2-u),y,z+h+.002,.078,l,.015,brass)
      }
      continue
    }
    if(k.endsWith('/column')){
      taper(x,y,z,w*.62,w*.54,h,12,cedar,2)
      continue
    }
    retain(k==='court'||k==='landing'||k.endsWith('/mountain')||k.endsWith('/plinth')?8:
      k.endsWith('/ledge')?5:k.includes('glyph')||k.endsWith('/seal')?3:2)
  }
  part=slots[0].key;id=500
  const p=[[-160,-160],[160,-160],[160,160],[-160,160]]
  for(let i=0;i<4;i++){
    const a=p[i],b=p[(i+1)%4]
    quad(packet.bg,[...a,-40],[...b,-40],[...b,160],[...a,160],9)
  }
  quad(packet.bg,...p.map(a=>[...a,160]),9)
  // Respect device limits even for future extensions of the grammar.
  if(keep.length+extra.length<=4096)packet.faces=[...keep,...extra]
}
function beamColour(t){return t>.7?'#874634':'#482238'}
