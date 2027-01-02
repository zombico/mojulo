// Optional study dependency only.
const {encode}=require('gpt-tokenizer/encoding/o200k_base');
const {readFileSync,writeFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const {execFileSync}=require('node:child_process');
const tasks=require('./tasks.json');
const read=(...parts)=>readFileSync(join(...parts),'utf8');
const size=s=>({bytes:Buffer.byteLength(s),tokens:encode(s).length});
const rows=[];
for(const [arm,path] of process.argv.slice(2).entries()){
 const root=resolve(path);
 for(const [i,[name,port]] of tasks.entries()){
  const seat=String(i+1),home=join(root,seat);
  const intro=size(execFileSync('python',[join(root,'visit.py'),seat],{encoding:'utf8'}));
  const followup=size(i<2?read(home,'later.txt'):'');
  const calls=JSON.parse(read(home,'log.json')).map(({n,argv,exit,uncapped,characters,recovery})=>{
    const text=read(home,'reply'+n+'.txt');
    if(Array.from(text).length!==characters||exit===undefined)throw Error('missing reply');
    const command=port==='CLI'?argv[2]??argv[1]:argv[1];
    const args=argv.at(-1).startsWith('{')?JSON.parse(argv.at(-1)):{};
    const tool=args.tool??command;
    let kind=tool;
    if(argv[1]==='help')kind='help '+command;
    else if(args.manual)kind=command+' manual';
    else if(command==='forward_context')kind+=' '+Object.keys(args).join('+');
    else if(tool.startsWith('get_')&&args.args?.id)kind+=' '+args.args.id;
    else if(tool.startsWith('get_')&&args.id)kind+=' '+args.id;
    return {kind,exit,recovery,uncapped,truncated:uncapped>characters,request:size(JSON.stringify(argv)),reply:size(text)};
  });
  const bytes=calls.reduce((n,c)=>n+c.reply.bytes,0);
  const supplied=intro.tokens+followup.tokens+calls.reduce((n,c)=>n+c.reply.tokens+c.request.tokens,0);
  if(calls.length>6)throw Error('budget');
  const item={arm:'AB'[arm],name,port,intro,followup,bytes,supplied,calls};
  console.log(item.arm,name,bytes,supplied,calls.map(c=>c.kind+(c.truncated?'*':'')).join(' / '));
  rows.push(item);
 }
}
if(rows.length===12){
 const delta=key=>rows.slice(0,6).map((r,i)=>1-rows[i+6][key]/r[key]).sort((a,b)=>a-b);
 for(const key of ['bytes','supplied']){
  const changes=delta(key);
  console.log(key,'median saving',((changes[2]+changes[3])*50).toFixed(2)+'%');
 }
 writeFileSync(join(__dirname,'records/visits.json'),JSON.stringify(rows,null,2)+'\n');
}
