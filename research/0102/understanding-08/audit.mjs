// Reuse the 07 arithmetic, pixel, link and archive checks unchanged.
// Present the two histories through a disposable layout for the older auditor.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(process.argv[2]),read=p=>JSON.parse(readFileSync(resolve(root,p)));
const scratch=mkdtempSync(resolve(tmpdir(),'check-periods-'));
try{
  const cases=read('cases.json');
  for(const [medium,history] of Object.entries(read('seed.json'))){
    const dir=resolve(scratch,medium);
    mkdirSync(dir);
    writeFileSync(resolve(dir,'seed.json'),JSON.stringify({refs:history.refs,times:[0]}));
    symlinkSync(resolve(root,'studio/work-v1'),resolve(dir,'work-v1'),'dir');
    for(const [seat,[m,task]] of Object.entries(cases)){
      if(m!==medium||task!=='safe'||read(seat+'/log.json')[5]?.exit!==0||!read(seat+'/reply6.txt').saved)continue;
      symlinkSync(resolve(root,seat),resolve(scratch,m==='dispatch'?'ash':'sun'),'dir');
    }
  }
  const script=fileURLToPath(new URL('../understanding-07/audit.mjs',import.meta.url));
  const data=JSON.parse(execFileSync(process.execPath,[script,scratch]));
  for(const report of Object.values(data))delete report.buildMs;
  console.log(JSON.stringify(data,null,2));
}finally{rmSync(scratch,{recursive:true,force:true})}
