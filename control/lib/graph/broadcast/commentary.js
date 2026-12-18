// One timed call drives captions, the public address feed, the lens and the stands.
// 'at' is a source time in seconds. A paused or repeated frame is the same call.
const lines={
  gun:"They're off!",hop:"Over the hurdles!",clip:"Clipped the hurdle!",
  set:"Set.",takeoff:"Up in the air!",mark:"A clean landing.",foul:"Foul!",offside:"Offside!",
  kick:"A powerful strike!",save:"What a save!",fault:"Fault.",draw:"A draw.",
  attack:"A capture!",promote:"Promotion!",check:"Check!",mate:"Checkmate!",
  end:"Game over.",tie:"Dead heat!",mid:"Down the straight!",
};
const named={
  finish:n=>n+' wins it!',best:n=>n+' takes the long jump!',
  goal:n=>'Goal for '+n+'!',point:n=>'Point to '+n+'.',game:n=>'Game to '+n+'.',
  unit:n=>n+' takes the set!',over:n=>n+' wins the match!',
};
export function voiceLines(names){
  return [...new Set([...Object.values(lines),...names.flatMap(n=>Object.values(named).map(say=>say(n)))])];
}
const weight={offside:.46,foul:.42,finish:1,best:1,goal:1,over:1,draw:.6,mate:1,end:.9,unit:.9,game:.8,
  point:.64,save:.8,mark:.76,takeoff:.35,attack:.65,check:.82,promote:.92,gun:.54,hop:.28,mid:.18,tie:1};
function cue(kind,at,name,detail='',side=0){
  const text=lines[kind]||named[kind]?.(name);
  if(!text)return null;
  return {kind,at,text,detail,side,energy:weight[kind]??.2,key:kind+'@'+at};
}

export function trackCalls(tape,names,highlight=false){
  const runner=id=>names[tape.frames[0].r.findIndex(r=>r.id===id)]||'The leader';
  const calls=tape.calls,first=kind=>calls.find(c=>c.kind===kind);
  const out=[];
  if(first('set'))out.push(cue('set',first('set').f/60));
  out.push(cue('gun',tape.gun));
  if(tape.jump){
    if(highlight){
      out.push(cue('takeoff',tape.launch),cue('best',tape.finish,runner(tape.winner),tape.mark.value.toFixed(3)+' m'));
    }else{
      for(const attempt of new Set(calls.filter(c=>c.kind==='mark').map(c=>c.attempt))){
        const group=calls.filter(c=>c.kind==='mark'&&c.attempt===attempt);
        const best=group.filter(c=>!c.foul).sort((a,b)=>b.value-a.value)[0];
        const at=group.at(-1).f/60;
        out.push(best?cue('mark',at,null,runner(best.who)+' · '+best.value.toFixed(3)+' m'):cue('foul',at));
      }
      out.push(cue('best',first('over').f/60,runner(tape.winner),tape.mark.value.toFixed(3)+' m'));
    }
  }else{
    const hops=calls.filter(c=>c.kind==='hop');
    const hurdle=first('clip')||hops[Math.floor(hops.length/2)];
    out.push(hurdle?cue(hurdle.kind,hurdle.f/60):cue('mid',(tape.gun+tape.finish)/2));
    const places=tape.frames.at(-1).placings;
    const tied=places.filter(p=>p.place===1).length>1;
    out.push(cue(tied?'tie':'finish',tape.finish,runner(tape.winner),tape.winningTime.toFixed(3)+' s'));
  }
  return out.sort((a,b)=>a.at-b.at);
}

export function matchCall(c,names,at=c.f/60){
  let kind=c.kind;
  if(kind==='kick'&&!(c.speed>=25||c.goalward))return null;
  if(kind==='set')kind='unit';
  if(kind==='foul'&&c.foul==='offside')kind='offside';
  const team=kind==='over'?c.winner:c.side;
  if(kind==='over'&&team==null)kind='draw';
  const side=team==='a'?-1:team==='b'?1:0;
  if(named[kind]&&!side)return null;
  return cue(kind,at,names[side<0?0:1],'',side);
}

export function boardCall(kind,at,move,reason){
  // Attack and destruction are a single capture. The outcome stays private until end.
  if(!['attack','check','promote','end'].includes(kind))return null;
  return cue(kind==='end'&&reason==='mate'?'mate':kind,at,null,move||'');
}

export function onAir(calls,time,start=0){
  let current=null;
  for(let i=calls.length-1;i>=0;i--){
    const c=calls[i];
    if(!c||c.at>time+1e-7)continue;
    if(c.at<start-1e-7||time-c.at>3)break;
    // Prefer the result over a same-frame point or a touch just after a goal.
    if(!current||(c.energy>current.energy&&current.at-c.at<1.1))current=c;
  }
  if(!current)return null;
  const age=Math.max(0,time-current.at);
  return {...current,age,energy:current.energy*Math.exp(-age*1.15),
    punch:current.energy>=.6?Math.sin(Math.PI*Math.min(1,age/.6)):0};
}

// The chapter label is descriptive only once its referee or board beat arrives.
export function revealChapter(clip,call){
  if(!call)return false;
  if(clip.move){
    const trigger={'Final move':'end',Checkmate:'mate',Promotion:'promote',Check:'check',Capture:'attack'};
    return trigger[clip.kind]===call.kind;
  }
  if(clip.frame!=null)return true; // only calls on the selected frame reach the reel
  // A group landing is called when the last lane is down. The highlight timestamp
  // is the best lane's last airborne frame, just before its simulator reset.
  if(call.kind==='mark'||call.kind==='best')return call.at>=clip.at-1e-7;
  return Math.abs(call.at-clip.at)<1e-6;
}
