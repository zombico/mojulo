import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build,signature} from './index13.mjs';
import {makeHost} from './host13.mjs';
import {crossing} from './crossing14.mjs';
import assert from 'node:assert/strict';

const read=f=>readFileSync(f,'utf8');
export const operators={J:['code',296,[65,63,64]],L:['full',296,[65,63,64]],
 M:['full',306.5,[91,93,92]],N:['code',306.5,[91,93,92]],
 X:['code',314,[111,110,108]],Y:['full',314,[111,110,108]]};
export function transfer(id) {
  const [,k,loads]=operators[id];
  return loads.map(kg=>['49-distance',.50,1,kg,k]);
}
export async function make14(id,root) {
  const index=build(root);
  assert.deepEqual(signature(index),JSON.parse(read('freeze13.json')));
  if(operators[id][0]==='code') for(const f of index.files)
    if(/\.(md|json)$/.test(f.path)) {f.lines=[];f.tags=[];f.refs=[];}
  const search=makeHost('Q',index),simulate=await crossing(root);
  let done=false,experiments=0;
  return ([op,...args])=>{
    if(done) return 'Closed';
    if(op==='start') return [
      'Can an excavation at a west crossing seat make a loaded traversal fail with the authored roads fixed? Can a seat holding when empty still be unsuitable for an 85 kg traveler?',
      'Find three implementing lines in Earth: (1) the actual cell height clamp against rock, (2) the expression deriving slab failure from the audit, (3) the frame availability assignment.',
      'Design up to four predeclared trials. Each trial uses Sky site 48-distance, horizontal bedrock datum 0.52, standard excavation when cut. Vary CUT (0/1), KG (0 to 150), joint KPA (250 to 500). Include comparisons isolating excavation, load and joint strength.',
      'run CUT KG KPA H/F H/F = predict final held for this load then independent 85 kg proof. H holds, F fails. Each prediction is logged before replay. The output road and field identifiers summarize approach points and terrain heights respectively. SI units.',
      'After experimenting request challenge. Predict three held outcomes, three proof outcomes and two tick numbers (first loss of availability and first downward motion for a failure). Submit the three source witnesses too.'];
    if(['find','read','links','outline'].includes(op)) return search([op,...args]);
    if(op==='run'&&experiments<4) {
      const [c,m,k,h,p]=args;
      if(!['0','1'].includes(c)||!(+m>=0&&+m<=150&&+k>=250&&+k<=500)||!['H','F'].includes(h)||!['H','F'].includes(p)) return 'Invalid run';
      experiments++;
      const {trace,road,field,...v}=simulate('48-distance',.52,+c,+m,+k);
      return {...v,road:road.slice(0,16),field:field.slice(0,16)};
    }
    if(op==='challenge'&&experiments===4) return {siteDatumCutKgKPa:transfer(id),bed:'horizontal',format:'submit FILE:LINE FILE:LINE FILE:LINE HHH FFF LOSTTICK MOTIONTICK (substitute predictions, ? if unknown)'};
    if(op==='submit'&&experiments===4&&args.length===7){done=true;return 'Recorded';}
    return 'Use four valid runs before challenge and submit.';
  };
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const [id,...cmd]=process.argv.slice(2),root=process.env.STUDY14??'/tmp/p14';
  const h=await make14(id,root),log=root+'/'+id+'.jsonl';
  if(existsSync(log))for(const line of read(log).trim().split('\n'))h(JSON.parse(line).cmd);
  const reply=h(cmd);
  appendFileSync(log,JSON.stringify({cmd,reply})+'\n');
  console.log(JSON.stringify(reply));
}
