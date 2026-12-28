// Inline the two fixed module graphs as offline browser modules. No bundler or network.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {join} from 'node:path'
const dest=process.argv[2]
if (!dest) throw Error('Specify an output directory for the two HTML exhibits')
mkdirSync(dest,{recursive:true})
const read=url=>readFileSync(url,'utf8')
function inline(url) {
  const src=read(url)
  if(url.pathname.endsWith('.json')) return 'export const runs='+JSON.stringify(JSON.parse(src).runs)
  return src.replace(/(\bfrom\s*)['"](\.\.?\/[^'"]+)['"]/g,(_,from,path)=>{
    const data=Buffer.from(inline(new URL(path,url))).toString('base64')
    return from+JSON.stringify('data:text/javascript;base64,'+data)
  })
}
for(const [html,entry,file] of [['inherited/pond.htm','inherited/ui.js','Moonseed.html'],['app.htm','app.js','The-Last-Lotus.html']]){
  const document=read(new URL(html,import.meta.url))
    .replace(/^@font-face.*$/m,'').replace(/<script>\/\*APP\*\//,()=>'<script type="module">'+inline(new URL(entry,import.meta.url)))
  writeFileSync(join(dest,file),document)
}
