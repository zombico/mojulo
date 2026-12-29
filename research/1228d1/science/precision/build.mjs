import {readFileSync,writeFileSync} from 'node:fs'
import {catalog} from '../rulers/studies.mjs'
import {collect,matched,frame,observe} from './experiment.mjs'
const get=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const studies=catalog(),data=collect(studies)
const traces=studies.map(t=>t.runs[1])
const ranges=studies.map(frame)
const extra=studies.map(study=>observe(study,1,Array.from({length:257},(_,i)=>(i+.5)/257-.5)))
const followup=matched(studies,data.pilot)
const core=['../rulers/tools.mjs','../../../../world/render/surface-budget.mjs','protocol.mjs','agent.mjs',
  'experiment.mjs','../rulers/depict.mjs'].map(name=>get(name).replace(/^import .*$/gm,'')).join('\n')
const record=JSON.stringify({data,traces,ranges,extra,followup}).replaceAll('<','\\u003c')
const source=core+'\nconst {data,traces,ranges,extra,followup}='+record+'\n'+get('ui.mjs')
writeFileSync(process.argv[2]||'Price-of-Precision.html',get('index.html').replace('<!--bundle-->',()=>'<script type="module">'+source+'</script>'))
