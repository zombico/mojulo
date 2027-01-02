// Study only. No tokenizer dependency in the package.
const {encode}=require('gpt-tokenizer/encoding/o200k_base');
const {readFileSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const [live,retest]=process.argv.slice(2);
const read=(...args)=>readFileSync(join(...args),'utf8');
const json=(...args)=>JSON.parse(read(...args));
const save=(name,data)=>writeFileSync(join(__dirname,'records',name+'.json'),JSON.stringify(data,null,2)+'\n');
const size=s=>({bytes:Buffer.byteLength(s),tokens:encode(s).length});
const sum=arr=>arr.reduce((a,b)=>({bytes:a.bytes+b.bytes,tokens:a.tokens+b.tokens}),{bytes:0,tokens:0});
const prior=(pass,seat)=>json(__dirname,'..','prime-0'+pass,'visits',seat+'.json');
const hash=prior(7,73).find(x=>x.hash?.startsWith('52dd6')).hash;
const earlierCharacters={},fixed={},visits={};
for(const i of [61,62,63,64,71,72,73])
 earlierCharacters[i]=prior(Math.floor(i/10),i).reduce((a,r)=>a+r.characters,0);
function tally(rows){
 return {calls:rows.length,opening:rows[0].reply,requests:sum(rows.map(r=>r.request)),replies:sum(rows.map(r=>r.reply))};
}
for(const [key,rows] of Object.entries(json(live,'fixed.json')))
 fixed[key]=tally(rows.map(r=>({request:size(r.request),reply:size(r.reply)})));
for(let i=81;i<=(retest?88:86);i++){
 const root=i>=87?retest:live,dir=join(root,String(i));
 const rows=json(dir,'log.json');
 const opening=execFileSync('python',[join(root,'visit.py'),String(i)],{encoding:'utf8'});
 const intro=size(opening.split('Operation 1 of 6\n')[0]);
 const later=size(read(dir,'later.txt'));
 assert(rows.length<=6);
 for(const row of rows){
  const text=read(dir,'reply'+row.n+'.txt');
  assert.equal(row.uncapped,row.characters);
  assert.equal(Array.from(text).length,row.characters);
  row.request=size(JSON.stringify(row.argv));
  row.reply=size(text);
  if(row.exit){row.failure=text;continue;}
  const r=JSON.parse(text.split('\nEarlier measurement · ')[0]);
  if(r.trials)row.results=r.trials.map(({craft,end,reached,of,seconds})=>({craft,end,reached,of,seconds}));
  if(r.state){
   row.state=r.state;
   if(r.state.tick===303&&JSON.parse(row.argv.at(-1)).args.journey.season==='winter'){
    row.hash=createHash('sha256').update(readFileSync(r.path)).digest('hex');
    assert.equal(row.hash,hash);
   }
  }
 }
 if(i>=84&&i<=86){
   assert(rows.some(r=>r.hash===hash));
   assert(rows.some(r=>r.failure?.startsWith('Use the recording')));
 }
 save(String(i),rows);
 const t=tally(rows);
 visits[i]={...t,intro,later,combined:sum([intro,later,t.replies,t.requests])};
 console.log(i,rows.length,t.replies.bytes,t.replies.tokens,visits[i].combined.tokens,rows.map(r=>r.argv[r.argv[0]==='mojulo'?2:1]).join(' '));
}
save('metrics',{earlierCharacters,fixed,visits});
console.log(earlierCharacters);
