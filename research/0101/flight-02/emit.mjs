import {approachSource} from './trial.mjs'
import {control} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]||'/tmp/fl02'
const read=path=>readFileSync(path,'utf8')
const src=name=>read(new URL(name,import.meta.url))
const three=control+'/public/vendor/three/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(read(three+'three.core.min.js')),three:url(read(three+'three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const data=id=>read(out+'/'+id+'.json').replaceAll('<','\\u003c')
// Only bundle the nine reviewed, local pilot modules. The extra gust starts run on demand.
const pilots=['tide','cirrus','ember'].map(id=>'{' + ['first','final','contrast'].map(k=>
 k+':(()=>{'+src(id+'-'+k+'.mjs').replace('export default','return')+'\n})().play').join(',')+'}')
const html=src('panel.html')+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
 '<script type="module">import * as T from "three";\nconst desk='+approachSource()+';\nconst study='+data('data')+', art='+data('plane')+';\n'+
 'const policies=['+pilots.join(',')+'];\n'+src('landscape.js')+'\n'+src('controls.js')+'\n</script>\n<!-- '+read(three+'LICENSE')+' -->\n</body></html>'
writeFileSync(out+'/Flight-02.html',html)
console.log(html.length)
