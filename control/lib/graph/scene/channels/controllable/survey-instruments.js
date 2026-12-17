export const SURVEY_CSS = `
.fh.survey{--u:min(1vw,1.85vh);--ice:#a0f8fb;color:#f3ffff;filter:drop-shadow(0 1px 2px #000a)}
.survey .ret{color:var(--ice);width:16vmin;height:16vmin;margin:-8vmin;border:0}
.survey .dot{display:none}
body:has(.fh.survey) .moj-hud .moj-hud-top{left:3%;top:4%;max-width:26%;align-items:flex-start;transform:none}
body:has(.fh.survey) .moj-hud-top .moj-w-readout{font:600 clamp(10px,1.25vw,18px)/1.35 monospace;max-width:100%;box-sizing:border-box;white-space:normal;border:none;border-left:2px solid #a0f8fb;border-radius:0;padding:.25em .7em;background:#06141566;text-shadow:0 1px 3px #000}
.survey .rig canvas{position:absolute;top:2%;left:31%;width:38%;height:auto}
.survey .tap{color:#e2ffff;background:#071317ad;padding:2px 5px;max-width:95vw;overflow:hidden}
.survey .scan{position:absolute;left:69%;top:32%;color:white;font-size:calc(2.7 * var(--u))}
.survey .scan:not([hidden]){display:flex;align-items:center;gap:.38em}
.survey .scan b:before{content:'SCAN';display:block;font-size:.48em;letter-spacing:.15em}
.survey .scan i{width:2em;height:2em;border-radius:50%;background:conic-gradient(from 180deg,#42ffac var(--progress),#d1ffff36 0);mask:radial-gradient(closest-side,transparent 72%,black 74%)}
.survey :is(.ap,.apb,.en,.enl,.stb){left:23%;width:54%;margin:0;box-sizing:border-box}
.survey .ap{bottom:14%;font-size:calc(1.58 * var(--u))}
.survey .apb{bottom:13%;height:.45vh}
.survey .enl{bottom:8.8%;font-size:calc(1.4 * var(--u));color:var(--ice)}
.survey .enl span:first-child:after{content:'  /  BOOST';letter-spacing:.1em}
.survey .en{bottom:6%;height:2.1%;border:1px solid var(--ice);background:#071920ba;transform:skewX(-22deg);padding:2px}
.survey .en i{position:static;display:block;height:100%;background:linear-gradient(90deg,#57dcf5,#bfffff)}
.survey.low-energy .en i,.survey.critical .apb i{background:#ff674a}
.survey.low-energy :is(.en,.enl),.survey.critical .apn{color:#ff8562;border-color:currentColor}
.survey .stb{bottom:17.6%;background:none}
.survey .stb i[style*="100%"]{visibility:hidden}
.survey .w{width:21%;bottom:28%;color:var(--ice)}
.survey .armL,.survey .backL{left:6%}
.survey .armR,.survey .backR{right:6%}
.survey .backL,.survey .backR{bottom:41%}
.survey .w b{display:inline;font-size:calc(1.15 * var(--u));letter-spacing:.09em;color:#ebffff}
.survey .w span{font-size:calc(2.1 * var(--u));margin-left:.5em}
.survey :is(.armL,.backL) span{float:left;margin:0 .5em 0 0}
.survey .w b{line-height:calc(2.55 * var(--u))}
.survey .w .bar{clear:both;background:#b7f9ff50;transform:skewX(-32deg)}
.survey .w .bar i{background:currentColor}
.survey :is(.armR,.backR) i{margin-left:auto}
.survey .w[data-state=low],.survey .w[data-state=busy]{color:#ffca70}
.survey .w[data-state=out]{color:#ff795c}
#moj-mana-hud .mana-place[data-at=top]:has(.mana-stat){left:2vw;top:3vh;transform:none;align-items:flex-start}
#moj-mana-hud .mana-region:has(.mana-stat){background:none;border:none;box-shadow:none;max-width:27vw;color:white;font:bold min(1.3vw,2.4vh)/1.3 monospace;text-shadow:0 1px 3px #000;padding:0 0 0 1em;border-left:1px solid #a0f8fb}
#moj-mana-hud .mana-stat{display:block}

#moj-mana-hud .mana-stat .mana-num{color:#a0f8fb!important;background:none!important}
#moj-mana-hud .mana-minimap[data-scope=yes]{--mana-ink:#a0f8fb;background:#06141580;border:1px solid #9be8ed;width:min(12vw,21vh);height:min(12vw,21vh);border-radius:10%}
body:has(.fh.survey) #moj-mana-hud .mana-place[data-at=top-left]:has(.mana-counter){top:20vh}
body:has(.survey .scan:not([hidden])) #moj-mana-hud .mana-counter,body:has(.survey .tap[style*="display: block"]) #moj-mana-hud .mana-counter,body:has(.survey.withdraw) #moj-mana-hud{visibility:hidden}
#moj-mana-hud .mana-place:has(.mana-moments[data-as=banner]){top:17vh;bottom:auto;transform:translateX(-50%);left:50%}
#moj-mana-hud .mana-moments .mana-banner,#moj-mana-hud .mana-moments .mana-banner *{font-size:clamp(12px,1.5vw,24px);letter-spacing:.08em;color:#e5ffff}
#moj-mana-hud .mana-moments .mana-banner{padding:.25em .8em;border:0;background:#06141580}
@media(max-aspect-ratio:1/1){
 .fh.survey{--u:1.65vw}.survey :is(.ap,.apb,.en,.enl,.stb){width:82%;left:9%}
 .survey .w{width:33%}.survey .rig canvas{display:none}
 #moj-mana-hud .mana-region:has(.mana-stat){font-size:2.6vw;max-width:58vw}
}
`;
export function instruments(root,css,scanTimes){
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  root.classList.add('survey')
  const rig=document.createElement('div')
  rig.className='rig'
  rig.innerHTML='<canvas width="600" height="72"></canvas><div class="scan" hidden><i></i><b></b></div>'
  root.append(rig)
  root.querySelector('.ret').innerHTML='<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M37 19L50 6L63 19M37 81L50 94L63 81M14 30L4 40V60L14 70M86 30L96 40V60L86 70M4 50H16M84 50H96M42 50H58M50 42V58"/></svg>'
  const get=s=>root.querySelector(s), scan=get('.scan')
  const cells=['backL','backR','armL','armR'].map(slot=>{
    const el=get('.'+slot)
    return {slot,el,label:el.querySelector('b'),number:el.querySelector('span'),bar:el.querySelector('i')}
  })
  const face=get('canvas').getContext('2d')
  let bearing=-1,lastCue=-1
  const set=(el,n)=>{if(el.textContent!==String(n))el.textContent=n}
  const clamp=n=>Math.max(0,Math.min(1,n))
  function cue(i,type){
    if(typeof __beatsEng==="undefined"||!__beatsEng||__beatsMuted||__beatsCtx.state!=='running'||__beatsCtx.currentTime-lastCue<.12)return
    const ctx=__beatsCtx,t=lastCue=ctx.currentTime
    const freq=[510,680,390,820][i]
    for(const [j,hz] of (type==='ready'?[freq]:type==='low'?[390,310]:[290,240,170]).entries()){
      const o=ctx.createOscillator(),g=ctx.createGain(),at=t+j*.085
      o.type='triangle';o.frequency.setValueAtTime(hz,at)
      o.frequency.exponentialRampToValueAtTime(hz*.66,at+.05)
      g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(.085,at+.003);g.gain.exponentialRampToValueAtTime(.0001,at+.08)
      o.connect(g);g.connect(__beatsEng.master);o.start(at);o.stop(at+.09)
    }
  }
  function tape(h){
    const deg=Math.round(450-h*180/Math.PI)%360
    if(deg===bearing)return
    bearing=deg
    face.clearRect(0,0,600,72);face.textAlign='center';face.font='bold 25px monospace'
    for(let i=-48;i<=48;i++){
      const d=(deg+i+360)%360,x=300+i*6
      if(d%5)continue
      face.fillStyle=d%90?'#c4f8fa':'#fff'
      face.fillRect(x,34,2,d%15?7:16)
      if(!(d%15))face.fillText(['N','E','S','W'][d/90]||String(d).padStart(3,'0'),x,26)
    }
    face.fillStyle='#93f4ff';face.fillText('▲',300,70)
  }
  return (p,max,enMax)=>{
    tape(p.transform.heading)
    root.classList.toggle('low-energy',p.en/enMax<=.2||!!p.enShut||p.enOut>0)
    root.classList.toggle('critical',p.body.hp/max<.25)
    const vars=window.__mojBus?.state.vars, task=vars?.__obj
    const survey=scanTimes[task] && {id:task,inside:vars['__obj_scanin'+task],elapsed:vars['__obj_held'+task],seconds:scanTimes[task]}
    scan.hidden=!(survey?.inside&&survey.id===task)
    if(!scan.hidden){
      const percent=Math.floor(clamp(survey.elapsed/survey.seconds)*100)
      set(get('.scan b'),percent+'%')
      scan.style.setProperty('--progress',percent+'%')
    }
    const slots=p.rule.slots||{}, cutter=slots.backR?.kind==='cutter'
    cells.forEach((c,i)=>{
      const w=slots[c.slot], laser=cutter&&i===1
      const v=w?.st||p.slotState?.[c.slot]||{}
      const active=v.trip||v.release||v.heat>0||v.beam
      c.el.hidden=!w||(cutter&&i===0)||(laser&&!active)
      if(!w||cutter&&i===0){c.id=null;return}
      c.el.classList.toggle('laser',laser)
      if(laser){
        if(v.trip&&!c.trip)cue(i,'empty')
        if(!v.trip&&c.trip)cue(i,'ready')
        c.trip=v.trip
        c.id=null
        set(c.label,'LASER')
        set(c.number,v.trip?'VENT':v.release?'RELEASE':Math.round(v.heat*100)+'%')
        c.bar.style.width=100*clamp(v.heat)+'%'
        c.el.dataset.state=v.trip||v.release?'out':v.heat>=.8?'low':'ready'
        return
      }
      const mag=w.mag??9999,n=v.ammo??mag,rl=v.rl||0,cd=v.cd||0
      const low=mag<9999&&n/mag<=.15,empty=n<=0,busy=rl>0||cd>0
      const duration=w.fire==='auto'?1/(w.rof||6):(w.cooldown??(w.fire==='melee'?1.6:.6))
      if(c.id===w.id){
        if(empty&&!c.empty)cue(i,'empty')
        else if(low&&!c.low)cue(i,'low')
        else if(c.busy&&!busy&&!empty&&(duration>.4||c.reload))cue(i,'ready')
      }
      Object.assign(c,{id:w.id,empty,low,busy,reload:rl>0,trip:false})
      set(c.label,rl?'RELOAD':w.name.toUpperCase())
      set(c.number,mag<9999?n:w.energy?'EN':'—')
      const ready=1-Math.max(rl/(w.reload||1),cd/(duration||1))
      c.bar.style.width=100*clamp(v.charge||(busy?ready:0))+'%'
      c.el.dataset.state=rl?'busy':empty||p.stagger>0||p.en<(w.energy||0)?'out':low?'low':busy?'busy':'ready'
    })
  }
}
