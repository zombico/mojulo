// Exercise the trusted Harbour distribution offline using its own browser runtime.
// Extract dependencies only to a fresh temporary directory. Do not pass player HTML here.
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
export async function trustedRuntime(filename){
 const {bundle:{modules}}=JSON.parse(readFileSync(filename,'utf8').split('id="payload">')[1].split('</script>')[0])
 const tmp=mkdtempSync(join(tmpdir(),'high-pass-'))
 const files=new Map()
 function unpack(name){
  if(files.has(name))return files.get(name)
  const file=join(tmp,files.size+'.mjs')
  files.set(name,pathToFileURL(file).href)
  const source=modules[name].replace(/@embedded\/([\w./-]+)/g,(_,k)=>unpack(k))
  writeFileSync(file,source)
  return files.get(name)
 }
 try{return await import(unpack('world/browser/runtime.mjs'))}
 finally{rmSync(tmp,{recursive:true,force:true})}
}
