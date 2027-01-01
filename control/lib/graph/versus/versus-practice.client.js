// Optional practice desk inside the World fight channel. Live play hands the clock back
// to stepArenaFight. Recorded lines use the same begin, stepMatch, effects and draw.
{
  const deck = AV.exchanges;
  // A lane ends in open space on an outdoor level. Paint the actual limits on
  // the floor, in the lane frame, so a retreat has a visible stopping point.
  if (!AV.set) {
    const mark=(x,y,z,w,d,h,color)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),new THREE.MeshBasicMaterial({color}));
      mesh.position.set(x,y,z);STAGE.add(mesh);
    };
    for(const side of [-1,1]){
      const edge=side*LANE.half;
      mark(edge,0,.005,.085,2.55,.008,0x282335);
      mark(edge-side*.085,0,.006,.04,2.55,.008,0xe09830);
      mark(edge,1.2,.62,.12,.12,1.24,0x272538);
      for(const z of [.22,.98,1.12])mark(edge,1.2,z,.125,.125,.066,0xffb630);
    }
  }
  const desk = document.createElement('section');
  desk.id = 'exchange-desk';
  desk.innerHTML = `<style>
  body:has(#exchange-desk){background:#141319;color:#f6f1ea;min-height:100dvh;justify-content:center;--gold:#ffd23a}
  body:has(#exchange-desk) #wrap,#exchange-desk{width:min(100vw,1320px,calc((100dvh - 162px)*1.9));min-width:min(100vw,620px)}
  body:has(#exchange-desk) #wrap{height:auto;aspect-ratio:1.9;flex:none}
  body:has(#exchange-desk) #wrap::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:linear-gradient(#0b1020b5,transparent 112px)}
  #exchange-desk{box-sizing:border-box;font:14px system-ui,sans-serif;padding:13px 18px 16px;background:#201e25;border-top:3px solid var(--gold)}
  #exchange-desk header,#exchange-desk footer,#exchange-desk nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #exchange-desk footer{margin-top:10px}
  #exchange-desk strong{font:bold italic 17px system-ui;letter-spacing:-.5px;text-transform:uppercase;color:var(--gold);margin-right:auto}
  #exchange-desk button,#exchange-desk select{cursor:pointer;background:#312e37;border:1px solid #524d56;border-radius:3px;padding:7px 11px;color:white;font:600 14px system-ui}
  #exchange-desk button:hover,#exchange-desk select:hover{border-color:var(--gold)}
  #exchange-desk button[aria-pressed=true],#exchange-desk .go{background:var(--gold);color:#1d1817;border-color:var(--gold)}
  #exchange-desk input{min-width:100px;flex:1;accent-color:var(--gold)}
  #exchange-desk output{font:600 13px monospace;color:#ede6de;min-width:99px}
  #exchange-desk [hidden]{display:none}
  #exchange-desk p{margin:9px 0 0;color:#ddd5cc}
  @media(max-width:850px){#exchange-desk{padding:9px}#exchange-desk button,#exchange-desk select{font-size:12px;padding:6px}#exchange-desk strong{font-size:14px}#exchange-desk p{font-size:12px}}
  </style>
  <header><strong></strong><select aria-label="Opening"></select><nav><button></button><button></button></nav><button class="go" id="live">Fight CPU</button></header>
  <footer><button id="again">Replay</button><button id="speed">¼ speed</button><input aria-label="Frame" type="range" min="0"><output></output><button id="contact">Contact</button><button id="regions">Boxes</button></footer>
  <p></p>`;
  wrap.after(desk);
  const find = s => desk.querySelector(s), sel = find('select'), seek = find('input'), buttons = [...desk.querySelectorAll('nav button')];
  find('strong').textContent = document.title;
  deck.forEach((d,i) => sel.add(new Option(d.title,i)));
  let choice = 0, frame = 0, playing = false, live = false, dt = 0, prev = null, rate = 0.25;
  const drill = () => deck[sel.selectedIndex], line = () => drill().lines[choice];
  const contact = () => line().events.find(e => e[3]>0)?.[0] ?? drill().lines[1-choice].events.find(e => e[3]>0)?.[0] ?? line().frames;
  const rest = {x:0,y:0,b:0};
  function rewind() {
    const picks = drill().seats.map(i => ROSTER[i]);
    RT.held.clear(); RT.latch.clear();
    if (phase === 'moves') LAB?.rt.close();
    if (FX) for(let i=0;i<120;i++) FX.tick();
    begin({...defaults(), fighters:picks.map(r=>r.recipe), names:picks.map(r=>r.name),
      colors:picks.map(r=>r.color), characters:picks.map(r=>r.character), mode:live?'cpu':'versus'});
    frame=0; dt=0; prev=null; fightAcc=0; fightLast=null;
    cam.x=0; cam.dist=NEAR?3.6:4.6; cam.lift=0;
    if(live)return;
    match.s.rules.intro=1;
    match.s=stepVersus(match.s,[rest,rest],match.ctx);
    match.s.p.forEach((p,i)=>{p.x=line().start[i];});
    tickPoses(match);
    // Settle the normal tracking camera at the opening, including at a wall.
    for(let i=0;i<70;i++) frameCamera();
  }
  function advance() {
    stepMatch(match,line().pads.map(p=>p[frame]??rest));
    if(FX){
      for(const e of match.s.events) FX.onEvent(e,match,e.t==='ko'&&match.s.p[e.p]?[match.s.p[e.p].x,1100]:null);
      FX.tick();
    }
    frame++;
    if(frame>=line().frames)playing=false;
  }
  function report(){
    const d=drill(), l=line();
    sel.disabled=live;
    find('nav').hidden=find('footer').hidden=live;
    find('#live').textContent=live?'Return to practice':'Fight CPU';
    if(live){
      find('p').textContent='You start on the left. Press J to join. Move with WASD, strike with J / K / L, use U for special and I to throw. Enter pauses.';
      return;
    }
    buttons.forEach((b,i)=>{b.textContent=d.labels[i];b.setAttribute('aria-pressed',i===choice);});
    seek.max=l.frames; seek.value=frame;
    find('output').textContent='F '+frame+' / '+l.frames;
    find('#again').textContent=playing?'Pause':'Replay';
    const dealt=match.ctx.fighters[1].hp-match.s.p[1].hp, taken=match.ctx.fighters[0].hp-match.s.p[0].hp;
    const gap=Math.abs(match.s.p[0].x-match.s.p[1].x);
    const verified=frame===l.frames ? (versusHash(match.s)===l.hash&&dealt===l.damage[0]&&taken===l.damage[1]?'  ·  Replay verified':'  ·  Replay mismatch') : '';
    find('p').textContent='Start '+(l.start[1]-l.start[0])+' mm   ·   '+match.names[0]+'   ·   '+dealt+' dealt   /   '+taken+' taken   ·   '+gap+' mm apart'+verified;
  }
  function jump(t) {
    playing=false;
    rewind();
    const mute=RT.muted; RT.muted=true;
    while(frame<Math.min(t,line().frames)){ advance();frameCamera(); }
    RT.muted=mute;
    report();
  }
  function refresh(){jump(Math.max(0,contact()-1));}
  sel.onchange=()=>{choice=0;refresh();};
  buttons.forEach((b,i)=>b.onclick=()=>{choice=i;refresh();});
  seek.oninput=()=>jump(+seek.value);
  find('#contact').onclick=()=>jump(contact());
  find('#again').onclick=()=>{
    if(playing){playing=false;find('#again').textContent='Resume';return;}
    if(find('#again').textContent!=='Resume')rewind();
    playing=true;prev=null;report();
  };
  find('#speed').onclick=e=>{rate=rate===1 ? .25 : 1;e.currentTarget.textContent=rate===1?'1× speed':'¼ speed';};
  find('#regions').onclick=e=>{RT.showBoxes=!RT.showBoxes;e.currentTarget.setAttribute('aria-pressed',RT.showBoxes);};
  find('#live').onclick=()=>{
    live=!live;playing=false;RT.showBoxes=false;find('#regions').setAttribute('aria-pressed',false);
    if(live){rewind();report();}else refresh();
  };
  desk.addEventListener('click',e=>{if(e.target.tagName==='BUTTON')e.target.blur();});
  desk.addEventListener('keydown',e=>e.stopPropagation());
  window.addEventListener('keydown',e=>{if(e.code==='KeyB')find('#regions').setAttribute('aria-pressed',RT.showBoxes);});
  window.dispatchEvent(new Event('resize'));
  refresh();
  stepFight=ms=>{
    if(live){stepArenaFight(ms);return;}
    if(playing){
      dt+=prev===null?0:Math.max(0,Math.min(100,ms-prev))*rate*.06;
      prev=ms;
      while(dt>=1&&playing){advance();dt--;}
      report();
    }
    draw();
  };
}
