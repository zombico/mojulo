// Select the most consequential calls first, then cut them in game order.
// Multiple calls on the same play (point/game/set, beam/shatter) share a shot.
export function selectClips(candidates,limit=4){
  const clips=[];
  const ranked=[...candidates].sort((a,b)=>b.rank-a.rank||a.at-b.at);
  for(const diverse of [true,false])for(const c of ranked){
    if(diverse&&c.kind&&clips.some(p=>p.kind===c.kind))continue;
    if(clips.length>=limit)break;
    if(clips.every(p=>c.out<=p.start||p.out<=c.start))clips.push(c);
  }
  return clips.sort((a,b)=>a.at-b.at);
}

export function ballHighlights(calls,names){
  const clips=[];
  let hits=0;
  for(const c of calls){
    if(c.kind==='hit'){hits++;continue}
    const rally=hits;
    if(c.kind==='point')hits=0;
    const rank={goal:90,save:60,foul:25,kick:10,point:20+Math.min(35,rally),game:45,set:70}[c.kind];
    if(!rank||c.kind==='kick'&&c.speed<25)continue;
    const at=c.f/60;
    const title={goal:'Goal',save:'Save',foul:'Foul',kick:'Strike',point:'Point',game:'Game',set:'Set'}[c.kind];
    const side=names[{a:0,b:1}[c.side]];
    clips.push({at,start:Math.max(0,at-(c.kind==='kick'?1:3)),out:at+(c.kind==='kick'?1.4:1.2),
      rank,title:side?title+' · '+side:title,frame:c.f,kind:c.kind});
  }
  const end=calls.find(c=>c.kind==='over');
  if(end){
    const at=end.f/60,final=clips.findLast(c=>c.frame===end.f);
    const side=names[{a:0,b:1}[end.winner]];
    if(final){final.rank=110;final.title=side?'Match · '+side:'Match point'}
    else clips.push({at,start:Math.max(0,at-2),out:at+1.5,rank:80,title:side?'Full time · '+side:'Full time · Draw',kind:'over',frame:end.f});
  }
  return selectClips(clips);
}

export function meetHighlights(tape){
  const {gun,finish,jump,calls}=tape;
  const clips=[{start:Math.max(0,gun-.65),at:gun,out:gun+1.5,rank:30,title:jump?'Runway':'Start'}];
  if(jump){
    for(const c of calls.filter(c=>c.kind==='mark'&&!c.foul)){
      const best=c===tape.mark,at=(c.f-1)/60;
      clips.push({at,start:Math.max(0,at-2.35),out:at+(best?1.4:.65),rank:best?100:35+c.value,
        title:best?'Best jump':'Attempt '+c.attempt,highlight:best});
    }
    // Finish the edit with the winning attempt, even if it came first.
    const selected=selectClips(clips,3);
    return selected.filter(c=>!c.highlight).concat(selected.filter(c=>c.highlight));
  }
  const hops=calls.filter(c=>c.kind==='hop'||c.kind==='clip');
  const middle=hops.find(c=>c.kind==='clip')||hops[Math.floor(hops.length/2)];
  const at=middle?middle.f/60:(gun+finish)/2;
  clips.push({at,start:at-1,out:at+1.1,rank:20,title:middle?'Hurdles':'Mid-race'});
  clips.push({at:finish,start:Math.max(0,finish-2.4),out:tape.duration,rank:100,title:'Finish',highlight:true});
  return selectClips(clips);
}
