import fs from 'node:fs';
const dir=process.argv[2];
for(const view of ['A','B','C','D'])for(const j of [1,2]){
 const p=dir+'/'+view+j;
 fs.mkdirSync(p,{recursive:true});
 for(const f of ['api.txt','execute.txt'])fs.copyFileSync(f,p+'/'+f);
 if(view==='D')fs.copyFileSync('../skill22/task.txt',p+'/task.txt');
 else for(const f of ['SKILL.md','contract.json'])fs.copyFileSync(view+'/'+f,p+'/'+f);
}
