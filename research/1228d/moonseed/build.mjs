// Inline the two fixed module graphs as offline browser modules. No bundler or network.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {join} from 'node:path'
const dest=process.argv[2]
if (!dest) throw Error('Specify an output directory for the two HTML exhibits')
mkdirSync(dest,{recursive:true})
const read=url=>readFileSync(url,'utf8')
function inline(url,pcb=false) {
  const src=read(url)
  if(url.pathname.endsWith('.json')) return 'export const runs='+JSON.stringify(JSON.parse(src).runs)
  return src.replace(/(\bfrom\s*)['"](\.\.?\/[^'"]+)['"]/g,(_,from,path)=>{
    if(pcb && path==='./garden.mjs' && /\/(app\.js|live\.mjs)$/.test(url.pathname))
      path='../coalescence-02/browser.mjs'
    const data=Buffer.from(inline(new URL(path,url),pcb)).toString('base64')
    return from+JSON.stringify('data:text/javascript;base64,'+data)
  })
}
for(const [html,entry,file] of [['inherited/pond.htm','inherited/ui.js','Moonseed.html'],['app.htm','app.js','The-Last-Lotus.html']]){
  const document=read(new URL(html,import.meta.url))
    .replace(/^@font-face.*$/m,'').replace(/<script>\/\*APP\*\//,()=>'<script type="module">'+inline(new URL(entry,import.meta.url)))
  writeFileSync(join(dest,file),document)
}

if(process.argv.includes('--pcb')){
  const panel=read(new URL('../coalescence-02/panel.htm',import.meta.url))
  const document=read(new URL('app.htm',import.meta.url))
    .replace(/^@font-face.*$/m,'')
    .replace('DIMENSIONALITY 10','COALESCENCE 02')
    .replace('The Last Lotus</title>','The Reflective Gem</title>')
    .replace('</nav>','</nav>'+panel)
    .replace(/<script>\/\*APP\*\//,()=>'<script type="module">'+inline(new URL('app.js',import.meta.url),true))
  writeFileSync(join(dest,'The-Reflective-Gem.html'),document)
}

if(process.argv.includes('--gpu')){
  const viewer=new URL('../coalescence-03/viewer.htm',import.meta.url)
  const page=read(viewer).replace('/*APP*/',()=>inline(new URL('viewer.mjs',viewer)))
  writeFileSync(join(dest,'Moonseed-A-Second-Light.html'),page)
}
