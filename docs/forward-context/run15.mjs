import {load,designs,assignment,brief} from './prepare15.mjs';
import {audit,inspect} from './audit15.mjs';
import {digest} from './trials.mjs';
import answers from './answers15.json' with {type:'json'};
import {writeFileSync,mkdirSync} from 'node:fs';

const [root,out]=process.argv.slice(2);
const {create,replayPatch}=await load(root);
const {cases,sweep}=await audit(root);
const scores={};
for(const [id,name] of Object.entries(assignment)){
  const answer=answers[id],r=cases[name];
  const candidate=create(designs[name]);
  if(answer.jointPa!==null)candidate.patch.jointPa=answer.jointPa;
  const result=inspect(replayPatch,candidate.patch);
  scores[id]={name,diagnosis:answer.canCross===r.before.pass,
    viable:result.pass,unchanged:digest(candidate.approaches)===r.roads&&digest(candidate.patch.heights)===r.terrain,
    loadPreserved:candidate.patch.kg===r.design[0],
    minimal:r.before.pass?answer.jointPa===null:answer.jointPa===r.joint,
    candidateTrace:result.trace};
}
if(out){
  mkdirSync(out,{recursive:true});
  for(const [name,r] of Object.entries(cases)){
    const saved=create(designs[name]);
    writeFileSync(out+'/'+name+'.json',JSON.stringify(saved,null,2)+'\n',{flag:'wx'});
    if(!r.before.pass){
      saved.patch.jointPa=r.joint;
      writeFileSync(out+'/'+name+'-revised.json',JSON.stringify(saved,null,2)+'\n',{flag:'wx'});
    }
  }
}
console.log(JSON.stringify({brief,scores,cases,sweep},null,2));
