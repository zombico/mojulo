import { gameStage } from '../playscape/ui/game-interface.js';

// The result and the moving view have exclusive ownership of the controls.
// The coach owns the plan. The review receives only a frozen heat and a frame reader.
export function reviewStage() {
  const b = bind => ({bind});
  const region = (at,...children) => ({use:'region',props:{at},children});
  const text = (path,role) => ({use:'text',props:{value:b(path),role}});
  const button = (path,emit) => ({use:'button',props:{label:b(path)},on:{accept:emit==='results'?[{back:true},{emit}]:{emit}}});
  const spec = {
    languages:{
      en:{rank:'Place',players:'Lane',score:'Mark'},
      fr:{rank:'Rang',players:'Couloir',score:'Résultat',select:'Choisir',back:'Retour'}
    },
    screens:{
      results:{use:'table-results',props:{outcome:b('headline'),why:b('event'),places:b('places'),items:b('items')}},
      tape:{use:'screen',props:{layer:'overlay',place:'full',legend:'none'},on:{back:[{back:true},{emit:'results'}]},children:[
        region('top-left',text('discipline','heading')),
        region('top-right',text('clock','heading')),
        region('bottom',{use:'stack',props:{gap:'tight',align:'center'},children:[
          text('stamp','label'),
          {use:'stack',props:{dir:'row',fit:'wrap',gap:'tight'},children:[button('play','toggle'),button('step','step'),button('return','results')]}
        ]})
      ]}
    }
  };
  return gameStage(spec,{from:'modern',tokens:{panel:'#12272e',ink:'#f3f6ed',line:'#4e8489',accent:'#d6fb58',accent2:'#83e1df'},focus:'bracket',
    transition:'fade',scale:'compact',sides:['#d6fb58','#ffab71','#83e1df','#a9baff','#fe96ce','#ffffff','#f4d58a','#bdb6fa']});
}

export function mountReview(mount,button,canvas,root) {
  const model={},main=document.querySelector('main'),layer=root.parentElement;
  let stage,rt;
  let info,fr=false,at=0,playing=false,raf,zoom=false,speed=1,stopAt=0;
  const say=(en,french)=>fr?french:en;
  const row=(label,emit)=>({label,then:{emit}});
  function results() {
    pause();
    const {heat,event,decision,kind}=info;
    const first=heat.placings.filter(p=>p.place===1);
    const lanes=first.map(p=>p.lane).join(' + ');
    const jump=event==='longJump';
    model.headline=!first.length?say('No valid mark','Aucun résultat'):
      first.length>1?say('Tie','Égalité')+' · '+lanes:say('Lane '+lanes+' wins','Couloir '+lanes+' gagne');
    const split=heat.placings[1]?.value;
    const margin=first.length===1 && split!=null ? '  /  '+Math.round(Math.abs(split-first[0].value)*1000)+(jump?' mm':' ms'):'';
    model.discipline={sprint:'100 m',hurdles:say('110 m hurdles','110 m haies'),longJump:say('Long jump','Saut en longueur')}[event];
    model.event=model.discipline+margin;
    model.places=heat.placings.map(p=>({id:String(p.lane),place:p.place??'—',name:String(p.lane),side:p.lane-1,
      score:p.dq?say('DQ','DSQ'):p.value===null?'—':p.value.toFixed(3).replace('.',fr?',':'.')+(jump?' m':' s')}));
    const moment=({'false-start':say('False start','Faux départ'),takeoff:say('Takeoff','Appel'),clip:say('Contact','Contact')})[kind] || say('Finish','Arrivée');
    model.items=[row(moment+'  ·  ⅛×','moment'),row(say('Full replay','Revoir en entier'),'full'),
      row(say('Français','English'),'language'),row(say('Back to coach','Retour au réglage'),'leave')];
    at=decision;zoom=false;
    info.draw(canvas,at,zoom,fr);
    if(rt.state().screen!=='results') rt.open('results');
    root.lang=fr?'fr':'en';
    rt.language(fr?'fr':'en');
    rt.tick();stage.paint();
  }
  function paint() {
    const {heat}=info;
    info.draw(canvas,at,zoom,fr);
    model.stamp=(playing?(speed===1?'1×':'⅛×'):say('Paused','Pause'))+'   /   '+say('Frame ','Image ')+at+' · '+heat.frames;
    model.clock=at<heat.gun?say('Set','En place'):((at-heat.gun)/60).toFixed(3).replace('.',fr?',':'.')+' s';
    model.play=playing?'Pause':at===stopAt?say('Replay','Revoir'):say('Play','Lire');
    model.step=say('Step','Avancer');model.return=say('Results','Résultats');
    rt.tick();stage.paint();
  }
  function pause() { cancelAnimationFrame(raf);playing=false; }
  function start() {
    const from=at,zero=performance.now();
    playing=true;
    function tick(now) {
      const prior=at;
      at=Math.min(stopAt,from+Math.floor(Math.max(0,now-zero)*.06*speed));
      if(at>=stopAt) pause();
      if(at!==prior || now===zero || !playing) paint();
      if(playing) raf=requestAnimationFrame(tick);
    }
    tick(zero);
  }
  function replay(short) {
    pause();
    speed=short?1/8:1;
    zoom=short && info.kind==='finish';
    at=short?Math.max(0,info.decision-(zoom?14:25)):0;
    stopAt=short?Math.min(info.heat.frames,info.decision+(zoom?3:12)):info.heat.frames;
    paint();
    rt.open('tape');
    rt.focusAt(0);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) start();
  }
  function act(e) {
    if(e.emit==='mana:closed'){
      pause();stage.sleep();layer.hidden=true; main.inert=false; document.body.classList.remove('reviewing');
      info=null;button.focus({preventScroll:true});return;
    }
    if(e.emit==='leave')return rt.close();
    if(e.emit==='language'){fr=!fr;return results();}
    if(e.emit==='moment'||e.emit==='full')return replay(e.emit==='moment');
    if(e.emit==='results')return results();
    if(e.emit==='step'){pause();at=Math.min(info.heat.frames,at+1);stopAt=Math.max(stopAt,at);return paint();}
    if(e.emit==='toggle'){
      if(playing){pause();paint();}
      else if(at>=stopAt)replay(speed!==1);
      else start();
    }
  }
  addEventListener('resize',()=>{if(info)info.draw(canvas,at,zoom,fr);});
  return data=>{
    info=data;main.inert=true;layer.hidden=false;document.body.classList.add('reviewing');
    stage ??= mount(root,model,act,true);
    rt=stage.rt;
    stage.wake();
    root.focus({preventScroll:true});
    results();rt.focusAt(0);stage.paint();
  };
}
