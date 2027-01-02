import {approachSource,compare,pilots,fitLanding,fleet} from './trial.mjs'
import {control} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const out=process.argv[2]
const read=path=>readFileSync(path,'utf8')
const src=name=>read(new URL(name,import.meta.url))
const three=control+'/public/vendor/three/'
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(read(three+'three.core.min.js')),three:url(read(three+'three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const data=JSON.parse(read(out+'/data.json'))
const policies=pilots.map(id=>'{' + ['final','contrast'].map(k=>
 (k==='final'?'late':'low')+':(()=>{'+src('../flight-02/'+id+'-'+k+'.mjs').replace('export default','return')+'\n})().play').join(',')+'}')
const fields=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.fields]))
const scores={}
for(const line of read(out+'/results.csv').trim().split('\n').slice(1)){
 const [wind,start,pilot,craft,mode,outcome]=line.split(',')
 if(wind==='gust'&&['fit','descent'].includes(mode)){
  const key=[pilots.indexOf(pilot),fleet.indexOf(craft),mode].join('/')
  ;(scores[key]??=[])[+start]=outcome
 }
}
const html=src('panel.html')+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
 '<script type="module">import * as T from "three";\nconst desk='+approachSource()+';\nconst approach=desk,art='+read(out+'/models.json')+';\n'+
 'const fields='+JSON.stringify(fields)+',fleet='+JSON.stringify(fleet)+',policies=['+policies.join(',')+'];\n'+
 'const clamp=(x,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,x));\n'+fitLanding+'\n'+compare+'\n'+
 'const scores='+JSON.stringify(scores)+';\n'+src('paint.js')+"\nfor(const model of art.slice(1))model.finish=fleetPaint;\n"+src('../flight-02/landscape.js')+'\n'+src('controls.js')+'\n</script>\n<!-- '+read(three+'LICENSE')+' -->\n</body></html>'
writeFileSync(out+'/Flight-03.html',html)
console.log(html.length)
