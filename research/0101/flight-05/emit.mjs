import {pursuitSource,craft,first,pilots as final} from './trial.mjs'
import {control} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]
const read=path=>readFileSync(path,'utf8'),src=name=>read(new URL(name,import.meta.url))
const three=control+'/public/vendor/three/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(read(three+'three.core.min.js')),three:url(read(three+'three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const meshes=JSON.parse(read(out+'/craft.json'))
const art=Object.fromEntries(craft.map(c=>[c.frame,meshes[c.frame]]))
const pilots={...final}
for(const [name,fn] of Object.entries(first)){
 pilots[name+'Draft']=fn
}
const source=Object.entries(pilots).map(([n,fn])=>n+':'+fn.toString()).join(',\n')
const html=src('panel.html')+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
 '<script type="module">import * as T from "three";\nconst desk='+pursuitSource()+';\nconst craft='+JSON.stringify(craft)+', art='+JSON.stringify(art)+';\n'+
 'const pilots={'+source+'};\n'+src('../flight-01/landscape.js')+'\n'+src('scene.js')+'\n'+src('controls.js')+'\n</script>\n<!-- '+read(three+'LICENSE')+' -->\n</body></html>'
writeFileSync(out+'/Flight-05.html',html)
console.log(html.length)
