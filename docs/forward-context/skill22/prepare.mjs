import fs from 'node:fs';
import {arm} from './harness.mjs';
for(let i=1;i<=8;i++){
 const dir=process.argv[2]+'/'+i+'/';
 fs.mkdirSync(dir,{recursive:true});
 for(const file of ['task.txt','api.txt',...(arm(i)==='B'?['catalyst.md']:[]),...('CD'.includes(arm(i))?['contract.json']:[])])fs.copyFileSync(file,dir+file);
 const extra={C:'Use api.run() once. It implements the attached deterministic contract from discovery through reporting and returns the final {state,min}.',D:'Use api.eligible() for discovery. It returns compatible routes in preference order. Use api.check(name) for one checked route, returning a verified {state,min} or null. Decide when to continue and how to report.'};
 if(extra[arm(i)])fs.appendFileSync(dir+'api.txt',extra[arm(i)]+'\n');
 fs.writeFileSync(dir+'run.mjs',"import {collect} from "+JSON.stringify(new URL('harness.mjs',import.meta.url).href)+";await collect("+i+");\n");
}
