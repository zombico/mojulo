import {formationSource} from './trial.mjs'
import {control} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]
const read=path=>readFileSync(path,'utf8')
const src=name=>read(new URL(name,import.meta.url))
const three=control+'/public/vendor/three/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(read(three+'three.core.min.js')),three:url(read(three+'three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const data=id=>read(out+'/'+id+'.json').replaceAll('<','\\u003c')
const [header,...rows]=read(out+'/results.csv').trim().split('\n').map(l=>l.split(','))
const results=rows.map(row=>Object.fromEntries(row.map((v,i)=>[header[i],v===''?null:isNaN(+v)?v:+v])))
const html=src('panel.html')+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
 '<script type="module">import * as T from "three";\nconst desk='+formationSource()+';\nconst study='+data('specs')+', art='+data('craft')+';\n'+
 'const results='+JSON.stringify(results)+';\n'+src('../flight-01/landscape.js')+'\n'+src('scene.js')+'\n'+src('controls.js')+'\n</script>\n<!-- '+read(three+'LICENSE')+' -->\n</body></html>'
writeFileSync(out+'/Flight-04.html',html)
console.log(html.length)
