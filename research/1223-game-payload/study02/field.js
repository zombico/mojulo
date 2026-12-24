// Three Bells. Distances in metres, times in seconds.
function init(seed=1){
  const body=(x,y,angle)=>({x,y,angle,vx:0,vy:0})
  return {hero:body(0,2.25,-Math.PI/2),other:{...body(0,-4.2,Math.PI/2),mode:'hunt',time:0},
    pillars:[ [0,4.5],[-3.9,-2.25],[3.9,-2.25] ].map(([x,y])=>({x,y,r:.88,lit:false,pulse:0})),
    life:3,step:0,rest:0,inv:0,pressed:false,clock:0,end:'',rings:0}
}
function bellLen(x,y){return Math.hypot(x,y)||1e-9}
function bellMove(o,dx,dy,speed,acc){
  const len=bellLen(dx,dy)
  const x=dx*speed/len-o.vx,y=dy*speed/len-o.vy
  const k=Math.min(1,acc/60/bellLen(x,y))
  o.vx+=k*x;o.vy+=k*y
}
function bellAdvance(s,o,r){
  o.x+=o.vx/60;o.y+=o.vy/60
  let hit=null
  function push(x,y,amount){
    o.x+=x*amount;o.y+=y*amount
    const into=Math.min(0,x*o.vx+y*o.vy)
    o.vx-=x*into;o.vy-=y*into
  }
  let d=bellLen(o.x,o.y)
  if(d>9-r){push(-o.x/d,-o.y/d,d+r-9);hit='wall'}
  for(const p of s.pillars){
    let x=o.x-p.x,y=o.y-p.y,l=bellLen(x,y)
    if(l<r+p.r){push(x/l,y/l,r+p.r-l);hit=p}
  }
  return hit
}
function tick(s,p){
  if(s.end)return
  s.clock++
  const h=s.hero,o=s.other
  for(const b of s.pillars)b.pulse=Math.max(0,b.pulse-.021)
  for(const k of ['rest','inv','step'])if(s[k]>0)s[k]--
  let x=p.lx||0,y=p.ly||0,m=bellLen(x,y),ax=p.rx||0,ay=p.ry||0
  if(bellLen(ax,ay)<.23){ax=x;ay=y}
  if(!s.step){
    if(bellLen(ax,ay)>.15)h.angle=Math.atan2(ay,ax)
    if(p.a&&!s.pressed&&!s.rest){
      s.step=12;s.rest=84
      h.vx=11*Math.cos(h.angle);h.vy=11*Math.sin(h.angle)
    }else {
      if(s.rest===72){h.vx*=.26;h.vy*=.26}
      bellMove(h,x,y,m<.12?0:4*Math.min(1,m),32)
    }
  }
  s.pressed=!!p.a
  bellAdvance(s,h,.35)
  const dx=h.x-o.x,dy=h.y-o.y,d=bellLen(dx,dy)
  function mode(name,t){o.mode=name;o.time=t}
  if(o.time)o.time--
  if(o.mode==='stun'&&!o.time)mode('hunt',0)
  if(o.mode==='hunt'){
    let aim=Math.atan2(dy,dx),blocked=false,near=d
    for(const b of s.pillars){
      let u=b.x-o.x,v=b.y-o.y,l=bellLen(u,v)
      const along=(u*dx+v*dy)/d,cross=(v*dx-u*dy)/d
      if(along>0&&along<near&&Math.abs(cross)<b.r+.46){
        near=along;blocked=true
        aim=Math.atan2(v,u)-(cross<0?-1:1)*Math.asin(Math.min(1,(b.r+.54)/l))
      }
    }
    o.angle=aim
    bellMove(o,Math.cos(aim),Math.sin(aim),3.48,11)
    if(!blocked&&d<4.05)mode('brace',24)
  }else if(o.mode==='brace'){
    bellMove(o,0,0,0,20)
    if(!o.time)mode('rush',47)
  }else if(o.mode==='stun')bellMove(o,0,0,0,12)
  if(o.mode==='rush'){
    o.vx=10.8*Math.cos(o.angle);o.vy=10.8*Math.sin(o.angle)
  }
  const hit=bellAdvance(s,o,.43)
  if(o.mode==='rush'&&(hit||!o.time)){
    if(hit&&hit!=='wall'){
      if(!hit.lit){s.rings++;hit.lit=true}
      hit.pulse=1
      if(s.rings===3)s.end='Three bells • '+(s.clock/60).toFixed(1)+' s'
    }
    mode('stun',hit?77:38)
    o.vx*=-.14;o.vy*=-.14
  }
  if(!s.inv&&o.mode!=='stun'&&bellLen(h.x-o.x,h.y-o.y)<.78){
    s.life--;s.inv=84;mode('stun',55)
    o.vx=-dx/d*4;o.vy=-dy/d*4
    if(!s.life)s.end='Caught • '+s.rings+'/3 bells'
  }
}
function view(s){
  const o=s.other
  let status={hunt:'Lure it toward a silent pillar',brace:'Locked • step aside!',rush:'Rush',stun:'Move to the next pillar'}[o.mode]
  const marks=s.pillars.filter(p=>p.pulse>0).map(p=>({x:p.x,y:p.y,r:p.r+2*(1-p.pulse),label:'♪'}))
  if(o.mode==='brace'||o.mode==='rush'){
    for(let l=1;l<=(o.mode==='brace'?8.46:o.time*.18);l+=.52){
      let x=o.x+Math.cos(o.angle)*l,y=o.y+Math.sin(o.angle)*l
      if(bellLen(x,y)>8.6||s.pillars.some(p=>bellLen(p.x-x,p.y-y)<p.r+.4))break
      marks.push({x,y,r:.065,label:''})
    }
  }
  return {hero:{...s.hero,step:s.step>0,inv:s.inv>0},other:{...o},pillars:s.pillars,status:s.end||s.rings+'/3 bells • '+status,
    meters:[{name:'Lives',value:s.life/3},{name:'Step',value:1-s.rest/84}],marks,done:!!s.end}
}
function demo(s,frame){
  const o=s.other,h=s.hero,b=s.pillars.find(p=>!p.lit)
  if(!b)return {}
  let x=o.x-b.x,y=o.y-b.y,d=bellLen(x,y)
  let tx=b.x+2.25*x/d-h.x,ty=b.y+2.25*y/d-h.y
  let k=Math.max(.52,bellLen(tx,ty))
  if(o.mode==='brace'||o.mode==='rush'){
    return {rx:-Math.sin(o.angle),ry:Math.cos(o.angle),a:o.mode==='rush'&&o.time===39}
  }
  return {lx:tx/k,ly:ty/k}
}
