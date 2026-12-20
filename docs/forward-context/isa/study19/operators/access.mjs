import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execute} from './host.mjs';
export const read=file=>readFileSync(file,'utf8');
const [id,stage,s]=process.argv.slice(2);
if(!/^[ABCD]$/.test(id))throw Error('ID');
const file=stage=>id+'-'+stage+'.json';
if(stage==='start')console.log(read('intake.txt'));
else if(stage==='give'||stage==='plan'||stage==='report'){
 const prev={give:null,plan:'give',report:'plan'}[stage];
 if(prev&&!existsSync(file(prev)))throw Error('order');
 const obj=JSON.parse(s);
 if(stage==='give'&&(!obj.M||!obj.R))throw Error('two requests');
 if(stage==='plan'&&!['M','R'].every(k=>Array.isArray(obj[k]?.profiles)&&Array.isArray(obj[k]?.steps)))throw Error('syntax');
 writeFileSync(file(stage),JSON.stringify(obj,null,2)+'\n',{flag:'wx'});
 if(stage==='give')console.log(read('syntax.txt'),read(id+'.txt'));
 if(stage==='plan'){
  const result=execute(id,obj);
  writeFileSync(file('results'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(result));
  console.log('Return JSON keyed by M and R then by machine label. Report the result and justification for each. Distinguish refusal from measured failure. No retries.');
 }
 if(stage==='report')console.log('DONE');
}else throw Error('stage');
