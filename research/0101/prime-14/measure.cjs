// Run with gpt-tokenizer 4.1.2 available to the study, never to the package.
const {encode}=require('gpt-tokenizer/encoding/o200k_base');
const {readFileSync,writeFileSync,readdirSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {join,resolve}=require('node:path');
const assert=require('node:assert/strict');
const [a,b,fixedHome]=process.argv.slice(2).map(s=>resolve(s));
const read=(...p)=>readFileSync(join(...p),'utf8');
const load=(...p)=>JSON.parse(read(...p));
const size=s=>({bytes:Buffer.byteLength(s),tokens:encode(s).length});
const total=(rows,k)=>rows.reduce((n,c)=>n+c[k].tokens,0);
const fixed={};
for(const [name,rows] of Object.entries(load(fixedHome,'fixed.json'))){
  const detail=rows.map(r=>({request:size(r.request),reply:size(r.reply)}));
  fixed[name]={calls:rows.length,request:total(detail,'request'),reply:total(detail,'reply'),
    combined:total(detail,'request')+total(detail,'reply'),perTurn:detail.map(d=>d.request.tokens+d.reply.tokens),
    replyBytes:detail.reduce((n,r)=>n+r.reply.bytes,0)};
  console.log(name,fixed[name].combined,fixed[name].perTurn.join('/'));
}
function call(dir,r,initial=false){
 const reply=read(dir,(initial?'initial-':'')+'reply'+r.n+'.txt');
 assert.equal([...reply].length,r.characters);
 const q=r.argv.at(-1).startsWith('{')?JSON.parse(r.argv.at(-1)):{};
 const arg=q.args??q;
 const action=arg.work??arg;
 const operation=action.ask?.need??action.read??Object.keys(action).find(k=>k!=='from')??'receipt';
 return {n:r.n,operation,carry:action.ask?.carry===true,since:!!action.ask?.since,rounds:action.ask?.rounds,against:!!action.ask?.against,exit:r.exit,request:size(JSON.stringify(r.argv)),
   reply:size(reply),truncated:r.uncapped>r.characters,uncappedCharacters:r.uncapped};
}
const comparison={};
for(const key of ['dock','orchard','coast','rain','meter','press']){
 const [independent,rolling,auto]=['Independent','Rolling','Auto'].map(s=>fixed[key+s].combined);
 const best=Math.min(independent,rolling);
 comparison[key]={independent,rolling,auto,relativeToBest:Math.round((auto/best-1)*1000)/10,withinTarget:auto<=1.1*best};
 console.log(key,JSON.stringify(comparison[key]));
}
const visits={};
for(const [arm,root] of [['A',a],['B',b]])for(const [seat,name] of [['1','meter'],['2','press']]){
 const dir=join(root,seat);
 const before=load(dir,'initial-log.json').map(r=>call(dir,r,true));
 const intro=size(execFileSync('python',[join(root,'visit.py'),seat],{encoding:'utf8'}));
 const handoff=size(read(dir,'brief.txt').split('Studio handoff from run_experiment_sweep\n')[1]);
 const calls=load(dir,'log.json').map(r=>call(dir,r));
 assert(calls.length<=6);
 const cap=4000;
 assert.equal(read(dir,'turn'),'3');
 const prompts=['turn2.txt','turn3.txt'].map(p=>size(read(dir,p)+'\n'));
 const turns=prompts.reduce((n,p)=>n+p.tokens,0);
 const maxReply=Math.max(...calls.map(c=>c.reply.bytes));
 const request=total(calls,'request'),reply=total(calls,'reply');
 const combined=intro.tokens+turns+request+reply;
 const endToEnd=combined+total(before,'request')+total(before,'reply');
 const stored=readdirSync(join(dir,'work-v1'),{recursive:true}).filter(s=>s.includes('/work_'))
  .reduce((n,s)=>n+readFileSync(join(dir,'work-v1',s)).length,0);
 visits[name+arm]={intro,handoff,turns,request,reply,combined,endToEnd,stored,calls,before,maxReply,cap};
 console.log(name+arm,calls.length,intro.tokens,handoff.tokens,turns,request,reply,combined,endToEnd,stored,maxReply);
}
for(const task of ['meter','press']){
 for(const arm of ['B'])for(const k of ['combined','endToEnd'])console.log(task,arm,k,100*(1-visits[task+arm][k]/visits[task+'A'][k]));
}
writeFileSync(join(__dirname,'records/metrics.json'),JSON.stringify({visits,fixed,comparison},null,2)+'\n');
