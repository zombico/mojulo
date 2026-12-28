// A byte count for one particular delivery format. No inference about value,
// design authorship, coverage, editing effort or performance follows from it.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {planarRate,twoLinks,composeView,resourceMargin} from '../../world/level/motion.mjs'
import {heightField} from '../../world/height-field.mjs'
import {staticSun} from '../../world/render/static-sun.mjs'
import {surfaceBudget} from '../../world/render/surface-budget.mjs'
const visit=readFileSync(new URL('../../packages/visit/kit/visit.js',import.meta.url),'utf8')
const bytes=s=>Buffer.byteLength(s)
export function measure(html){
 const parts=html.split('<script type=module>\n')
 if(parts.length!==2||!parts[0].includes(visit))throw Error('Expected a fresh two-script build with this Visit kit')
 const module=parts[1].split('</script>')[0]
 const asset=module.match(/^const DATA=(.*)$/m)?.[1]
 if(!asset)throw Error('Missing the embedded data object')
 const byModule={visit:bytes(visit)}
 const code=module.replace(asset,'')
 for(const fn of [surfaceBudget,heightField,staticSun,planarRate,twoLinks,composeView,resourceMargin]){
   const text=fn.toString()
   const count=code.split(text).length-1
   if(count>1)throw Error('Duplicate '+fn.name)
   if(count)byModule[fn.name]=bytes(text)
 }
 const shared=Object.values(byModule).reduce((a,b)=>a+b)
 const firstParty=bytes(visit)+bytes(code)
 return {hash:createHash('sha256').update(html).digest('hex'),html:bytes(html),data:bytes(asset),
   firstParty,byModule,shared,localAndGlue:firstParty-shared,percent:+(shared*100/firstParty).toFixed(2)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const files=process.argv.slice(2)
 if(!files.length)throw Error('Supply one or more fresh unminified HTML pages')
 console.log(JSON.stringify(files.map(file=>measure(readFileSync(file,'utf8'))),null,2))
}
