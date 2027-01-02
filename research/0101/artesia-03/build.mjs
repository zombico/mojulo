import {readFileSync as read,writeFileSync as write} from 'node:fs'
const src=n=>read(n,'utf8'),json=n=>JSON.parse(src(n+'.json'))
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(src('three/three.core.min.js')),three:url(src('three/three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const routes=Object.fromEntries(['reed','gull','coral'].map(n=>[n,json(n)]))
const payload=JSON.stringify({routes,f:json('facts'),results:json('results')}).replaceAll('<','\\u003c')
const motion=json('motion')
const outfits=Object.fromEntries(Object.keys(json('cast')).map(k=>[k,read('cast/'+k+'.gz').toString('base64')]))
write('Artesia-03.html',src('panel.html').replace('ART_SLOT',src('painting.html').replace('ART_IMAGE',read('plate.png').toString('base64')))+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import * as T from "three";\nconst {routes,f,results}='+payload+';\n'+'const outfits='+JSON.stringify(outfits)+',motion='+JSON.stringify(motion)+';\n'+['performance.js','kernel.mjs','study.mjs','world.mjs','scene.js','play.js'].map(src).join('\n')+'\n</script>\n<!-- '+src('three/LICENSE')+'\n'+src('NOTICE')+' -->\n</body></html>')
