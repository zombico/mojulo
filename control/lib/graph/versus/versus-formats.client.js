// Opt-in standalone match composer in the native World arena.
{
  const {axes,presets,builds,limbs} = AV.formats;
  const panel = document.createElement('main');
  panel.id='format-room';
  panel.innerHTML=`<style>
  body:has(#format-room){--yellow:#ffda50;--light:#f6f3ee;--line:#39373e;background:#111115;color:var(--light);min-height:100dvh;justify-content:center}
  #format-room{width:min(1440px,97vw);font:15px/1.45 system-ui,sans-serif;padding:14px 0}
  #format-room *{box-sizing:border-box}
  #format-room header,#format-room nav,#format-room footer,#format-room .seatrow,#format-room .twins{display:flex;align-items:center;gap:8px}
  #format-room header{justify-content:space-between;margin:0 0 13px}
  #format-room h1{font:italic 1000 clamp(22px,3vw,38px)/1 system-ui;letter-spacing:-.055em;text-transform:uppercase;margin:0}
  #format-room small,#format-room label,#format-room output{font:bold 11px/1.4 monospace;letter-spacing:.09em;color:#bdbac7;text-transform:uppercase}
  #format-room header small,#format-room output{color:var(--yellow)}
  #format-room button,#format-room select{font:650 14px system-ui;color:inherit;border:1px solid var(--line);background:#29282f;border-radius:3px;cursor:pointer;padding:10px;min-width:0}
  #format-room button:hover,#format-room select:hover{border-color:var(--yellow)}
  #format-room button:disabled,#format-room select:disabled{cursor:default;opacity:.65}
  #format-room button[aria-pressed=true],#format-room .start{background:var(--yellow);color:#131217;border-color:var(--yellow)}
  #format-room nav{gap:4px;margin-bottom:8px}
  #format-room nav button{flex:1;white-space:nowrap;text-align:left}
  #format-room nav button span{font:600 11px monospace;opacity:.64;margin-right:10px}
  #format-room .layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(254px,24%);gap:8px}
  #format-room #wrap{width:100%;height:auto;aspect-ratio:1.8;align-self:center}
  #format-room #wrap:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:linear-gradient(#0c0a19b8,transparent 110px)}
  #format-room aside{display:flex;flex-direction:column;background:#1e1d23;padding:16px;gap:12px;border-top:3px solid var(--yellow)}
  #format-room aside .name{font-weight:850;font-size:21px;line-height:1.1}
  #format-room .twins>*{flex:1}
  #format-room label{display:flex;flex-direction:column;gap:5px}
  #format-room label select{color:var(--light);max-width:100%;padding:8px}
  #format-room .seatrow{background:#1e1d23;padding:11px 14px}
  #format-room .seatrow select{flex:1}
  #format-room #tip{margin:0;font-size:14px;line-height:1.5}
  #format-room aside .actions{margin-top:auto;display:flex;gap:6px}
  #format-room aside .actions>*{flex:1}
  #format-room footer{border-top:1px solid var(--line);padding:12px 1px;justify-content:space-between;color:#ceccd4;font-size:13px}
  #format-room footer button{white-space:nowrap;font-size:12px}
  #format-room [hidden]{display:none!important}
  #format-room #objective{font-size:16px;font-weight:700;margin:0}
  #format-room .footnote{font-size:12px;color:#bdbac7;line-height:1.45}
  #format-room #clock{margin-left:auto}
  #format-room .seatrow small{color:var(--yellow)}
  @media(max-width:960px){#format-room nav button span{display:none}#format-room nav button{text-align:center}#format-room nav button,#format-room select{font-size:13px;padding:8px 4px}#format-room .seatrow{padding:7px}#format-room #clock{display:none}}
  @media(max-width:790px){#format-room .layout{display:block}#format-room nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}#format-room aside{gap:8px;padding:12px}#format-room header small{font-size:9px}#format-room header{gap:0}#format-room .seatrow select{max-width:40%}#format-room footer{flex-wrap:wrap}#format-room #wrap{aspect-ratio:1.6}#format-room aside .name{font-size:17px}}
  </style>
  <header><h1></h1><small>Match studio</small></header>
  <nav aria-label="Starting formats"></nav>
  <div class="layout"><section><div class="seatrow"><small>P1</small><select aria-label="Player one"></select><small>VS</small><select aria-label="Opponent"></select><small id="clock">First to 2 · 45 s</small></div></section>
  <aside><output></output><div class="name"></div><p id="objective"></p>
  <div class="twins" id="pair1"></div><div class="twins" id="pair2"></div>
  <p id="tip"></p><div class="footnote">Knockouts still win. At time, the higher health percentage wins.</div>
  <div class="actions"><button id="play-format" class="start">Fight CPU</button><button id="watch-format">Watch CPU</button></div></aside></div>
  <footer><div id="legend"></div><div><input id="open-json" type="file" accept=".json" hidden><button id="open-format">Open rules</button> <button id="save-format">Save rules ↓</button></div></footer>`;
  wrap.before(panel);
  const $=s=>panel.querySelector(s);
  $('section').prepend(wrap);
  $('h1').textContent=document.title;
  const picks=[...panel.querySelectorAll('.seatrow select')], selectors={};
  const choice = {};
  let live=false, current, mode='cpu';
  function choose(id){
    for(const key of Object.keys(axes))selectors[key].value=presets[id][key];
    preview();
  }
  const buttons=Object.entries(presets).map(([id,p],ix)=>{
    const b=document.createElement('button');
    const label=document.createElement('span');
    label.textContent=String(ix+1).padStart(2,'0');
    b.append(label,p.name);
    b.onclick=()=>choose(id);
    $('nav').append(b);
    return {b,p};
  });
  for(const [ix,[key,values]] of Object.entries(axes).entries()){
    const label=document.createElement('label'),sel=document.createElement('select');
    label.textContent=key;
    for(const [value,[text]] of Object.entries(values))sel.add(new Option(text,value));
    sel.name=key;sel.onchange=preview;selectors[key]=sel;
    label.append(sel);$(ix<2?'#pair1':'#pair2').append(label);
  }
  picks.forEach((s,i)=>{
    ROSTER.forEach((r,k)=>s.add(new Option(r.name,k)));
    s.selectedIndex=i;
    s.onchange=()=>{if(s.value===picks[1-i].value)picks[1-i].selectedIndex=(s.selectedIndex+1)%ROSTER.length;preview();};
  });
  function configure(running){
    live=running;
    for(const el of panel.querySelectorAll('select,nav button'))el.disabled=live;
    $('#open-format').disabled=live;
    $('#play-format').textContent=live?'Edit rules':'Fight CPU';
    $('#watch-format').textContent=live?'Restart':'Watch CPU';
    const a=picks.map(s=>s.selectedIndex), pair=a.map(i=>ROSTER[i]);
    if(phase==='moves')LAB?.rt.close();
    RT.held.clear();RT.latch.clear();
    if(FX)for(let k=0;k<120;k++)FX.tick();
    const params={...defaults(),names:pair.map(r=>r.name),characters:pair.map(r=>r.character),
      colors:pair.map(r=>r.color),fighters:a.map(i=>choice.attacks==='limbs'?limbs[i]:ROSTER[i].recipe),
      rules:current.rules,mode:live?mode:'versus',cpu:'regular'};
    begin(params);
    cam.x=0;cam.lift=0;cam.dist=NEAR?3.6:4.6;
    fightAcc=0;fightLast=null;
    if(!live){
      match.s.rules.intro=1;
      stepMatch(match,[{x:0,y:0,b:0},{x:0,y:0,b:0}]);
      match.banner=null;
    }
    $('output').textContent=live?(mode==='watch'?'CPU vs CPU':'Player 1 vs CPU'):'Compose a bout';
    $('#legend').textContent=(live&&mode==='cpu'?'J to join  ·  ':'')+'WASD move  ·  '+(choice.attacks==='limbs'?'J K hands  ·  L U feet':'J K L strikes  ·  U special')+
      '  ·  I throw  ·  Enter pause'+(choice.defense==='pressure'?'  ·  U + I burst':'')+(choice.attacks==='chains'?'  ·  J + K + L reset with meter':'');
  }
  function preview(){
    for(const [key,el] of Object.entries(selectors))choice[key]=el.value;
    const matches=p=>Object.keys(choice).every(k=>p[k]===choice[k]);
    current=builds.find(b=>matches(b.choices));
    const preset=buttons.find(({p})=>matches(p));
    buttons.forEach(rec=>rec.b.setAttribute('aria-pressed',rec===preset));
    $('.name').textContent=preset?preset.p.name:'Custom bout';
    $('#objective').textContent=axes.finish[choice.finish][1];
    $('#tip').textContent=['attacks','motion','defense'].map(k=>axes[k][choice[k]][1]).join(' ');
    configure(false);
  }
  $('#play-format').onclick=()=>{if(!live)mode='cpu';configure(!live);};
  $('#watch-format').onclick=()=>{if(!live)mode='watch';configure(true);};
  $('#open-format').onclick=()=>$('#open-json').click();
  $('#open-json').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file||live)return;
    try {
      if(file.size>16000)throw Error();
      const {format,fighters}=JSON.parse(await file.text());
      // Rebuild from the known vocabulary. Never run input or trust a supplied rules block.
      if(live)return;
      if(!Array.isArray(fighters)||fighters.length!==2||fighters[0]===fighters[1])throw Error();
      const indices=fighters.map(id=>ROSTER.findIndex(r=>r.id===id));
      const item=builds.find(b=>Object.keys(axes).every(k=>b.choices[k]===format[k]) &&
        b.rules.rounds===format.rounds && b.rules.timer===format.timer);
      if(indices.includes(-1)||!item)throw Error();
      picks.forEach((s,i)=>s.selectedIndex=indices[i]);
      for(const [k,value] of Object.entries(item.choices))selectors[k].value=value;
      preview();
    }catch{
      $('output').textContent='Use a saved file from this roster';
    }
  };
  $('#save-format').onclick=()=>{
    const data={format:{...choice,rounds:current.rules.rounds,timer:current.rules.timer},rules:current.rules,
      fighters:picks.map(s=>ROSTER[s.selectedIndex].id)};
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='bout-'+choice.finish+'-'+choice.attacks+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  panel.addEventListener('click',e=>e.target.closest('button')?.blur());
  panel.addEventListener('keydown',e=>{if(e.target.closest('select,button'))e.stopPropagation();});
  window.dispatchEvent(new Event('resize'));
  choose('ring');
  stepFight=ms=>{
    if(live){stepArenaFight(ms);return;}
    match.t=Math.floor(ms*.06);tickPoses(match);draw();
  };
}
