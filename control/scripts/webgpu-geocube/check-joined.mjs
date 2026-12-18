// End-to-end smoke test. Run from control. Keep the two outcome paths
// separate so a stale file can never masquerade as a successful export.
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';

const home=await mkdtemp(join(tmpdir(),'mojulo-erik-'));
const entry='scripts/mcp-stdio.mjs';
function launch(args,channel){
  return spawn(process.execPath,['--max-old-space-size=2800',entry,...args],{
    stdio:['pipe','pipe','inherit'],
    env:{...process.env,MOJULO_HOME:home,SQLITE_PATH:join(home,'check.db'),
      MOJULO_OUTCOMES_DIR:join(home,channel),MOJULO_SEMANTIC_INDEX_DISABLED:'1'}
  });
}
async function cli(name,input){
  const child=launch(['call',name,'--json',JSON.stringify(input)],'cli');
  const closed=once(child,'close');
  let text='';
  for await (const chunk of child.stdout.setEncoding('utf8')) text+=chunk;
  const [code]=await closed;
  assert.equal(code,0,text.slice(0,200));
  return JSON.parse(text);
}
async function mcp(input){
  const child=launch([],'mcp');
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  const send=async(id,method,params)=>{
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
    if(id===undefined)return;
    const {value}=await lines.next();
    assert.ok(value,'MCP exited without a response');
    const response=JSON.parse(value);
    assert.equal(response.id,id);
    assert.ok(!response.error,response.error?.message);
    return response.result;
  };
  try{
    await send(1,'initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'skin-check',version:'1.0'}});
    await send(undefined,'notifications/initialized',{});
    const result=await send(2,'tools/call',{name:'export_model',arguments:input});
    assert.ok(!result.isError,result.content[0]?.text);
    return result.structuredContent?.path?result.structuredContent:JSON.parse(result.content[0].text);
  }finally{
    const closed=once(child,'close');
    child.stdin.end();
    await closed;
  }
}
try{
  const {ref}=await cli('create_character',JSON.parse(await readFile(new URL('./Erik.json',import.meta.url),'utf8')));
  const input={ref,format:'webgpu'};
  const a=await cli('export_model',input);
  const b=await mcp(input);
  assert.notEqual(a.path,b.path);
  assert.equal(a.stats.renderer,'joined-sand');
  assert.equal(a.stats.sharedRim,408);
  assert.equal(a.stats.upperTriangles,440);
  const hash=async file=>createHash('sha256').update(await readFile(file)).digest('hex');
  const digest=await hash(a.path);
  assert.equal(await hash(b.path),digest);
  console.log({stats:a.stats,digest});
}finally{
  await rm(home,{recursive:true,force:true});
}
