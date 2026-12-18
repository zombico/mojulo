// Build time only. No speculative match is played on the user's live channel.
import {teamContext,newTeam,stepTeam} from '../contest/team-sim.js';
import {matchContext,newMatch,stepMatch} from '../contest/match-sim.js';
import {buildTabletop} from '../tabletop/tabletop-kernel.js';
import {buildTabletopMind} from '../tabletop/tabletop-mind.js';
import {ballHighlights,selectClips} from './highlights.js';

export function exhibitionHighlights(type,cfg){
  if(cfg.players)throw Error('Exhibition highlights require computer seats');
  if(type==='meet')return null; // the viewer already has every track frame
  if(type==='holo')return boardHighlights(cfg);
  if(type!=='pitch'&&type!=='court')throw Error('Unknown exhibition');
  const [context,create,step]=type==='pitch'?[teamContext,newTeam,stepTeam]:[matchContext,newMatch,stepMatch];
  const ctx=context(cfg),state=create(ctx);
  while(!state.over&&state.f<60*60*60*2)step(state,[],ctx);
  if(!state.over)throw Error('Exhibition exceeded two hours');
  return ballHighlights(state.calls,cfg.broadcast.names);
}

function boardHighlights(cfg){
  const T=buildTabletop(),M=buildTabletopMind(T),K=T.compile(cfg.L,cfg.G);
  let state=T.start(K);
  const clips=[],history=[];
  for(let at=1;at<=512;at++){
    const r=M.think(K,state,{...M.LEVELS[cfg.level],seed:cfg.seed+at-1});
    if(!r)break;
    const before=state,move=r.move;
    state=T.apply(K,before,move);
    const end=state.over||T.outcome(K,state,T.legal(K,state));
    const check=K.royal&&state.pieces.some(p=>p.at>=0&&p.side===state.side&&cfg.kinds[p.kind].royal&&T.attacked(K,state,p.at,1-state.side));
    const capture=move.cap.length>0;
    const rank=end?100:move.promote?85:check?60:capture?40:0;
    const label=end?(end.reason==='mate'?'Checkmate':'Final move'):move.promote?'Promotion':check?'Check':'Capture';
    if(rank)clips.push({kind:label,at,start:at-2,out:at+2,rank,title:label+' · '+move.name,before,move,history:history.slice(),
      duration:2.1+(capture?1.2:0)+(move.promote ? .8 : 0)});
    history.push(move.name);
    if(end)break;
  }
  return selectClips(clips);
}
