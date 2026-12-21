import {page,read} from './page.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const html=page()
const imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
const license=readFileSync(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const script=html.split('<script type=module>')[1].split('</script>')[0]
const runs=JSON.parse(readFileSync('trace.json')),results=JSON.parse(readFileSync('results.json'))
const images={}
for(const [j,r] of runs.entries()){
 const ticks=[...results[j].changes.map(c=>c.tick-1),r.fixed.worst]
 for(const i of ticks)for(const m of [r.truth[i],r.adaptive.log[i].mask,r.fixed.log[i].mask]){
  const key=j+'-'+i+'-'+m
  images[key]='data:image/jpeg;base64,'+readFileSync(key+'.jpg','base64')
 }
}
writeFileSync('Intervals.html',read('viewer.html').replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*DATA*/',()=>JSON.stringify({images,script,runs,results}).replaceAll('<','\\u003c')))
