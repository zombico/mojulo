packed=actor.mesh
await load(0);cast[0].patch=fit(cast[0],profiles[0])
let cfg={},playing=false,raf,base=0,clock=0
const clips08={
 first:['First step','Pass','Follow the pale dot over the stance foot. At heel strike, watch the front knee bend to receive the step.'],
 long:['Long step','Reach','Keep an eye on the back heel as the pelvis travels farther past the planted ankle.'],
 diagonal:['Diagonal step','Cross','The landing moves outward. Follow the hip midpoint across the line between the two footprints.'],
 soft:['Soft landing','Absorb','The footprints match First step. A deeper dip after heel strike lets the receiving knee flex farther.'],
 push:['Push-off','Drive','Watch the trailing heel lift. Compare how much the front knee straightens as the pelvis travels forward.'],
 calf:['Heel rise','Hold','Both heels rise together. The front of each sole stays down as the ankles lift the pelvis.'],
 roll:['Toe roll','Roll','Follow the support toward the toe edge. Try reducing toe flex to see the heel rise sooner.'],
 cut:['Side push','Transfer','A wide stance redirects the push sideways. Watch the receiving leg as the trailing heel releases.'],
 rise:['Rising floor','Lift','The gesture stays the same. Raise one foot and watch how both knees share the change with the pelvis.'],
 squat:['Squat','Bottom','Follow the crest as the pelvis tips forward and the thighs lift. Check the fold under the seat in profile.'],
 shift:['Weight shift','Cross','Watch the crest angle change. Compare the long outer line on one side with the compressed waist on the other.'],
 drive:['Counterturn','Wind','One thigh advances as the pelvis turns under the ribs. Follow the diagonal from the waist into the outside of the leg.'],
 twist:['Isolated twist','Turn','The ribs and pelvis counterturn. Follow the two diagonals across each flank as they exchange length.'],
 bend:['Side bend','Lean','On the inside of the bend both diagonals shorten. Look for the small fold just above the crest.'],
 spiral:['Twist and bend','Wind','The turn can take up the slack from the bend. Compare the two crossing paths on each side.'],
 sweep:['Shoulder sweep','Glide','Clavicle and shoulder blade move on a still rib cage.'],breath:['Quiet breathing','Inhale','The lower ribs widen as the front of the abdomen moves forward.'],turn:['Look back','Follow','The eyes lead. The ribs follow the head while the pelvis stays close to front.'],reach:['Reach across','Extension','The near shoulder crosses the chest. The opposite flank lengthens.'],brace:['Prepare to strike','Guard','The hips turn into the guard while the rib cage winds back.'],settle:['Grounded stance','Settle','The pelvis lowers and moves back. The chest inclines over the waist.']}
function display(opts={}){
 Object.assign(cfg,opts)
 const {body,h}=performance08(cfg)
 motion04=body;headAngles=h.head;regarding=h.gaze;activeState=h.state
 $('clay').checked=['grid','clay','map','paths','bridge','leg'].includes(cfg.finish)
 for(const k of ['yaw','light','gain','hair','finish'])$(k).value=cfg[k]
 $('zoom').selectedIndex=cfg.zoom
 const width=playing?640:960
 if(cv.width!==width){cv.width=width;cv.height=width*23/32}
 render(true)
 const c=$('b'),g=c.getContext('2d')
 g.clearRect(0,0,c.width,c.height);stage12(g,body,false);g.drawImage(cv,0,0,c.width,c.height);stage12(g,body,true)
 update08(body,pair07[1].measures)
 return body
}
function pause(){playing=false;cancelAnimationFrame(raf)}
function update08(m,data){
 const clip=cfg.clip,meta=clips08[clip],index=Object.keys(clips08).indexOf(clip)
 const deg=n=>(n>.49?'+':'')+Math.round(n)+'°',pct=n=>(n>=0?'+':'')+(100*n).toFixed(1)+'%'

 $('span').textContent=Math.round(Math.abs(m.chest-m.pelvis))+'°'
 $('caption').textContent=meta[0];$('note').textContent=cfg.lock?'The pelvis copies the rib angles. Compare the waist with the independent motion.':meta[2]
 $('phase').textContent=cfg.t<.15?'Rest':cfg.t<1.94?(clip==='breath'?'Inhale':'Move'):cfg.t<2.6?meta[1]:cfg.t<4.25?(clip==='breath'?'Exhale':'Return'):'Rest'
 $('loading').hidden=true;$('legend').hidden=!['grid','paths'].includes(cfg.finish)
 $('clock').value=cfg.t;$('play').textContent=playing?'Pause':'Play'
 $('time').value=cfg.t.toFixed(2)+' / 4.40 s'
 for(const k of ['ribs','hips','breath'])$(k).value=cfg[k]
 $('rout').value=deg(cfg.ribs);$('hout').value=cfg.lock?'Sync':deg(cfg.hips);$('hips').disabled=cfg.lock
 $('lock').checked=cfg.lock;$('bout').value=Math.round(cfg.breath*100)+'%'
 for(const k of ['clip','frame','a'])for(const el of document.querySelectorAll('[data-'+k+']'))el.setAttribute('aria-pressed',k==='clip'?el.dataset.clip===clip:k==='frame'?+el.dataset.frame===cfg.zoom:Math.abs(cfg.yaw)===+el.dataset.a)
 if(m.walk)return panel14(m)
 $('phase14').hidden=$('stepPanel').hidden=true
 $('groundBox').hidden=false
 for(const [i,b] of Array.from(document.querySelectorAll('[data-version]')).entries()){b.dataset.version=i?'13':'12';b.textContent=i?'13 · Living foot':'12 · Rigid sole'}
 panel12(m)
}
let chart12
function panel12(m){
 const G=m.ground,cycle=['squat','shift','drive'].includes(cfg.clip),rise=cfg.clip==='rise'
 const linked=G.planted,action=!!m.action13,live=cfg.version==='13',index=+cfg.mirror,q=G.legs[index],r=q.foot
 for(const k of ['release','extension','pressure','form','depth11','pivot','stance','lift','travel','turnAmount','bendAmount','link','toe','response','lift12']){
  $(k).value=cfg[k]
  $(k).disabled=(!live&&['release','extension','pressure'].includes(k))||(k==='pivot'&&cfg.lock)||(!cycle&&['pivot','depth11'].includes(k))||(k==='response'&&!linked)||(k==='turnAmount'&&!['twist','spiral'].includes(cfg.clip))||(k==='bendAmount'&&!['bend','spiral'].includes(cfg.clip))
  $(k+'Out').value=$(k).disabled?'—':k==='lift12'?((cfg[k]<0?'R ':cfg[k]>0?'L ':'')+Math.abs(cfg[k])):k==='release'||k==='toe'||k.endsWith('Amount')?cfg[k]+'°':Math.round(cfg[k]*100)+'%'
 }
 for(const b of document.querySelectorAll('[data-version]'))b.setAttribute('aria-pressed',b.dataset.version===cfg.version)
 $('backview').setAttribute('aria-pressed',Math.abs(cfg.yaw)===135)
 $('mapHint').hidden=cfg.finish!=='map'
 $('origin').textContent=live?'13   /   Living foot':'12   /   Rigid sole'
 $('legacy').value=action?'':cfg.clip
 const down=cfg.clip==='squat'
 $('reverse').disabled=!cycle&&!rise&&!action
 $('reverse').textContent=action?(cfg.clip==='calf'?'Other foot':'Mirror'):rise?'Swap foot':down?(cfg.t>1.1&&cfg.t<3.3?'Stand':'Lower'):'Other side'
 $('guides').setAttribute('aria-pressed',cfg.guides)
 $('guides').disabled=![7,10,11].includes(cfg.zoom)
 if(cycle||rise)$('phase').textContent=rise?(cfg.t<.12||cfg.t>4.28?'Level':cfg.t<2.07?'Lifting':cfg.t<2.33?'Raised':'Lowering'):down?(cfg.t<.1||cfg.t>4.3?'Stand':cfg.t<2?'Lower':cfg.t<2.4?'Bottom':'Rise'):Math.abs(Math.sin(cfg.t*Math.PI/2.2))<.04?'Centre':cfg.t<2.2?'First side':'Opposite side'
 if(!linked)$('note').textContent='The legs follow the authored pose. Dashed lines show the gap between each sole and its target. Feet can float or pass through the platforms.'
 $('topLabel').textContent='Knee flexion'
 $('otherLabel').textContent=linked?'Pelvic change from ground contact':'Foot distance from target'
 $('kicker').textContent='Body controls · rib twist'
 const legend=$('legend')
 legend.hidden=![7,10,11].includes(cfg.zoom)||!cfg.guides
 legend.innerHTML='<span style="color:#ffc06c">Right</span>　<span style="color:#64f5ca">Left</span>　·　'+(Math.abs(G.pads[1]-G.pads[0])<.5?'Level':(G.pads[0]?'R':'L')+' +'+Math.round(Math.max(...G.pads))+' mm')
 $('status').textContent='The chart follows both knees through one loop. Move the lift slider left for the right foot or right for the left foot. Angles come from the joint positions. The rig estimates pose and contact, without measuring forces.'
 for(const [i,q] of G.legs.entries()){
  const key=i?'left':'right',field=$(key+'Travel')
  field.value=q.bend.toFixed(1)+'°';field.style.color=i?'#64f5ca':'#ffc06c'
  $(key+'Cross').value=linked?(i?G.roll.toFixed(1)+'°':Math.round(G.delta)+' mm'):Math.round(g12.dist(q.ankle,q.target))+' mm'
  $(key+'Name').textContent=linked?(i?'Roll':'Rise'):(i?'Left':'Right')
 }
 $('beats').hidden=!action
 for(const b of document.querySelectorAll('[data-beat]'))b.setAttribute('aria-pressed',Math.abs(cfg.t-Number(b.dataset.beat))<.01)
 $('footBox').hidden=!action
 for(const b of document.querySelectorAll('[data-version]'))b.disabled=!action
 if(action){
  const ref=performance08({...cfg,version:'12'}).body
  const t=cfg.t
  $('phase').textContent=!live&&t>=1.02&&t<2.1?'Drive':t<.12||t>4.3?'Ready':t<1.02?'Loading':t<2.1?'Heel release':t<2.6?'Push':t<3.64?'Lowering':'Recover'
  $('heelMM').value=Math.round(r.heel)+' mm'
  $('toeDeg').value=r.extension.toFixed(1)+'°'
  $('ankleDeg').value=q.ankleAngle.toFixed(1)+'°'
  $('touch').textContent=(cfg.clip==='calf'?'Both':index?'Left':'Right')+' · '+(r.tip>.000001?'Toe edge':r.pitch>.000001?'Forefoot':'Full sole')
  $('loss').textContent='Cushion   '+r.compression.toFixed(1)+' mm'
  $('otherLabel').textContent='Pelvis compared with rigid sole'
  const mm=x=>(x>.5?'+':'')+Math.round(x)+' mm'
  $('rightName').textContent='Rise';$('leftName').textContent='Forward'
  $('rightCross').value=mm(ref.dip-m.dip);$('leftCross').value=mm(m.dy-ref.dy)
  $('status').textContent='Amber tracks the right leg and mint tracks the left. The pale line shows support under the shoe. Positive ankle angles indicate dorsiflexion. Foot load is an animation control for cushioning and calf tension.'
 }else $('status').textContent='Both soles are planted for the earlier studies. Choose a push above to compare the two foot models.'
 $('liftHint').textContent='Lift · mm'
 const stamp=[cfg.mirror,cfg.release,cfg.pressure,cfg.extension,cfg.actor,cfg.clip,cfg.depth11,cfg.version,cfg.pivot,cfg.lift12,cfg.stance,cfg.toe,cfg.response,cfg.ribs,cfg.hips,cfg.lock,cfg.turnAmount,cfg.bendAmount,cfg.breath].join('/')
 if(chart12?.stamp!==stamp){
  const values=Array.from({length:81},(_,i)=>performance08({...cfg,t:4.4*i/80}).body.ground.legs.map(q=>q.bend))
  chart12={stamp,values}
 }
 const g=$('trace').getContext('2d')
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,297,140)
 const x=t=>32+254*t,y=a=>114-a*.95
 g.font='10px system-ui'
 g.lineWidth=1;g.fillStyle='#b7cacc';g.textAlign='right'
 for(const d of [0,30,60,90]){
  g.fillText(d+'°',25,y(d)+3)
  g.beginPath();g.moveTo(32,y(d));g.lineTo(286,y(d));g.strokeStyle='#344347';g.stroke()
 }
 g.textAlign='left';g.fillText('0 s',32,132);g.fillText('2.2',151,132);g.fillText('4.4',271,132)
 const at=x(cfg.t/4.4)
 g.beginPath();g.moveTo(at,12);g.lineTo(at,115);g.strokeStyle='#bccecb';g.stroke()
 for(let i=0;i<2;i++){
  const col=i?'#64f5ca':'#ffc06c'
  g.beginPath();chart12.values.forEach((v,j)=>g.lineTo(x(j/80),y(v[i])))
  g.lineWidth=2;g.strokeStyle=col;g.setLineDash(i?[5,3]:[]);g.stroke();g.setLineDash([])
  g.beginPath();g.arc(at,y(G.legs[i].bend),3.9,0,Math.PI*2);g.fillStyle=col;g.fill()
 }
}
function act(patch){pause();display(patch)}
function tick(ts){
 if(!playing)return
 const dt=Math.min(.16,Math.max(0,(ts-clock)/1000));clock=ts
 const next=cfg.t+dt*Number($('speed').value)
 if(motion04.walk&&next>=4.4)return act({t:4.4})
 display({t:next%4.4})
 raf=requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(playing)return act({})
 if(motion04.walk&&cfg.t>=4.4)cfg.t=0
 playing=true;clock=performance.now();raf=requestAnimationFrame(tick)
}
$('clock').oninput=e=>act({t:+e.target.value})
for(const a of document.querySelectorAll('[data-beat]'))a.onclick=()=>act({t:Number(a.dataset.beat)})
for(const b of document.querySelectorAll('[data-stop]'))b.onclick=()=>act({t:+b.dataset.stop})
for(const a of document.querySelectorAll('[data-clip]'))a.onclick=()=>{
 const clip=a.dataset.clip
 if(cases14[clip])return act({clip,...cases14[clip],version:cfg.version==='centre'?'centre':'14',zoom:[7,10,11].includes(cfg.zoom)?cfg.zoom:10,lock:false,lift12:0,toe:6,shift14:1,yaw:(cfg.mirror?1:-1)*(clip==='long'?56:clip==='diagonal'?26:32),finish:cfg.finish==='skin'?'skin':'leg',t:clip==='soft'?3.09:1.86})
 display({clip,zoom:cfg.zoom===11?11:10,yaw:(cfg.mirror?-1:1)*(clip==='calf'?53:clip==='cut'?26:67),finish:['map','paths','grid','bridge'].includes(cfg.finish)?'leg':cfg.finish,t:playing?0:2.4})
}
$('guides').onclick=()=>display({guides:!cfg.guides})
$('level').onclick=()=>display({lift12:0})
for(const a of document.querySelectorAll('[data-frame]'))a.onclick=()=>display({zoom:+a.dataset.frame})
for(const a of document.querySelectorAll('[data-a]'))a.onclick=()=>display({yaw:motion04.walk&&!cfg.mirror&&+a.dataset.a===45?-45:+a.dataset.a})
for(const k of ['stride','outward','clear14','yield14','shift14','release','extension','pressure','lift12','response','toe','form','pivot','depth11','stance','turnAmount','bendAmount','link','travel','lift','ribs','hips','breath','finish','lock','yaw','light','hair'])$(k).oninput=e=>display({[k]:k==='lock'?e.target.checked:['finish','hair'].includes(k)?e.target.value:+e.target.value})
$('reverse').onclick=()=>motion04.walk?act({mirror:!cfg.mirror,yaw:-cfg.yaw}):motion04.action13?act({mirror:!cfg.mirror,yaw:-cfg.yaw,lift12:cfg.clip==='calf'?cfg.lift12:-cfg.lift12}):cfg.clip==='rise'?act({lift12:-cfg.lift12||-100}):act({t:cfg.clip==='squat'?(cfg.t>1.1&&cfg.t<3.3?0:2.2):(cfg.t+2.2)%4.4})
$('legacy').onchange=e=>{
 const clip=e.target.value
 if(!clip)return
 if(['push','calf','roll','cut'].includes(clip))return act({clip,zoom:10,version:'13',toe:8,lift12:0,yaw:cfg.mirror?-67:67,t:2.4,finish:'leg'})
 const turn=['twist','bend','spiral'].includes(clip)
 const basic=['rise','squat','shift','drive'].includes(clip)
 $('groundBox').open=basic
 display({clip,t:playing?0:turn||['shift','drive'].includes(clip)?1.1:2.2,version:'13',lift12:clip==='rise'?100:0,zoom:basic?10:clip==='sweep'?5:turn?8:7,finish:clip==='sweep'?'map':turn?'paths':'leg'})
}
$('zero').textContent='Reset'
$('zero').onclick=()=>display({release:40,extension:1,pressure:1,mirror:false,toe:8,response:1,lift12:cfg.clip==='rise'?100:0,pivot:1,form:1,depth11:1,stance:1,version:'13',turnAmount:32,bendAmount:15,link:1,breath:1,travel:1,lift:1,ribs:0,hips:0,lock:false})
$('backview').onclick=()=>display({yaw:135})
for(const a of document.querySelectorAll('[data-version]'))a.onclick=()=>display({version:a.dataset.version})
let firstX,firstAngle
$('b').onpointerdown=e=>{$('b').setPointerCapture(e.pointerId);firstX=e.clientX;firstAngle=cfg.yaw}
$('b').onpointermove=e=>{if($('b').hasPointerCapture(e.pointerId))display({yaw:((Math.round(firstAngle+(e.clientX-firstX)*.6)%360)+540)%360-180})}
$('save').onclick=()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(cfg,null,2)],{type:'application/json'})),a=document.createElement('a')
 a.href=url;a.download='Vajra-14-'+cfg.actor+'-'+cfg.clip+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1e4)
}
$('reset').onclick=()=>{pause();$('groundBox').open=false;display({...recipe,full:1,curl:1,level:3,finish:recipe.finish??'paths'})}
$('reset').click()
window.study={ground:()=>motion04.ground,sample:opts=>{pause();playing=true;try{return display(opts)}finally{playing=false}},display,pause,config:()=>({...cfg}),check:()=>gl.getError(),bridge:()=>pair07[1].bridge,paths:()=>pair07[1].paths,rig:()=>pair07[1].girdle,pose:()=>motion04,measures:()=>pair07[1].measures}
