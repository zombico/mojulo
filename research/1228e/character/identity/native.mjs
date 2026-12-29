import {worldHost} from './host.mjs'
// Trusted Westward Harbour build only. The HTML shell and code never come from a character file.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {attachProject,recoverProject,readProject} from './project.mjs'
const [source,input,active,out]=process.argv.slice(2)
const local=new URL('../portable.mjs',import.meta.url)
const {standalone}=await import(existsSync(local)?local:new URL('../../../../world/browser/portable.mjs',import.meta.url))
function payload(path){return JSON.parse(readFileSync(path,'utf8').split('id="payload">')[1].split('</script>')[0])}
const p=input.endsWith('.json')?readProject(JSON.parse(readFileSync(input,'utf8'))):recoverProject(payload(input))
const save=x=>writeFileSync(out,x,{flag:'wx'})
if(active==='extract')save(JSON.stringify(p,null,2)+'\n')
else{
 const {bundle,checkpoint}=attachProject(worldHost(payload(source).bundle,active),p,active)
 save(standalone(bundle,checkpoint))
}
