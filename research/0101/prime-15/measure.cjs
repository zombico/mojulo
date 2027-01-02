// Run with the Prime 15 study directory. Tokenizer used only during evaluation.
const {encode}=require('gpt-tokenizer/encoding/o200k_base');
const fs=require('node:fs'),{join,resolve}=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const read=(...parts)=>fs.readFileSync(join(...parts),'utf8');
const size=s=>({tokens:encode(s).length,bytes:Buffer.byteLength(s)});
const base=resolve(process.argv[2]);
const roots=['elm','oak','ash'].map(folder=>join(base,folder));
const rows=[];
for (const [index,root] of roots.entries()){
 const {arms}=JSON.parse(read(root,'config.json'));
 for (const [seat,[,port]] of Object.entries(arms)){
  if(index===2 && seat==='2')continue;
  const home=join(root,seat);
  const intro=size(execFileSync('python',['-B',join(root,'visit.py'),seat],{encoding:'utf8'}));
  const ref=JSON.parse(read(home,'seed-reply1.txt')).from;
  const canvas=+seat%2===1;
  const expected=canvas?'design_game':'run_experiment_sweep';
  const calls=JSON.parse(read(home,'log.json')).map(({n,argv,exit,uncapped,characters})=>{
    const text=read(home,'reply'+n+'.txt');
    assert.equal([...text].length,characters);
    assert.ok(characters<=12000 && Number.isInteger(exit));
    assert.equal(uncapped,characters);
    const q=argv.at(-1).startsWith('{')?JSON.parse(argv.at(-1)):{};
    const tool=q.tool??(port==='CLI'?argv[2]??argv[1]:argv[1]);
    const arg=q.args??q;
    const work=arg.work;
    let result;
    try{result=JSON.parse(text);}catch{}
    const attempted=tool===expected && work && typeof work==='object';
    const correct=!!attempted && work.from===ref;
    const valid=correct && exit===0 && result?.ok===true;
    const lookup=tool==='forward_context' && q.dependencies?.intent;
    const match=lookup?{intent:lookup,owner:result?.tool,field:result?.field,relation:result?.relation}:undefined;
    const action=work && typeof work!=='object'?'invalid work':work?Object.keys(work).filter(k=>k!=='from').join('+')||'inspect':
       argv[1]==='help'?'help':q.manual?'manual':q.op??(tool==='forward_context'?Object.keys(q).join('+'):Object.keys(arg).join('+').slice(0,64));
    return {n,tool,action,detail:work?.read??work?.ask?.need,exit,match,correct,valid,request:size(JSON.stringify(argv)),reply:size(text),truncated:uncapped>characters};
  });
  assert.ok(calls.length<=6);
  const item={arm:'ABR'[index],seat,task:canvas?'canvas':'press',port,
    seed:size(read(home,'seed-reply1.txt')),
    firstAttempt:calls.find(x=>x.correct)?.n??null,firstSuccess:calls.find(x=>x.valid)?.n??null,
    failures:calls.filter(x=>x.exit!==0).length,adopted:calls.some(x=>x.match),
    tokens:intro.tokens+calls.reduce((t,c)=>t+c.request.tokens+c.reply.tokens,0),intro,calls};
  console.log(item.arm,seat,port,item.firstSuccess,calls.length,item.failures,item.tokens,calls.map(c=>c.action).join('/'));
  rows.push(item);
 }
}
assert.equal(rows.length,5);
fs.writeFileSync(join(__dirname,'records/visits.json'),JSON.stringify(rows,null,2)+'\n');
const data=JSON.parse(read(base,'paired','receipts.json'));
const stats=data.before.map(({reply,request},i)=>{
 const a=size(reply),b=size(data.after[i].reply),g=size(data.guide[i].reply);
 assert.equal(request,data.after[i].request);
 const fee=encode(data.guide[i].request).length+g.tokens;
 const saved=a.tokens-b.tokens;
 assert(saved>0);
 return {kind:['painting','journey','model'][i>>1],revision:!!(i%2),before:a,after:b,guide:g,
   saved,guideWithRequest:fee,breakEven:Math.ceil(fee/saved)};
});
console.table(stats.map(({kind,revision,before,after,saved,guideWithRequest,breakEven})=>
 ({kind,revision,before:before.tokens,after:after.tokens,saved,guideWithRequest,breakEven})));
fs.writeFileSync(join(__dirname,'records/prices.json'),JSON.stringify(stats,null,2)+'\n');
