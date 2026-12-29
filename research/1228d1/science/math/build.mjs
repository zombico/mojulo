import {readFileSync,writeFileSync} from 'node:fs'
import {catalog} from '../rulers/studies.mjs'
const load=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const ledger=JSON.parse(load('../unasked/record.json'))
const data=JSON.stringify({studies:catalog(),ledger}).replaceAll('<','\\u003c')
const program=[load('../rulers/tools.mjs'),load('../unasked/world.mjs'),load('turns.mjs'),
  'const {studies,ledger}='+data,load('graph.mjs'),load('viewer.mjs')].join('\n')
writeFileSync(process.argv[2]||'Science-Math.html',load('index.html').replace('<!--viewer-->',()=>'<script type="module">'+program+'</script>'))
