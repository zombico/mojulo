import {isDeepStrictEqual as equal} from 'node:util';

export const visible=report=>Object.fromEntries(report.parts.map(part=>['visible.'+part.id,part.visible]));
function paintingOutcomes(source,ops){
  const {report}=source.result;
  const values=visible(report);
  return {
    values,controls:ops.move?'Move only the named layer.':'Finish prevents local movement.',
    scope:'Visible pixel counts by layer after compositing. Keep checks counts, not positions or colours. No source file is changed.',
    *propose(target){
      if(!ops.move)return;
      const part=report.parts.find(p=>'visible.'+p.id===target);
      const {id:layer,mw,mh,at:[x,y]}=part;
      // Try the closest in-frame placement, then nearby translations and
      // canvas landmarks. Only the actual composite can prove visibility.
      const clamp=(v,n)=>Math.min(Math.max(0,v),Math.max(0,n));
      const right=report.w-mw,bottom=report.h-mh;
      const positions=[[clamp(x,right),clamp(y,bottom)],[x+mw,y],[x-mw,y],[x,y+mh],[x,y-mh],
        [Math.floor(right/2),Math.floor(bottom/2)],[0,0],[right,bottom],[0,bottom],[right,0]];
      for(const [u,v] of positions)if(u!==x||v!==y)yield {move:{layer,by:[u-x,v-y]}};
    },
    async evaluate(plan,{move}){
      const {paintingEdition}=await import('../graph/visual-development/edition.js');
      let image;
      const result=await paintingEdition(plan.request,undefined,async(path,bytes)=>{
        if(path.endsWith('painting.png'))image=Buffer.from(bytes);
      });
      plan.verify(result.recipe);
      const part=r=>r.report.parts.find(p=>p.id===move.layer);
      const a=part(source.result),b=part(result);
      const evidence=await comparePaint(source.image,image,a,b);
      if(evidence.outsideCrops!==0)throw Error('Edit changed pixels beyond both crops.');
      return {values:visible(result.report),evidence:{...evidence,before:a.at,after:b.at}};
    }
  };
}

export function readState(s){
  return {mode:s.mode,hp:s.hp,discovered:s.discovery!==null,cleared:s.cleared.length,
    forward:s.position[0],right:s.position[1]};
}

function journeyOutcomes({result}){
  const {journey}=result.recipe;
  const values=readState(result.state);
  return {
    values,controls:'Rehearse controller inputs from this checkpoint.',
    scope:'Final controller state. Keep protects the named final values. Earlier recording and rules stay fixed.',
    *propose(target,goal){
      if(values.mode==='won'||values.mode==='lost')return;
      const axis=(v,a,b)=>Math.round(v*20)?[(v>0?a:b)+Math.abs(Math.round(v*20))]:[];
      const forward=x=>axis(x-values.forward,'W','S');
      const across=y=>axis(y-values.right,'D','A');
      const [x,y]=result.route.shrine;
      const visit=[...forward(x),...across(y)];
      if(target==='discovered'&&!values.discovered)yield {play:visit};
      if(target==='forward')yield {play:forward(goal)};
      if(target==='right')yield {play:across(goal)};
      const approaches=[[]];
      if(!values.discovered&&values.mode==='walk')approaches.push([...visit,...axis(-y,'D','A')]);
      for(const approach of approaches){
        const play=[...approach];
        let along=approach.length?x:values.forward;
        if(!approach.length&&values.mode==='walk')play.push(...across(0));
        for(let i=values.cleared;i<result.route.stations.length;i++){
          const at=result.route.stations[i].x-1.5;
          if(at>along)play.push(...axis(at-along,'W','S'));
          along=at;
          if(target==='mode'&&goal==='fight')yield {play:[...play]};
          play.push('F180');
          if(target!=='mode'||goal!=='won')yield {play:[...play]};
        }
        play.push(...axis(result.route.exit+3-along,'W','S'));
        yield {play};
      }
    },
    async evaluate(plan){
      const {compileJourney}=await import('../world/journey/edition.mjs');
      const {recipe,report}=compileJourney(plan.request.journey);
      plan.verify(recipe);
      if(report.identity!==result.identity||!equal(report.inherited,result.state)||!equal(recipe.journey.world,journey.world))
        throw Error('World or opening checkpoint changed.');
      return {values:readState(report.state),evidence:{ticks:report.state.tick-report.inherited.tick,
        hp:report.state.hp,mode:report.state.mode,cleared:report.state.cleared.length}};
    }
  };
}

export function editionOutcomes(source,ops){
  return source.result.recipe.journey?journeyOutcomes(source):paintingOutcomes(source,ops);
}

export async function comparePaint(before,after,oldPart,newPart){
  const {decodePng}=await import('../graph/era/tone.js');
  const read=b=>decodePng('data:image/png;base64,'+b.toString('base64'));
  const a=read(before),b=read(after);
  if(!a||!b||a.W!==b.W||a.H!==b.H)throw Error('Cannot compare different painting sizes.');
  const inside=(part,x,y)=>x>=part.at[0]&&x<part.at[0]+part.mw&&y>=part.at[1]&&y<part.at[1]+part.mh;
  let changed=0,outsideCrops=0;
  for(let i=0;i<a.px.length;i+=4){
    if(a.px.readUInt32LE(i)===b.px.readUInt32LE(i))continue;
    const x=i/4%a.W,y=Math.floor(i/4/a.W);
    changed++;
    if(!inside(oldPart,x,y)&&!inside(newPart,x,y))outsideCrops++;
  }
  return {changedPixels:changed,outsideCrops};
}
