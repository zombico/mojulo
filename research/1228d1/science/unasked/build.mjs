import {readFileSync,writeFileSync} from 'node:fs'
import {summary} from './bench.mjs'
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const ledger=JSON.parse(file('record.json'))
const stats=ledger.entries.map(summary)
const notes=ledger.entries.map(x=>file('submissions/'+x.name+'.md'))
const data=JSON.stringify({ledger,stats,notes,brief:file('brief.md')}).replaceAll('<','\\u003c')
const program=file('world.mjs')+'\nconst {ledger,stats,notes,brief}='+data+'\n'+file('lab.mjs')
writeFileSync(process.argv[2]||'Lantern-Channel.html',file('index.html').replace('<!--program-->',()=>'<script type="module">'+program+'</script>'))
