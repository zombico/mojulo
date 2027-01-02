// A receipt proves one transition. Traverse only verified parent links, never
// a caller's list of observations. Keep one summary while walking the chain.
import { isDeepStrictEqual as equal } from 'node:util';
import { kindOf, protection, spanLimit } from './protection.mjs';
import { reopenWork } from './work-store.mjs';

const invalid=()=>{throw Error('Incomplete evidence for this revision. Inspect the original work.');};
const finalValue=(result,name)=>result.measured.trace.at(-1).state[name];

const modelEdit=(after,e)=>({set:e.changed,throughStep:after.measured.steps});
const paintEdit=e=>({layer:e.layer,changedPixels:e.changedPixels,outsideCrops:e.outsideCrops});

function model(before,after,e,outputs,mark){
  const {steps,every}=after.measured;
  if(e.checkedSteps!==steps+1||before.measured.steps!==steps||before.measured.every!==every||
      !equal(before.observe,after.observe)||!equal(before.recipe.model.next,after.recipe.model.next))invalid();
  for(const name of outputs){
    const effect=e.effects?.[name];
    if(!effect||effect.before!==finalValue(before,name)||effect.after!==finalValue(after,name))invalid();
    const {first,earliest}=effect;
    if(earliest!==null&&(!Number.isInteger(earliest)||earliest<0||earliest>steps))invalid();
    if(first===null){
      if(effect.before!==effect.after)invalid();
      mark(name,earliest===null?'inherit':'sameThisRun');
    }else{
      if(!Number.isInteger(first?.step)||earliest===null||first.step<earliest||first.step>steps||first.before===first.after)invalid();
      mark(name,'changed',{step:first.step,before:first.before,after:first.after});
    }
  }
  return modelEdit(after,e);
}

function journey(before,after,e,mark){
  const a=before.recipe.journey,b=after.recipe.journey;
  if(!e.worldAndOpeningUnchanged||before.identity!==after.identity||
      !equal(a.world,b.world)||!equal(before.state,after.inherited))invalid();
  const recorded=equal(a.checkpoint,b.checkpoint);
  if(e.seasons&&(!e.recordingUnchanged||!recorded||!equal(before.state,after.state)))invalid();
  mark('world','inherit');
  mark('rules','inherit');
  mark('season',a.season===b.season?'inherit':'changed');
  mark('recording',recorded?'inherit':'changed');
  for(const name of Object.keys(before.state)){
    if(!Object.hasOwn(after.state,name))invalid();
    mark('state.'+name,!equal(before.state[name],after.state[name])?'changed':
      recorded?'inherit':'sameThisRun');
  }
  // The exported page is an artifact. Its pixels have not been witnessed.
  mark('appearance','review');
  return e.seasons?{season:b.season}:{playToTick:after.state.tick,losses:e.losses};
}

function overlaps([x,y,w,h],{at:[left,top],mw,mh}){
  return x<left+mw&&x+w>left&&y<top+mh&&y+h>top;
}

function painting(before,after,e,box,mark){
  const {w,h}=after.report;
  if(before.report.w!==w||before.report.h!==h||!e.otherRecipeFieldsUnchanged||
      !Number.isSafeInteger(e.changedPixels)||!Number.isSafeInteger(e.outsideCrops)||
      e.changedPixels>w*h||e.outsideCrops<0||e.outsideCrops>e.changedPixels)invalid();
  if(box&&(box[0]+box[2]>w||box[1]+box[3]>h))throw Error('Keep the box inside the painting.');
  const part=r=>r.report.parts.find(p=>p.id===e.layer);
  const a=part(before),b=part(after);
  if(!a||!b||!equal(a.at,e.before)||!equal(b.at,e.after))invalid();
  mark('canvasSize','inherit');
  mark('offset.'+e.layer,'changed');
  mark('image',e.changedPixels?'changed':'sameThisRun');
  if(box){
    // Absence of overlap proves preservation only with a clean outside count.
    const clear=e.outsideCrops===0&&!overlaps(box,a)&&!overlaps(box,b);
    mark('box',clear?'inherit':e.changedPixels?'review':'sameThisRun');
  }
  return paintEdit(e);
}

function report(kind,target,edits,box,groups){
  const scope={
    model:'Watched outputs only. Inherit means no path within the horizon. SameThisRun means reachable but equal at every step.',
    journey:'Compare checkpoints only. SameThisRun means equal despite new inputs. Inspect appearance separately.',
    painting:'Check the rendered image and moved offsets. Review means crop evidence cannot settle the box.'
  };
  return {ok:true,form:'impact',kind,base:target,edits,...(box?{box}:{}),
    ...groups,scope:scope[kind]+' Changed gives the first differing edit, even if undone.'};
}

// Same keys and scope as a real single edit. Filling these empty collections
// can only increase the serialized length. Never deliver this as evidence.
export function minimumImpact(source){
  const kind=kindOf(source),{result,evidence:e}=source;
  const edit=kind==='model'?modelEdit(result,e):kind==='painting'?paintEdit(e):{};
  return report(kind,e.parent,[edit],undefined,
    {inherit:[],sameThisRun:[],changed:{},review:[]});
}

export async function impact(source,{base,outputs,box,keep},verifiedParent){
  const owner=source.result.owner??'design_game';
  const kind=kindOf(source);
  if(box&&kind!=='painting')throw Error('Use box only for a painting.');
  const check=keep&&protection(kind,source.result,keep,box);
  const target=base??source.evidence?.parent;
  const edits=[],facts=new Map();
  const rank={inherit:0,sameThisRun:1,review:2,changed:3};
  let current=source;
  while(current.from!==target){
    const e=current.evidence;
    if(!e?.parent||edits.length===spanLimit)break;
    const previous=edits.length===0&&verifiedParent?.from===e.parent?
      verifiedParent:await reopenWork(e.parent,owner);
    const back=edits.length;
    let inspectBox=false;
    const mark=(name,status,detail)=>{
      if(check){
        if(!keep.includes(name))return;
        if(name==='box'&&box&&status==='review'){inspectBox=true;return;}
      }
      const prior=facts.get(name);
      // Walking backwards. Keep the earliest witness at the strongest level.
      if(!prior||rank[status]>=rank[prior.status])
        facts.set(name,{status,back,detail});
    };
    const a=previous.result,b=current.result;
    if(kind==='model')edits.push(model(a,b,e,outputs,mark));
    else if(kind==='journey')edits.push(journey(a,b,e,mark));
    else edits.push(painting(a,b,e,box,mark));
    check?.compare(a,b,mark);
    // A crop overlap is inconclusive. Inspect the two verified images only
    // for an exact check. Keep ordinary impact and review reads inexpensive.
    if(inspectBox){
      const witness=await check.pixels(previous,current);
      mark('box',witness?'changed':'sameThisRun',witness);
    }
    current=previous;
  }
  if(!edits.length||current.from!==target)
    throw Error('Use a revision and its parent or an ancestor within eight edits. Omit base for one edit.');
  const groups={inherit:[],sameThisRun:[],changed:{},review:[]};
  for(const [name,{status,back,detail}] of facts){
    if(status==='changed')groups.changed[name]={edit:edits.length-back,...detail};
    else groups[status].push(name);
  }
  if(check){
    const proof=check.report(target,edits.length,groups);
    // Include the exception history only for its own span and selected
    // measurements. The raw verdict still describes what actually changed.
    const spent=source.watch?.base===target&&source.watch.spent?.filter(e=>keep.includes(e.name));
    return spent?.length?{...proof,spent}:proof;
  }
  return report(kind,target,edits.reverse(),box,groups);
}
