// Resident-only reconstruction. The input slots and their exact physical
// shadow proxies remain the authority for movement and interaction.
const {PI,cos,sin}=Math
const tint=(hex,k)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('')
const dark='#322539',brass='#eda34e',ink='#22243a',cedar='#97332a'
// Evidence is presentation data. All passes read the previous layer only.
export function inferEnvironment(slots,env){
  const nodes=slots.map(({pose:[[x,y,z],turn],shape:[w,l,h],material:[tone,paint],movable},i)=>{
    const a=turn*PI/180,colour=paint?.toLowerCase()
    const [r,g,b]=[1,3,5].map(j=>parseInt(colour?.slice(j,j+2),16))
    const role=env.surfaces[colour]
    return {i,x,y,z,w,l,h,top:z+h,c:cos(a),s:sin(a),tone,r,g,b,role,
      fixed:!!role||movable,why:role?'paint override':'',sources:[]}
  })
  const inside=(a,x,y,pad=0)=>Math.abs((x-a.x)*a.c+(y-a.y)*a.s)<=a.w/2+pad&&
    Math.abs((y-a.y)*a.c-(x-a.x)*a.s)<=a.l/2+pad
  const assign=(a,role,why,...sources)=>Object.assign(a,{role,why,sources:sources.map(n=>n.i+1)})
  for(const a of nodes){
    if(a.fixed)continue
    const {x,y,w,l,h,r,g,b,top,tone}=a
    if(b>r+20&&g>r+15&&Math.min(w,l)>=3&&h<Math.min(w,l)*.2){
      const shore=nodes.find(n=>n.tone==='floor'&&n.top>top&&n.top-top<2&&inside(a,n.x,n.y))
      if(shore)assign(a,'water','cool sheet below deck',shore)
    }
  }
  const water=nodes.filter(n=>n.role==='water')
  for(const a of nodes){
    const {x,y,z,w,l,h,r,g,b,top,tone}=a
    const wet=water.find(n=>n!==a&&inside(n,x,y,.4)&&top>n.top&&z<n.top+.6)
    if(wet&&a.role!=='plain')a.waterline=wet.top
    if(a.fixed||a.role)continue
    if(wet&&g>r+10&&g>b+12&&Math.min(w,l)>1&&top-wet.top<1.5){
      assign(a,'bank','low green ground by water',wet)
    }else if(wet&&Math.min(w,l)>1&&h>.45*Math.min(w,l)&&Math.max(r,g,b)-Math.min(r,g,b)<30&&tone!=='floor'){
      assign(a,'rock','neutral mass at shoreline',wet)
    }else if(tone==='edge'&&h<.25*Math.min(w,l)&&Math.min(w,l)>1){
      const wall=nodes.find(n=>n.tone==='wall'&&Math.abs(n.top-z)<.12&&inside(n,x,y)&&n.w<w&&n.l<l)
      if(wall)assign(a,'roof','overhang on wall',wall)
    }
    if(!a.role&&tone==='prop'&&r>210&&g>135&&b<g*.74&&h>.2&&(h<=1.2||Math.min(w,l)<.2)){
      const support=nodes.find(n=>n!==a&&inside(n,x,y,.12)&&
        (Math.abs(z-n.top)<.09||(n.tone==='wall'&&z>=n.z&&top<=n.top)))
      if(support)assign(a,'lamp','warm raised fixture',support)
    }
  }
  const banks=nodes.filter(n=>n.role==='bank')
  for(const a of nodes){
    if(a.fixed||a.role)continue
    const {x,y,z,w,l,h,r,g,b,tone}=a
    if(tone==='wall'&&h>3*Math.max(w,l)&&w>.24&&l>.24&&r>g&&g>b){
      const ground=banks.find(n=>inside(n,x,y)&&Math.abs(z-n.top)<.16)
      if(ground)assign(a,'tree','upright rooted in bank',ground)
    }
    if(!a.role&&r>g*1.24&&g>b&&b<100&&(tone==='floor'||tone==='wall'||Math.min(w,l)<.3))
      assign(a,'wood','warm structural material')
    if(!a.role&&tone==='floor'&&Math.abs(r-b)<50)assign(a,'stone','neutral paving')
  }
  // Four raised neighbours can catch rain on a level, uncovered floor.
  for(const a of nodes){
    if(a.fixed||a.tone!=='floor'||a.role!=='stone'||Math.min(a.w,a.l)<1)continue
    const rim=[[1,0],[-1,0],[0,1],[0,-1]].map(([u,v])=>nodes.find(n=>
      n.z<=a.top+.04&&n.top>a.top+.08&&inside(n,a.x+(u*a.w*a.c-v*a.l*a.s)/2,
        a.y+(u*a.w*a.s+v*a.l*a.c)/2,.06)))
    if(rim.every(Boolean)&&new Set(rim).size===4){
      a.basin=true
      if(nodes.some(n=>n.top>a.top&&inside(n,a.x,a.y)))continue
      a.pool=true
      assign(a,'stone','rain catchment',...rim)
    }
  }
  return nodes
}
export function reconstructPass(packet,cache={}){
  const {slots,faces}=packet
  const pass=slots?.[0]?.key==='pass-v1/court',env=packet.environment
  if(!slots?.length||(!pass&&!env))return
  const season=env?.season??(packet.bg==='#eb957f'?'snow':'autumn')
  const snow=season==='snow',frost=snow?'#cbd6eb':'#d85e28'
  const lush=env?.density!=='light'
  const foliage={spring:'#ffa0ad',summer:'#74943c',autumn:'#df6426',snow:'#c9d9f3'}[season]
  // One entry per projection. Lens, season and scatter changes leave spatial evidence intact.
  const key=env?.infer?JSON.stringify([slots,env.surfaces]):null
  if(key!==cache.key){
    cache.nodes=key?inferEnvironment(slots,env):[]
    cache.key=key
  }
  const evidence=cache.nodes
  const roles=new Map(slots.map((s,i)=>[s,evidence[i]?.role??env?.surfaces[s.material[1]?.toLowerCase()]]))
  const role=s=>roles.get(s)
  if(env?.infer)packet.environmentEvidence=evidence.filter(n=>n.role).map(({i,role,why,sources})=>
    ({block:i+1,role,why,sources:[...sources],history:env.history?.[i]}))
  const lamps=slots.filter(s=>role(s)==='lamp'||s.key.endsWith('/paper')).slice(0,32)
  let seed
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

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
  // World-space clusters and scatter share a deterministic stream per
  // owner. Never consume a global random number or use the current lens.
  function crown(x,y,z,r,col){
    const n=7
    const rim=Array.from({length:n},(_,j)=>{
      const a=2*PI*j/n,t=r*(.74+random()*.42)
      return [x+t*cos(a),y+t*sin(a),z+r*(random()-.5)*.36]
    })
    for(let j=0;j<n;j++){
      const a=rim[j],b=rim[(j+1)%n]
      const top=[x,y,z+r*.67],bottom=[x,y,z-r*.48]
      quad(tint(col,.84+random()*.38),a,b,top,top,5)
      quad(tint(col,.46+random()*.26),a,b,bottom,bottom,5)
    }
  }
  function tree(x,y,z,h){
    taper(x,y,z,.24,.08,h,8,'#513436',2,.015)
    for(let i=0;i<(lush?10:5);i++){
      const angle=i*2.4+random()*.6,r=h*(.13+.37*random())
      const a=x+r*cos(angle),b=y+r*sin(angle),c=z+h*(.77+.43*random())
      const start=z+h*.49
      for(let j=0;j<4;j++){
        const p=(k,t)=>[x+(a-x)*t+cos(k*PI/2)*(.12-.08*t),y+(b-y)*t+sin(k*PI/2)*(.12-.08*t),start+(c-start)*t]
        quad('#492930',p(j,0),p(j+1,0),p(j+1,1),p(j,1),2)
      }
      crown(a,b,c,h*(.22+random()*.2),foliage)
      for(let j=0;j<6;j++){
        const X=a+(random()-.5)*h*.67,Y=b+(random()-.5)*h*.67,Z=c-random()*.88
        const size=.05+random()*.17
        quad(tint(foliage,.74+random()*.6),[X,Y,Z],[X+size,Y,Z+.08],[X+.05,Y+.08,Z+.2],[X-.09,Y,Z+.13],5)
      }
    }
  }
  function scatter(x,y,z,w,l,n){
    for(let i=0;i<n;i++){
      const a=x+(random()-.5)*w,b=y+(random()-.5)*l,t=.12+.43*random()
      for(let j=-1;j<=1;j++){
        const tip=[a+j*t*.42,b+random()*.16,z+t*(.64+random()*.55)]
        quad(tint(snow?'#99a6be':'#809039',.52+random()*.74),[a-.046,b,z],[a+.046,b,z],tip,tip,5)
        if(j===0&&i%2===0)crownBud(tip,i%4?'#ffcb4f':foliage)
      }
    }
  }
  function crownBud([x,y,z],colour){
    quad(colour,[x-.08,y,z],[x,y-.07,z-.05],[x+.08,y,z],[x,y,z+.09],5)
  }
  const originals=new Map()
  for(const face of faces){
    if(!originals.has(face.part))originals.set(face.part,[])
    originals.get(face.part).push(face)
  }
  let remaining=faces.length
  for(const [index,slot] of slots.entries()){
    seed=((env?.seed??917)+Math.imul(index+1,2654435761))>>>0
    part=slot.key;id=0
    const k=part.slice(8),[x,y,z]=slot.pose[0],[w,l,h]=slot.shape,paint=slot.material[1]
    const all=originals.get(part)??[]
    const retain=(m=1)=>{for(const f of all){f.ember=m;keep.push(f)}}
    remaining-=all.length
    const use=role(slot)
    const [water,age,growth,wear]=env?.history?.[index]??[0,0,0,0]
    if(use||!pass){
      const start=extra.length,kept=keep.length
      switch(use){
        case 'tree':tree(x,y,z,h);break
        case 'rock':{
          const n=w>6?12:7
          taper(x,y,z,w*.57,w*.125,h,n,paint,4,.17)
          taper(x,y,z+h*.76,w*.26,w*.045,h*.26,n,snow?frost:tint(paint,1.18),5,.13)
          break
        }
        case 'bank':
          retain(5)
          scatter(x,y,z+h,w,l,(lush?52:16)+growth*(lush?6:2))
          break
        case 'lamp':
          if(w>l*2)retain(3)
          else{
            taper(x,y,z,w*.33,w*.71,h*.5,9,paint,3)
            taper(x,y,z+h*.5,w*.71,w*.33,h*.5,9,paint,3)
            taper(x,y,z+h,w,w*.2,h*.28,8,ink)
          }
          break
        case 'roof':roof(x,y,z,w,l,Math.min(w,l)*.33);break
        case 'water':retain(10);break
        case 'wood':retain(2);break
        case 'stone':retain(8);break
        default:keep.push(...all)
      }
      const site=evidence[index]
      if(env?.patches?.includes(index+1)){
        const X=Math.min(.78,w*.36),Y=y-l/2+Math.min(.25,l*.45)
        for(const side of [-1,1]){
          box(x,Y+side*.085,z+h+.006,X*2,.16,.019,age>3?'#8c5136':'#cf884f',2)
          for(const end of [-1,1])taper(x+end*X*.88,Y+side*.085,z+h+.025,.022,0,.009,6,'#3b2932')
        }
      }
      if(env?.keeper&&use==='bank'&&growth>=5){
        // Brambles extend from the same bank footprint as the collision check.
        const spread=growth*.49
        for(const side of [-1,1])for(let j=0;j<8;j++){
          const Y=y+l*((j+.7*random())/8-.5),X=x+side*w/2
          const length=spread*(.82+.18*random()),bend=random()-.5
          const stem=t=>[X+side*length*t,Y+bend*sin(5*t),z+h+.14*t+.38*sin(2.5*t)]
          for(let k=0;k<4;k++){
            const [u,v,a]=stem(k/4),[U,V,A]=stem((k+1)/4)
            quad('#4b5325',[u,v-.03,a],[u,v+.03,a+.04],[U,V+.03,A+.04],[U,V-.03,A],5)
          }
          for(let k=0;k<11;k++){
            const [u,v,a]=stem(.18+.082*k),s=k%2?1:-1,r=.19+.31*random()
            quad(tint('#759042',.6+.7*random()),[u,v,a],[u-.09,v+s*r*.5,a+.12],
              [u+side*.17,v+s*r,a+.22*random()],[u+.14,v+s*r*.5,a+.07],5)
            if(k%4===2)crownBud([u,v,a+.1],k===6?'#ffcb4f':foliage)
          }
        }
      }
      if(use==='wood'&&age){
        for(const f of all)f.fill=tint(f.fill,1-.032*age)
        if(env?.keeper&&slot.material[0]==='floor'&&150-8*age-3*wear<120){
          for(let j=0;j<6;j++){
            const Y=y+l*(random()-.5)*.83,X=x+w*(random()-.5)*.55,Z=z+h+.004
            quad('#341f23',[X-w*.18,Y,Z],[X,Y-.026,Z],[X+w*.18,Y+.08,Z],[X,Y+.034,Z],2)
          }
        }
      }
      if(wear&&slot.material[0]==='floor'&&['wood','stone'].includes(use)){
        // Abrasion affects the deck's top coat, never its collision proxy.
        for(const f of all)if(f.corners.every(p=>Math.abs(p[2]-z-h)<.0001))
          f.fill=tint(f.fill,1+Math.min(.46,wear*.085))
      }
      if(env?.weather?water>0&&site?.basin:site?.pool){
        // A shallow irregular patch, entirely inside the paving.
        const ring=Array.from({length:12},(_,j)=>{
          const a=j*PI/6,r=(.2+random()*.13)*(env?.history?Math.sqrt(water/3):1)
          return [x+cos(a)*w*r,y+sin(a)*l*r,z+h+.006]
        })
        const mid=[x,y,z+h+.006]
        for(let j=0;j<12;j++)quad('#437e90',mid,ring[j],ring[(j+1)%12],mid,10)
      }
      if(site?.waterline!==undefined&&['wood','stone','bank'].includes(use)&&
          site.waterline>=z&&site.waterline<z+h-.025){
        const base=site.waterline
        // Damp tide mark on vertical faces, aligned to the block's yaw.
        const rim=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
          [x+u*(w/2+.004),y+v*(l/2+.004)])
        const line=rim.map(p=>[...p,Math.min(z+h,base+.065+random()*.14)])
        for(let j=0;j<4;j++){
          const k=(j+1)%4
          quad('#414536',[...rim[j],base],[...rim[k],base],line[k],line[j],5)
        }
      }
      // Reserve every remaining physical face and five sky panels first.
      if(keep.length+extra.length+remaining+5>4096){
        keep.length=kept;extra.length=start;keep.push(...all)
        const record=packet.environmentEvidence?.find(e=>e.block===index+1)
        if(record)record.deferred=true
      }else if(slot.pose[1]){
        const a=slot.pose[1]*PI/180
        for(const p of new Set(extra.slice(start).flatMap(f=>f.corners))){
          const dx=p[0]-x,dy=p[1]-y
          p[0]=x+cos(a)*dx-sin(a)*dy;p[1]=y+sin(a)*dx+cos(a)*dy
        }
      }
      continue
    }
    if(k.endsWith('/ledge')){
      retain(5)
      scatter(x,y,z+h,w,l,18)
      continue
    }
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
      for(let i=0;i<(lush?13:7);i++){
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
  for(const f of faces)if(f.part.startsWith('helper/'))keep.push(f)
  // A lot keeps its own visual address as custody changes.
  for(const a of env?.supplies??[]){
    if(!a.point||keep.length+extra.length+45>4096)continue
    const peg=a.name===env.joinery.fastener
    const [x,y,z]=a.point,raised=a.carrier?(a.carrier===env.keeper ? .36 : .65):.018
    const X=x+(a.carrier?(peg ? .24:-.24):0),Y=y+(a.carrier ? .32:0),Z=z+raised
    part='supply/'+a.id;id=0
    if(peg){
      box(X,Y,Z,.16,.24,.08,'#673320',2)
      for(const s of [-1,1])taper(X+s*.037,Y,Z+.08,.028,.018,.095,7,'#efb75c')
    }else{
      box(X,Y,Z,.28,.72,.105,'#b25e34',2)
      box(X,Y,Z+.108,.28,.72,.08,'#dc914e',2)
      for(const s of [-1,1])box(X,Y+s*.21,Z,.291,.039,.197,ink)
    }
  }
  if(env?.worker&&keep.length+extra.length<3900){
    const {feet:[x,y,z],scale:k,block}=env.worker
    const site=slots[block-1]
    if(site){
      part=site.key;id=800
      const first=extra.length
      for(const s of [-1,1]){
        box(s*.13,-.08,0,.16,.34,.15,ink)
        box(s*.13,.1,.07,.17,.29,.21,'#293754')
        box(s*.225,.15,.36,.125,.32,.17,'#37637a')
        box(s*.225,.31,.21,.112,.14,.19,'#34516b')
        box(s*.225,.36,.15,.084,.15,.083,'#d09660')
      }
      taper(0,0,.17,.225,.245,.33,12,'#274865')
      taper(0,0,.25,.239,.239,.064,12,'#a0442c')
      taper(0,.045,.5,.25,.13,.12,12,'#386988')
      taper(0,.12,.55,.105,.13,.19,10,'#8c563c')
      taper(0,.12,.65,.135,.118,.13,12,ink)
      taper(0,.12,.698,.32,.32,.022,16,'#743f28')
      taper(0,.12,.72,.32,.016,.15,16,'#d69540')
      const [X,Y]=site.pose[0],a=Math.atan2(X-x,Y-y)
      for(const q of new Set(extra.slice(first).flatMap(f=>f.corners))){
        const [u,v,h]=q
        q[0]=x+k*(u*cos(a)+v*sin(a));q[1]=y+k*(v*cos(a)-u*sin(a));q[2]=z+k*h
      }
    }
  }
  // A limited warm spill from local emission proxies. Use face centres
  // for distance attenuation. This is an approximation, without ray tests.
  for(const face of [...keep,...extra]){
    if(!face.ember||face.ember===3)continue
    const centre=[0,1,2].map(i=>face.corners.reduce((sum,p)=>sum+p[i],0)/4)
    let energy=0
    for(const lamp of lamps){
      const [x,y,z]=lamp.pose[0]
      const r2=(x-centre[0])**2+(y-centre[1])**2+(z+lamp.shape[2]/2-centre[2])**2
      if(r2<9)energy+=(1-r2/9)**2/(1+3*r2)
    }
    if(energy>0)face.unlitFill=face.fill
    if(energy>0)face.fill='#'+[1,3,5].map((j,i)=>Math.min(255,
      parseInt(face.fill.slice(j,j+2),16)+Math.round([78,41,8][i]*Math.min(1,energy))).toString(16).padStart(2,'0')).join('')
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
