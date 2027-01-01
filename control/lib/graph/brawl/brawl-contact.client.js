// Runs inside the regular yard. Only the player's buttons travel with the recording.
if (BY.contacts) {
  const { marks, frames, studies, title, challengers } = BY.contacts;
  const root=document.createElement('main');
  root.id='contact';
  root.innerHTML=`<style>
  body{background:#121316;color:#f5f2ea;display:block}
  #contact{width:min(1400px,97vw);margin:0 auto;padding:clamp(9px,2.8vh,35px) 0;font:14px/1.42 system-ui,sans-serif;--y:#ffd652;--border:#393a41}
  #contact *{box-sizing:border-box}
  #contact header,#contact nav,#contact footer,#contact .bar,#contact .line{display:flex;align-items:center;gap:8px}
  #contact header{justify-content:space-between;margin-bottom:12px}
  #contact h1{font:italic 1000 clamp(23px,3vw,46px)/1 system-ui;letter-spacing:-.065em;margin:0;text-transform:uppercase}
  #contact small,#contact output,#contact .label{font:bold 11px/1.4 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--y)}
  #contact button,#contact select{min-width:0;background:#282a30;color:inherit;border:1px solid var(--border);font:700 13px system-ui;text-align:left;cursor:pointer;padding:10px 12px;border-radius:3px}
  #contact button:hover,#contact select:hover{border-color:var(--y)}
  #contact button[aria-pressed=true],#contact button.go{color:#171412;background:var(--y);border-color:var(--y)}
  #contact button:disabled{opacity:.42;cursor:default}
  #contact nav button{flex:1;display:flex;gap:14px;align-items:center;font-size:clamp(12px,1.13vw,17px)}
  #contact nav b{font:bold 12px monospace;text-transform:uppercase;opacity:.7}
  #contact section{display:grid;grid-template-columns:minmax(0,1fr) clamp(276px,25vw,335px);gap:10px;margin-top:10px}
  #contact article{min-width:0;display:flex;flex-direction:column;background:#1e1f24}
  #contact #wrap{width:100%!important;height:auto!important;aspect-ratio:1.65;flex:1;min-height:0}
  #contact aside{padding:16px;display:flex;flex-direction:column;gap:11px;background:#1e1f24;border-top:3px solid var(--y)}
  #contact select{width:100%;font-size:15px}
  #contact .modes{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  #contact .modes button{text-align:center;padding:8px 2px}
  #contact .modes button:disabled:last-child{opacity:.46}
  #contact .line{justify-content:space-between;color:#e2deda;font-size:13px;font-weight:600}
  #contact .line i{font:12px monospace}
  #contact .hp{background:#383941;margin:4px 0 8px;height:5px}
  #contact .hp div{height:100%}
  #contact .goal{flex:1;line-height:1.52}
  #contact .bar{padding:11px}
  #contact input{min-width:55px;flex:1;accent-color:var(--y);cursor:pointer}
  #contact .bar button{text-align:center;padding:8px}
  #contact output{white-space:nowrap}
  #contact .review{padding:0 12px 12px;color:#ddd;display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;font-size:13px}
  #contact footer{justify-content:space-between;color:#bbb;margin-top:13px;font-size:13px;flex-wrap:wrap}
  #contact #take,#contact #play{text-align:center}
  #contact #play{min-width:76px}
  #contact #impact{text-align:center;padding:7px;font:700 12px system-ui}
  #contact .result{background:#121316;padding:9px 12px;color:var(--y);font-weight:bold}
  @media(max-width:850px){#contact section{display:block}#contact aside{margin-top:8px;padding:11px}#contact nav button{display:block;padding:7px}#contact nav b{display:block;margin-bottom:3px}
  #contact .bar{flex-wrap:wrap}#contact .bar input{order:5;flex-basis:100%}#contact .bar button{font-size:12px}#contact header small{max-width:42%;text-align:right}#contact #wrap{flex:none}#contact .modes{display:flex}#contact .modes button{flex:1}}
  #contact .hero-tip{position:absolute;pointer-events:none;background:#ffd652;padding:2px 7px;font:bold 11px monospace;color:#111;transform:translate(-50%,-100%);border:1px solid #352900}
  #contact .hero-tip:after{content:'';position:absolute;top:100%;left:50%;margin-left:-5px;border:5px solid transparent;border-top-color:#ffd652}
  #contact .point{position:absolute;width:19px;height:19px;border:3px solid #fff;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #13131d}
  #contact .point:after{content:'';position:absolute;inset:4px;border-radius:50%;background:white}
  @media(min-width:851px) and (max-height:735px){
    #contact{padding:6px 0;width:min(98vw,1170px);font-size:13px}
    #contact h1{font-size:27px}#contact header{margin-bottom:6px}#contact nav button{padding:6px 10px}
    #contact section{margin-top:6px}#contact aside{gap:6px;padding:10px}#contact .hp{margin:3px 0 5px}
    #contact .bar{padding:6px}#contact .review{padding:0 8px 7px;font-size:12px}
    #contact footer{margin-top:6px;font-size:12px}#contact #wrap{aspect-ratio:1.8}
    #contact .goal{line-height:1.36}
  }
  @media(max-width:850px){#contact .modes{display:grid}}
  </style>
  <header><h1></h1><small>01 &nbsp; / &nbsp; Street contact</small></header>
  <nav></nav>
  <section><article>
   <div class="bar"><button id="play" class="go">Play</button><button id="prev" title="Previous contact">‹ Hit</button><button id="next" title="Next contact">Hit ›</button>
   <input type="range" min="0" value="0" aria-label="Frame"><output></output><button id="speed">1×</button></div>
   <div class="review"><span id="event"></span><small id="keys"></small></div>
  </article>
  <aside><small>Fighter</small><select aria-label="Fighter"></select>
  <div class="modes"><button data-mode="play">Agent plan</button><button data-mode="control">Alternative</button><button data-mode="fixed">Original inputs</button><button data-mode="revision">Revised plan</button></div>
  <div class="goal"></div><button id="impact"></button><div id="health"></div><div class="result"></div>
  <button id="take">Play from here</button></aside></section>
  <footer><span>WASD move &nbsp; · &nbsp; J jump &nbsp; · &nbsp; K attack &nbsp; · &nbsp; I strong &nbsp; · &nbsp; L special</span><span>Gold band shows melee depth &nbsp; · &nbsp; Arrow keys step frames</span></footer>`;
  const $=s=>root.querySelector(s);
  document.body.append(root);
  $('article').prepend(wrap);
  $('h1').textContent=title || document.title;
  const select=$('select'), scrub=$('input'), modes=[...root.querySelectorAll('[data-mode]')];
  scrub.max=frames;
  let choice=0;
  const orders=document.createElement('div');
  if(challengers){
    $('header small').textContent='02  /  The Inheritance of Intelligence';
    $('aside small').textContent='Player strategy';
    select.setAttribute('aria-label','Player strategy');
    ['Revised crowd','B01 crowd','B01 inputs','First draft'].forEach((label,i)=>modes[i].textContent=label);
    for(const [id,label] of [['off','No response'],['same','Uniform minds']]){
      const button=document.createElement('button');
      button.textContent=label;button.dataset.mode=id;
      $('.modes').append(button);modes.push(button);
    }
    orders.style.cssText='position:absolute;left:10px;top:10px;background:#121316ea;padding:7px 10px;color:#ffd652;font:bold 12px/1.5 monospace;pointer-events:none;white-space:pre-line';
    wrap.append(orders);
    Object.defineProperty(window.__mojBrawl,'replayHash',{get:()=>brawlHash(room.s)});
  }
  (challengers||BY.roster).forEach(r=>select.add(new Option(r.label||r.name)));
  const colors=['#ffd652','#4ad7bd','#ed984d','#cd8dff'];
  const names=['',...BY.street.waves[0].crowd.flatMap(c=>Array(c.n).fill(cap(c.type)))];
  const bars=names.map((name,i)=>{
    const div=document.createElement('div');
    div.innerHTML='<div class="line"><span></span><i></i></div><div class="hp"><div></div></div>';
    $('#health').append(div);
    const label=div.querySelector('span'),hp=div.querySelector('i'),fill=div.querySelector('.hp div');
    label.textContent=name; fill.style.background=colors[i%colors.length];
    return {label,hp,fill};
  });
  let study, mode, line, active=false, live=false, speed=1, last=null, acc=0, initial, dirty=true;
  const starts=new Map(), players=new Map();
  const first=picks[0];
  starts.set(first,room); players.set(first,bodies[0]);
  const tabs=studies.map((s,i)=>{
    const b=document.createElement('button'), name=document.createElement('b');
    name.textContent=s.name || String(i+1);
    b.append(name,document.createTextNode(s.title));
    $('nav').append(b); b.onclick=()=>challengers?choose(s,choice,mode,Math.min(t,frames)):choose(s,s.fighter,'play');return b;
  });
  // Keep one body and initial state per seat. Scrubbing never rebuilds meshes.
  function cast(i){
    if(!starts.has(i)){
      starts.set(i,openingOf(BY,marks,i));
      const entry=BY.roster[i],skin=skinOf(entry.character);
      const hero=skin?(skin.pack.played?makePlayed(skin):makeCharacter(skin)):makeBody(entry.color,starts.get(i).ctx.fighters[0],false);
      hero.line=lineOf(STREET.sides[0]);
      players.set(i,hero);
    }
    if(bodies[0]!==players.get(i)){
      const old=bodies[0]; old.group.visible=old.shadow.visible=old.line.visible=false;
      if(old.blade)old.blade.fill.visible=old.blade.ink.visible=false;
      bodies[0]=players.get(i);
    }
    picks=[i];initial=starts.get(i); hp0=initial.s.bodies.map(p=>p.hp);
    names[0]=BY.roster[i].name;bars[0].label.textContent=names[0];
  }
  function advance(bt){
    const [pad,r]=readButtons(readers[0],bt,room.s.bodies[0],room.ctx.fighters[0]);
    readers[0]=r;room=stepStreet(room,[pad]);t=room.s.f;
    if(live || active)for(const e of room.s.events)if(e.t==='hit'||e.t==='counter')flash(e,e.w>=2);
  }
  function seek(frame){
    active=false; last=null; acc=0;dirty=true;
    room=initial;t=0;readers=[newReader()];
    for(const f of FLASHES){YARD.remove(f.m);f.m.material.dispose();}
    FLASHES.length=0;
    for(let k=0;k<frame;k++)advance(contactButtons(line.inputs[k]));
  }
  function choose(s,i,branch,frame=0){
    live=false; study=s; mode=branch; choice=i;select.selectedIndex=i;
    cast(challengers?challengers[i].fighter:i);
    if(challengers)initial=directStreet(initial,s.plans[mode]);
    line=study.rows[i][mode];
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',s===studies[j]));
    modes.forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode));
    if(!challengers){
      modes[2].disabled=i===s.fighter;
      const revised=s.rows.findIndex(r=>r.revision);
      modes[3].disabled=revised<0;
      modes[3].textContent=revised<0 || revised===i ? 'Revised plan' : BY.roster[revised].name+' revision';
    }
    const mine=line.contacts.filter(c=>c.from===0);
    const double=mine.find((c,k)=>mine[k+1]?.frame===c.frame);
    const counter=mine.find(c=>c.type==='counter');
    const key=double || counter || mine[0];
    $('#impact').hidden=!key;
    if(key){
      $('#impact').textContent=(double?'Double hit':counter?'Counter':'First contact')+'  ·  Jump to F'+key.frame;
      $('#impact').onclick=()=>seek(key.frame);
    }
    if(challengers){
      const plan=s.plans[mode];
      $('.goal').textContent=mode==='fixed'?'Replay the exact B01 buttons against the revised crowd. Switch to Revised crowd to let the player react.':
        plan?.intent || 'The original street. Compare the same player strategy against a coordinated crowd at this frame.';
      const change=line.changes.find(c=>c[2]);
      if(change){
        $('#impact').hidden=false;
        $('#impact').textContent=({double:'Double hit',down:'First KO',loss:'HP trade'})[plan.respond.on]+' → '+change[1]+'  ·  F'+change[2];
        $('#impact').onclick=()=>seek(change[2]);
      }
    }else $('.goal').textContent=mode==='revision'?line.intent:mode==='play'?(i===s.fighter?s.intent:'Use '+BY.roster[s.fighter].name+'’s decisions with '+names[0]+'. '+s.intent):mode==='control'?s.contrast:
      'Repeat '+BY.roster[s.fighter].name+'’s original buttons without adjusting to the new fighter or the crowd.';
    const n=line.hp.slice(1).filter(h=>h<=0).length;
    $('.result').textContent=(line.clear?'Clear in '+(line.clear/60).toFixed(2)+' s':n+' of '+(names.length-1)+' down')+'  ·  '+line.loss[0]+' HP lost';
    $('#take').textContent='Play from here';
    scrub.disabled=false;
    seek(frame);
  }
  select.onchange=()=>choose(study,select.selectedIndex,challengers?mode:'play',challengers?Math.min(t,frames):0);
  modes.forEach(b=>b.onclick=()=>{
    const i=challengers?choice:b.dataset.mode==='revision'?study.rows.findIndex(r=>r.revision):picks[0];
    choose(study,i,b.dataset.mode,Math.min(t,frames));
  });
  scrub.oninput=()=>seek(+scrub.value);
  function jump(dir){
    const found=(dir>0?line.contacts:[...line.contacts].reverse()).find(c=>(c.frame-t)*dir>0);
    seek(found?.frame??(dir>0?frames:0));
  }
  $('#prev').onclick=()=>jump(-1);$('#next').onclick=()=>jump(1);
  $('#play').onclick=()=>{
    if(live && (room.s.cleared.length||room.s.bodies[0].ko)){seek(0);active=false;}
    if(!live && t>=frames)seek(0);
    active=!active; last=null;dirty=true;
  };
  $('#speed').onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;$('#speed').textContent=speed+'×';};
  $('#take').onclick=()=>{
    if(live){choose(study,choice,mode);return;}
    if(t>=frames||room.s.bodies[0].ko||room.s.cleared.length)seek(0);
    live=true;active=true;last=null;acc=0;dirty=true;
    HELD.clear();LATCH.clear();scrub.disabled=true;
    $('#take').textContent='Return to recording';
    $('.goal').textContent='You have control. Clear the street. Double-tap a direction to dash. Press J and K together to escape a hold at a health cost.';
  };
  root.addEventListener('click',e=>e.target.closest('button')?.blur());
  addEventListener('keydown',e=>{
    if(live || e.target===select)return;
    if(e.code==='ArrowRight'||e.code==='ArrowLeft')seek(Math.max(0,Math.min(frames,t+(e.code==='ArrowRight'?1:-1))));
  });
  // Draw feedback at the contact solved by the engine. A double hit has two distinct targets.
  const tip=document.createElement('div');
  tip.className='hero-tip';tip.textContent='P1';wrap.append(tip);
  const spots=names.map(()=>{const el=document.createElement('div');el.className='point';wrap.append(el);return el;});
  function mark(el,x,z,y){
    const [u,v]=project(x,z+DR(x)*1000,y+FL(x)*1000);
    el.style.left=(u*100)+'%';el.style.top=(v*100)+'%';
  }
  function locate(){
    camera.updateMatrixWorld();
    const p=room.s.bodies[0];
    mark(tip,p.x,p.z,p.y+room.ctx.fighters[0].body.height+210);
    const hits=room.s.events.filter(e=>['counter','hit','throw'].includes(e.t));
    spots.forEach((el,i)=>{
      const h=hits[i];el.hidden=!h;
      if(h){mark(el,h.x,h.z,h.y);el.style.borderColor=colors[h.d%colors.length];}
    });
  }
  function report(){
    if(challengers){
      const plan=room.ctx.streetPlan, o=room.mind.order;
      const ready=Object.entries(o?.orders||{}).filter(([id,r])=>r.permit&&!room.s.bodies[id].ko).map(([id])=>names[id]);
      const pattern=Object.values(o?.orders||{})[0]?.pattern || plan?.group.plan[0].pattern;
      orders.textContent=room.s.cleared.length?'STREET CLEAR':!plan?'B01  /  STREET CROWD':
        (o?.switched?'RESPONSE  /  ':'FORMATION  /  ')+pattern.toUpperCase()+
        '\nMay approach  '+(ready.join(' + ')||'—');
    }
    scrub.value=Math.min(t,frames);
    $('output').textContent='F '+String(t).padStart(3,'0')+' · '+(t/60).toFixed(2)+' s';
    $('#play').textContent=active?'Pause':live?(room.s.cleared.length||room.s.bodies[0].ko?'Restart':'Resume'):t>=frames?'Replay':'Play';
    $('#impact').disabled=$('#prev').disabled=$('#next').disabled=live;
    bars.forEach(({hp,fill},i)=>{
      const h=Math.max(0,room.s.bodies[i].hp);hp.textContent=h+' / '+hp0[i];fill.style.width=(100*h/hp0[i])+'%';
    });
    const hits=live?[]:line.contacts.filter(c=>c.frame===t);
    const msg=hits.map(c=>names[c.from]+' → '+names[c.to]+(c.damage==null?' · throw':' −'+c.damage+' HP')).join('   /   ');
    const b=contactButtons(line.inputs[t-1]??5);
    $('#keys').textContent=live?'Live':[(b.x<0?'A':b.x?'D':''),(b.z<0?'S':b.z?'W':''),b.a?'K':'',b.h?'I':'',b.j?'J':'',b.s?'L':''].filter(Boolean).join(' + ')||'Neutral';
    const verified=!live && t===frames ? (brawlHash(room.s)===line.hash?'Recording verified':'Replay mismatch') : '';
    $('#event').textContent=[msg,verified].filter(Boolean).join(' · ')||(live?'Fight through the crowd':'Use Hit › to inspect the next contact');
    if(live){
      const end=room.s.bodies[0].ko?'Knocked out':room.s.cleared.length?'Street clear':'Live';
      $('.result').textContent=end+' · '+(hp0[0]-Math.max(0,room.s.bodies[0].hp))+' HP lost';
      if(end!=='Live')active=false;
    }
  }
  stepContacts=ms=>{
    if(last===null)last=ms;
    if(active){
      acc+=Math.min(100,Math.max(0,ms-last))*speed*.06;
      while(acc>=1 && active){
        if(live){
          advance({x:+kbRead('KeyD')-kbRead('KeyA'),z:+kbRead('KeyW')-kbRead('KeyS'),a:kbRead('KeyK'),h:kbRead('KeyI'),j:kbRead('KeyJ'),s:kbRead('KeyL')});
          LATCH.clear();
          if(room.s.cleared.length||room.s.bodies[0].ko)active=false;
        }else{
          advance(contactButtons(line.inputs[t]));
          if(t>=frames)active=false;
        }
        dirty=true;acc--;
      }
    }
    last=ms;
    if(dirty){report();dirty=false;}
    draw();locate();
  };
  choose(studies[0],studies[0].fighter,'play');
  window.dispatchEvent(new Event('resize'));
}
