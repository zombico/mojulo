import {readFileSync as read,writeFileSync} from 'node:fs'
import {page,source} from './page.mjs'
import {views,routes} from '../world-alpha6/poses.mjs'
const json=n=>JSON.parse(read(n+'.json'))
const image=name=>'data:image/png;base64,'+read(name,'base64')
const inputs=JSON.parse(source('findings.json'))
const data={inputs,ledger:{...json('review'),assembly:json('assembly')},views:[...views,{at:[-2.94,10],look:[-4.97,9,1.92],vfov:55}],routes,scripts:{},images:{R:image('reference.png')}}
let imports
for(const id of 'FG'){
 const html=page(id,json('attention'))
 imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
 const body=html.split('<script type=module>')[1].split('</script>')[0]
 data.scripts[id]=body.replace('renderer.setSize(1536,1024)','renderer.setSize(1152,768)')+
 '\nwindow.releaseStation=()=>{renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}'
}
for(const id of 'ACFG')data.images[id]=image(id+'0.png')
const license=read(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
writeFileSync('Last-Train-6D.html',source('viewer.html')
 .replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
