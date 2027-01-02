import {readFileSync as readFile,writeFileSync as write} from 'node:fs'
const src=n=>readFile(n,'utf8'),json=n=>JSON.parse(src(n+'.json'))
const b64=n=>readFile(n).toString('base64')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const imports={'three-core':url(src('three/three.core.min.js')),three:url(src('three/three.module.min.js').replaceAll('./three.core.min.js','three-core'))}
const outfits=Object.fromEntries(['artesia','road','carys','captain','escort','ramba'].map(k=>[k,b64('cast/'+k+'.gz')]))
const input=JSON.stringify({outfits,motion:json('motion'),f:json('facts'),art:b64('heroine.png'),atlas:b64('kingdom.png')}).replaceAll('<','\\u003c')
const logic=['kernel.mjs','study.mjs','ceres.mjs','kingdom.mjs','performance.js','coast.js','game.js'].map(n=>src(n).replace(/^import .*$/gm,'')).join('\n')
write('Artesia-05.html',src('panel.html')+'\n<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">import * as T from "three";\nconst {outfits,motion,f,art,atlas}='+input+';\n'+logic+'\n</script>\n<!-- '+src('three/LICENSE')+'\n'+src('NOTICE')+' -->\n</html>')
