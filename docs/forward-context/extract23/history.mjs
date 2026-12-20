import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {trial,signal} from '../skill22/harness.mjs';
import {watch} from '../skill22/1/operator.mjs';
const prompt=fs.readFileSync('../skill22/task.txt','utf8').trim();
const first=JSON.parse(fs.readFileSync('../skill22/1/first.json'));
const extra=[['original',-1,97],['original',52,90],['alternative',0,72],['original',40,null],['noRescue',52,72]].map(([k,i,v])=>trial(watch,'A',k,signal(i,v)));
const hash=s=>createHash('sha256').update(s).digest('hex');
const db=new DatabaseSync(':memory:');
db.exec('CREATE TABLE turns(id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id TEXT NOT NULL,turn INTEGER NOT NULL,timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,user_prompt TEXT NOT NULL,full_prompt TEXT,llm_response TEXT,machine_state TEXT,rag_context TEXT,content_hash TEXT NOT NULL,chain_hash TEXT NOT NULL)');
let previous='0';
for(const [i,r] of [...first,...extra].entries()){
 const turn=i+1,userPrompt=prompt,llmResponse=JSON.stringify(r.answer),machineState=JSON.stringify({turn,origin:i<5?'archived receipt':'scripted replay',log:r.log,bytes:r.bytes});
 const content=hash(JSON.stringify({turn,userPrompt,llmResponse,machineState}));
 previous=hash(content+previous);
 db.prepare('INSERT INTO turns(conversation_id,turn,user_prompt,llm_response,machine_state,content_hash,chain_hash) VALUES (?,?,?,?,?,?,?)').run('quiet-watch-reconstruction',turn,userPrompt,llmResponse,machineState,content,previous);
}
const rows=db.prepare('SELECT * FROM turns ORDER BY turn').all();
if(process.argv[2]){
 const dest=process.argv[2];fs.mkdirSync(dest,{recursive:true});
 db.exec("VACUUM INTO '"+(dest+"/history.db").replaceAll("'","''")+"'");
 for(const view of ['A','B','C']){
  const dir=dest+'/'+view;fs.mkdirSync(dir);
  for(const f of ['api.txt','extract.txt'])fs.copyFileSync(f,dir+'/'+f);
  const turns=rows.slice(0,view==='C'?10:5).map(r=>({turn:r.turn,answer:JSON.parse(r.llm_response),...JSON.parse(r.machine_state)}));
  fs.writeFileSync(dir+'/history.json',JSON.stringify({request:view==='A'?undefined:prompt,turns},null,2)+'\n');
 }
}
db.close();
