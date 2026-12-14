// Exercise the same prop rules without Three, a GPU or a cutscene clock.
// Input is an ordered list of [simulation second, interaction] pairs.
import {playYard,layout,links} from './backyard.mjs';
import {neighbourhood} from './neighbours.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export function run({actions=[],until=12,positions={},connections=links,threeYards=false}={}){
 const s=(threeYards?neighbourhood:playYard)({...layout,...positions},connections);
 if(!Number.isFinite(until)||until<0||until>600)throw Error('Run length must be 0–600 seconds');
 let clock=0;
 const inputs=[];
 for(const [time,id] of actions){
  if(!Number.isFinite(time)||time<clock||time>until)throw Error('Interactions must be ordered and within the run');
  s.field.advance(time-clock);clock=time;
  const accepted=threeYards&&id==='ring'?!!s.act('ring',false):s.use(id);
  inputs.push({time,id,accepted});
 }
 s.field.advance(until-clock);
 return {inputs,events:s.field.history,state:s.field.bodies};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const data=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):{actions:[[0,'tap'],[3,'post']]};
 console.log(JSON.stringify(run(data),null,2));
}
