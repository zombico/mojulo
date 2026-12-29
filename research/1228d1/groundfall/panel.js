let path14
function panel14(m){
 const W=m.walk,G=m.ground,t=cfg.t,still=cfg.version==='centre',legs=G.legs
 const name=i=>i?'Left':'Right',col=i=>i?'#64f5ca':'#ffc06c'
 $('stepPanel').hidden=false;$('footBox').hidden=true;$('groundBox').hidden=true
 $('legacy').value='';$('beats').hidden=true
 $('reverse').disabled=false;$('reverse').textContent='Mirror'
 $('backview').setAttribute('aria-pressed',Math.abs(cfg.yaw)===135)
 $('mapHint').hidden=cfg.finish!=='map'
 $('guides').setAttribute('aria-pressed',cfg.guides)
 $('guides').disabled=![7,10,11].includes(cfg.zoom)
 $('phase').textContent=W.phase;$('origin').textContent=still?'Centre held':'Weight transfer'
 $('kicker').textContent='Body controls · rib twist'
 $('phase14').hidden=false
 for(const el of document.querySelectorAll('[data-stop]'))el.setAttribute('aria-pressed',Math.abs(+el.dataset.stop-t)<.01)
 const labels=['Centre held','Weight transfer']
 for(const [i,b] of Array.from(document.querySelectorAll('[data-version]')).entries()){
  b.disabled=false;b.textContent=labels[i];b.dataset.version=i?'14':'centre';b.setAttribute('aria-pressed',b.dataset.version===cfg.version)
 }
 if(still)$('note').textContent='The hips travel straight ahead. Switch to Weight transfer to see how the same footprints change the stance.'
 $('topLabel').textContent='Knee flexion · contact'
 for(const [i,q] of legs.entries()){
  const f=$(i?'leftTravel':'rightTravel')
  f.style.color=col(i);f.value=q.bend.toFixed(1)+'° · '+q.foot.state.toLowerCase()
 }
 $('otherLabel').textContent='Hip midpoint · from start'
 $('rightName').textContent='Side';$('leftName').textContent='Ahead'
 $('rightCross').value=(Math.abs(W.mid[0])<.5?'':W.mid[0]>0?'L ':'R ')+Math.round(Math.abs(W.mid[0]))+' mm'
 $('leftCross').value=Math.round(W.forward)+' mm'
 $('legend').hidden=$('guides').disabled||!cfg.guides
 $('legend').innerHTML='<span style="color:#ffc06c">Right</span>　<span style="color:#64f5ca">Left</span>　<span style="color:#fff3c9">● Pelvis</span>'
 $('support14').textContent=W.air?name(W.support)+' foot only':t<W.off?'Both feet':'Both feet'
 $('gap14').textContent=Math.round(legs[W.swing].foot.gap)+' mm'
 $('status').textContent='The dotted line projects the midpoint of the hips onto the floor. The overhead view follows this point from start to finish. Contact is geometric. The rig estimates pose without solving for ground forces.'
 if(t>=4.4&&!playing)$('play').textContent='Replay'
 for(const k of ['stride','outward','clear14','yield14','shift14','form','turnAmount','bendAmount','link','travel','lift','depth11','pivot']){
  $(k).value=cfg[k]
  $(k).disabled=['turnAmount','bendAmount','pivot','depth11','lift'].includes(k)||(k==='shift14'&&still)
  $(k+'Out').value=$(k).disabled?'—':['stride','outward','clear14'].includes(k)?cfg[k]+' mm':Math.round(cfg[k]*100)+'%'
 }
 const stamp=[cfg.actor,cfg.clip,cfg.mirror,cfg.version,cfg.stride,cfg.clear14,cfg.outward,cfg.shift14,cfg.yield14,cfg.ribs,cfg.hips,cfg.lock,cfg.toe].join('/')
 if(path14?.stamp!==stamp){
  path14={stamp,path:Array.from({length:89},(_,i)=>performance08({...cfg,t:i*.05}).body.walk.mid)}
 }
 const g=$('trace').getContext('2d')
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,297,140)
 const z=Math.min(252/(W.length+300),115/(330+W.offset))
 const xy=([x,y])=>[149+z*(y+21-W.length*.5-65),76-z*(x+W.sign*W.offset*.5)]
 g.font='600 9px system-ui';g.fillStyle='#a3bbbc';g.fillText('OVERHEAD',10,15);g.fillText('FORWARD  →',222,15)
 g.setLineDash([3,4]);g.beginPath();g.moveTo(...xy([0,-105]));g.lineTo(...xy([0,W.length+187]));g.strokeStyle='#64767b';g.lineWidth=.8;g.stroke();g.setLineDash([])
 for(const [base,i] of [[W.plant,W.support],[W.start,W.swing],[W.end,W.swing]]){
  const q=legs[i],firm=q.foot.contact&&Math.hypot(q.origin[0]-base[0],q.origin[1]-base[1])<.1
  g.save();g.translate(...xy(base));g.rotate(-q.yaw);g.scale(z,z);g.beginPath()
  g.moveTo(-70,0);g.bezierCurveTo(-70,-74,55,-21,97,-49);g.bezierCurveTo(212,-84,257,52,142,53);g.bezierCurveTo(61,57,-70,56,-70,0)
  g.lineWidth=1/z;g.fillStyle=col(i)+(firm?'44':'08');g.strokeStyle=col(i)+(firm?'d8':'73');g.fill();g.stroke();g.restore()
 }
 if(W.air){
  const leg=legs[W.swing]
  g.beginPath();for(const p of leg.path)g.lineTo(...xy(p))
  g.strokeStyle=col(W.swing)+'aa';g.lineWidth=3;g.stroke()
 }
 const path=(pts,color,w)=>{g.beginPath();for(const p of pts)g.lineTo(...xy(p));g.strokeStyle=color;g.lineWidth=w;g.stroke()}
 g.setLineDash([3,4]);path(path14.path,'#e6ded1a6',1.2);g.setLineDash([])
 path([...path14.path.slice(0,1+Math.floor(t*20)),W.mid],'#fff4cd',1.8)
 const [x,y]=xy(W.mid);g.fillStyle='#fff1c8';g.strokeStyle='#101b22';g.lineWidth=2;g.beginPath();g.arc(x,y,4.8,0,2*Math.PI);g.fill();g.stroke()
}
