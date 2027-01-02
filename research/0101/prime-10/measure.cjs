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
    combined:total(detail,'request')+total(detail,'reply'),replyBytes:detail.reduce((n,r)=>n+r.reply.bytes,0)};
  console.log(name,...Object.values(fixed[name]));
}
function call(dir,r,initial=false){
 const reply=read(dir,(initial?'initial-':'')+'reply'+r.n+'.txt');
 assert.equal([...reply].length,r.characters);
 const q=JSON.parse(r.argv.at(-1));
 const arg=q.args??q;
 const action=arg.work??arg.journey??arg.rehearse??{};
 const operation=q.tool==='get_game_vocab'?'vocabulary':action.read??(action.start?'start':
  action.move?'move':action.play?'play':action.season??(action.study??'read'));
 return {n:r.n,operation,controls:action.play,exit:r.exit,request:size(JSON.stringify(r.argv)),
   reply:size(reply),truncated:r.uncapped>r.characters,uncappedCharacters:r.uncapped};
}
const visits={};
for(const [arm,root] of [['A',a],['B',b]])for(const [seat,name] of [['1','coast'],['2','rain']]){
 const dir=join(root,seat);
 const before=call(dir,load(dir,'initial-log.json')[0],true);
 const intro=size(execFileSync('python',[join(root,'visit.py'),seat],{encoding:'utf8'}));
 const handoff=size(read(dir,'brief.txt').split('Studio handoff from design_game\n')[1]);
 const calls=load(dir,'log.json').map(r=>call(dir,r));
 assert(calls.length<=6);
 const request=total(calls,'request'),reply=total(calls,'reply');
 const combined=intro.tokens+request+reply;
 const endToEnd=combined+before.request.tokens+before.reply.tokens;
 const stored=arm==='B'?readdirSync(join(dir,'work-v1'),{recursive:true}).filter(s=>s.includes('/work_'))
  .reduce((n,s)=>n+readFileSync(join(dir,'work-v1',s)).length,0):0;
 visits[name+arm]={intro,handoff,request,reply,combined,endToEnd,stored,calls,before};
 console.log(name+arm,calls.length,intro.tokens,handoff.tokens,request,reply,combined,endToEnd,stored);
}
for(const task of ['coast','rain']){
 for(const k of ['combined','endToEnd'])console.log(task,k,100*(1-visits[task+'B'][k]/visits[task+'A'][k]));
}
writeFileSync(join(__dirname,'records/metrics.json'),JSON.stringify({visits,fixed},null,2)+'\n');
