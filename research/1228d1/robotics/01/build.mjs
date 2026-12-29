import {lowerOnly} from './level.mjs'
import {read,results,protocol} from './score.mjs'
import {writeFileSync} from 'node:fs'
const all=['before','after'].flatMap(results)
const payload=JSON.stringify({all,diagnostic:all.slice(0,3).map(e=>lowerOnly(e.id)),protocol,field:read('field.md')}).replaceAll('<','\\u003c')
const js=['const data='+payload,read('world.mjs'),read('draw.mjs'),read('view.mjs')].join('\n')
writeFileSync(process.argv[2]||'The-Body-That-Wasnt-Asked-For.html',read('index.html').replace('<!--bundle-->',()=>'<script type="module">'+js+'</script>'))
