import {study,read,get} from './study.mjs'
import {writeFileSync} from 'node:fs'
const data=JSON.stringify({data:study(),b2:get('archive/b2'),partsB2:get('archive/shell')}).replaceAll('<','\\u003c')
const script=['const {data,b2,partsB2}='+data,read('../../robotics/01/draw.mjs'),read('model.mjs'),read('geometry.mjs'),read('app.mjs')].join('\n')
writeFileSync(process.argv[2]||'The-Same-Object.html',read('index.html').replace('<!--app-->',()=>'<script type="module">'+script+'</script>'))
