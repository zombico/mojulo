import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const file=p=>new URL(p,import.meta.url)
const read=url=>readFileSync(url,'utf8')
function inline(url){
  if(url.pathname.endsWith('.json'))return 'export const results='+read(url)
  return read(url).replace(/(\bfrom\s*)['"](\.\.?\/[^'"]+)['"]/g,(_,prefix,path)=>
    prefix+JSON.stringify('data:text/javascript;base64,'+Buffer.from(inline(new URL(path,url))).toString('base64')))
}
const dir=process.argv[2]
if(!dir)throw Error('Specify an output directory')
mkdirSync(dir,{recursive:true})
const page=read(file('viewer.htm')).replace('/*APP*/',()=>inline(file('viewer.mjs')))
writeFileSync(join(dir,'Moonseed-The-Paper-Lantern.html'),page)
