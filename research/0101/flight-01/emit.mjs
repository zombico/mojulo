import {rehearsalSource} from './trial.mjs'
import {control} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]||'/tmp/fl01'
const read=path=>readFileSync(path,'utf8')
const src=name=>read(new URL(name,import.meta.url))
const three=control+'/public/vendor/three/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(read(three+'three.core.min.js')),three:url(read(three+'three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const data=id=>read(out+'/'+id+'.json').replaceAll('<','\\u003c')
// Only these reviewed local goal functions are shipped for live scoring.
const judges=[]
for(const name of ['tide','cirrus','ember']){
 const a=(await import('./'+name+'-final.mjs')).default
 judges.push('{earth:function '+a.earth.goal.toString()+',space:function '+a.space.goal.toString()+'}')
}
const html=src('panel.html')+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
 '<script type="module">import * as T from "three";\nconst desk='+rehearsalSource()+';\nconst study='+data('data')+', art='+data('craft')+';\n'+
 'const judges=['+judges.join(',')+'];'+src('landscape.js')+'\n'+src('controls.js')+'\n</script>\n<!-- '+read(three+'LICENSE')+' -->\n</body></html>'
writeFileSync(out+'/Flight-01.html',html)
console.log(html.length)
