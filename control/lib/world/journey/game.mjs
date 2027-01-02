// The browser and studio call the same function. The only way to carry a
// discovery or victory is to repeat the controller inputs which earned it.
export function journeyGame(spec,identity,start){
  const {guards,side,power,spacing,health}=spec;
  const route={
    shrine:[2,side==='left'?-3:3], entry:5, rail:1.65,
    stations:guards.map((name,i)=>({name,x:8+i*spacing})), exit:10+(guards.length-1)*spacing
  };
  const limit=12000, tape=[];
  let x=0,y=0,hp=health,found=false,cleared=0,tick=0,duel=null,mode='walk',frame=0;
  const events=[];
  function note(type,name){events.push({type,name,tick,hp,at:[x/20,y/20]})}
  function read(){
    return {mode,tick,position:[x/20,y/20],hp,discovery:found?spec.relic:null,cleared:guards.slice(0,cleared),
      remaining:guards.slice(cleared),duel:duel?.read()??null};
  }
  function step(key){
    if(!'WASDFR.'.includes(key)||key.length!==1)throw Error('Unknown journey control');
    if(mode==='won'||mode==='lost'||tick>=limit)return false;
    if(!duel&&!['W','A','S','D'].includes(key))return false;
    tick++;
    if(tape.at(-1)?.[0]===key)tape.at(-1)[1]++;
    else tape.push([key,1]);
    if(duel){
      const verdict=duel.step({fire:key==='F'&&(frame%12===0||tape.at(-1)[1]===1),roll:key==='R'&&tape.at(-1)[1]===1});
      frame++; hp=duel.read().hp;
      if(verdict==='loss'){mode='lost';note('defeat',guards[cleared])}
      if(verdict==='win'){
        note('defeated',guards[cleared++]);
        duel=null;mode='walk';
      }
      return true;
    }
    const dy=+(key==='D')-+(key==='A'),dx=+(key==='W')-+(key==='S');
    const nx=Math.max(0,x+dx),ny=Math.min(85,Math.max(-85,y+dy));
    if(nx<100||Math.abs(ny)<=route.rail*20){x=nx;y=ny}
    if(!found&&Math.hypot(x/20-route.shrine[0],y/20-route.shrine[1])<.85){
      found=true;note('found',spec.relic);
    }
    if(cleared<guards.length && x>=Math.round((route.stations[cleared].x-1.5)*20)){
      frame=0;mode='fight';
      duel=start({preset:'third-person-sword',distance:1.5,health:hp,enemyHealth:spec.toughness,lock:true,dodge:true});
      const {hero,foe}=duel.world.byId;
      hero.rule.topple=false;
      if(found&&power==='ward')foe.rule.loadout[0].strikeDamage=2;
      if(found&&power==='edge')foe.body.hp=Math.ceil(foe.body.hp/2);
      note('faced',guards[cleared]);
    }else if(x>=(route.exit+3)*20){mode='won';note('arrived',spec.village)}
    return true;
  }
  function apply(inputs,strict=false){
    if(!Array.isArray(inputs)||inputs.length>limit)throw Error('Expected an array of key runs.');
    let cost=0;
    for(const s of inputs){
      if(typeof s!=='string'||!(/^[WASDFR.][1-9][0-9]{0,4}$/).test(s)||(cost+=Number(s.slice(1)))>limit)
        throw Error('Use key runs such as W40, up to 12000 frames per journey.');
      for(let i=0;i<Number(s.slice(1));i++){
        if(!step(s[0])&&strict)throw Error('Recording extends past a playable state.');
      }
    }
    if(!strict&&tick>=limit&&mode!=='won')throw Error('Journey recording full. Shorten the route.');
  }
  const checkpoint=()=>({identity,inputs:tape.map(([key,n])=>key+n)});
  function restore(save){
    if(tick||!save||typeof save!=='object'||save.identity!==identity||
       Object.keys(save).some(k=>!['identity','inputs'].includes(k)))throw Error('Use the recording from this world and these rules.');
    apply(save.inputs,true);
    if(JSON.stringify(save.inputs)!==JSON.stringify(checkpoint().inputs))throw Error('Use the original continuous recording.');
  }
  return {route,events,step,read,apply,checkpoint,restore,duel:()=>duel,limit};
}
