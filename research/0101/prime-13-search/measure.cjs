// Study dependency only. Run with three visit directories in order A, H, D.
const {encode}=require('gpt-tokenizer/encoding/o200k_base');
const fs=require('node:fs'),{join,resolve}=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const read=(...parts)=>fs.readFileSync(join(...parts),'utf8');
const size=s=>({tokens:encode(s).length,bytes:Buffer.byteLength(s)});
const roots=process.argv.slice(2).map(s=>resolve(s));
const rows=[];
for (const port of ['CLI','MCP']) assert.equal(read(roots[1],port+'.txt'),read(roots[2],port+'.txt'));
for (const [index,root] of roots.entries()){
 const {arms}=JSON.parse(read(root,'config.json'));
 for (const [seat,[,port]] of Object.entries(arms)){
  const home=join(root,seat);
  const intro=size(execFileSync('python',['-B',join(root,'visit.py'),seat],{encoding:'utf8'}));
  const ref=JSON.parse(read(home,'seed-reply1.txt')).from;
  const journey=+seat%2===1;
  const expected=journey?'design_game':'run_experiment_sweep';
  const calls=JSON.parse(read(home,'log.json')).map(({n,argv,exit,uncapped,characters})=>{
    const text=read(home,'reply'+n+'.txt');
    assert.equal([...text].length,characters);
    assert.ok(characters<=12000 && Number.isInteger(exit));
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
    return {n,tool,action,exit,match,correct,valid,request:size(JSON.stringify(argv)),reply:size(text),truncated:uncapped>characters};
  });
  assert.ok(calls.length<=6);
  const item={arm:'AHD'[index],seat,task:journey?'crossing':'backlog',port,
    firstAttempt:calls.find(x=>x.correct)?.n??null,firstSuccess:calls.find(x=>x.valid)?.n??null,
    failures:calls.filter(x=>x.exit!==0).length,adopted:calls.some(x=>x.match),
    tokens:intro.tokens+calls.reduce((t,c)=>t+c.request.tokens+c.reply.tokens,0),intro,calls};
  console.log(item.arm,seat,port,item.firstSuccess,calls.length,item.failures,item.tokens,calls.map(c=>c.action).join('/'));
  rows.push(item);
 }
}
assert.equal(rows.length,12);
fs.writeFileSync(join(__dirname,'records/visits.json'),JSON.stringify(rows,null,2)+'\n');
