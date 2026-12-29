import {readFileSync,writeFileSync} from 'node:fs'
import {catalog} from './studies.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const data=JSON.stringify(catalog()).replaceAll('<','\\u003c')
const code=[read('tools.mjs'),'const studies='+data,read('depict.mjs'),read('lab.mjs')].join('\n')
writeFileSync(process.argv[2]||'Science-Rulers.html',read('index.html').replace('<!--lab-->',()=>'<script type="module">'+code+'</script>'))
