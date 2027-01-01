// Presentation reads the reaction clock from the duel. No wall-clock hit logic.
const signal=$('counter');
const opening=mesh(guard.root,new T.RingGeometry(.49,.535,64),new T.MeshBasicMaterial({
 color:0x7effe2,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
}),0,.046,0);
opening.rotation.x=-pi/2;
const light=glow(guard.root,0,.23,0,0x39e9cf,1.6,.41);
let blockUntil=0;
function clearCounter(){
 blockUntil=0;
 opening.visible=light.visible=false;
 signal.hidden=true;
 document.body.classList.toggle('iron',!!game.read().phase);
}
function counterEvent(last,s){
 if(!s.phase)return;
 if(s.blocked>last.blocked){
  blockUntil=s.frame+9;emit(game.world.byId.foe);fx('hit');
 }
 if(s.evades>last.evades){
  blockUntil=0;fx('swing');notify('Clean dodge');
 }
}
function paintCounter(s){
 const fighting=mode==='fight' && !!s.phase;
 const vulnerable=fighting && s.phase==='open';
 opening.visible=light.visible=vulnerable;
 signal.hidden=!fighting;
 if(!s.phase)return;
 if(mode==='ready')$('eyebrow').textContent='Roll, then strike';
 if(mode==='loss')$('eyebrow').textContent='Roll on gold  ·  Strike on green';
 if(!fighting)return;
 const foe=game.world.byId.foe;
 // A roll takes four input updates to become protective. Hide the cue
 // once fewer than three whole ticks remain before the contact tick.
 const lead=foe.swingT==null?0:(foe.strikeParams.from-foe.swingT)*foe.swingDur*60;
 const warning=s.phase==='windup' && !s.rolling && lead>=3-1e-6;
 const key=vulnerable?'open':warning?'windup':s.frame<blockUntil?'block':'guard';
 const label=vulnerable?'Counter  ·  Hold strike':warning?'Roll now':s.rolling?'Rolling':key==='block'?'Blocked':'Guard raised';
 signal.dataset.signal=key;
 signal.firstChild.textContent=label;
 const fraction=vulnerable?s.remaining/s.duration:warning?(lead-2)/(foe.swingDur*60*foe.strikeParams.from-2):0;
 signal.lastChild.style.transform='scaleX('+clamp(fraction,0,1)+')';
 if(time>toastEnd)$('toast').textContent=s.frame<blockUntil?'Blocked':'';
}
