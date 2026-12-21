import {page,source} from './page.mjs'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {views,routes} from '../world-alpha6/poses.mjs'
const json=n=>JSON.parse(read(n+'.json')),ids=[...'ABCDEF']
const html=page('A')
const imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
const license=read(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const scripts={},photos={}
const image=name=>'data:image/'+(name.endsWith('png')?'png':'jpeg')+';base64,'+read(name,'base64')
for(const id of ids){
 const body=page(id,json('attention')).split('<script type=module>')[1].split('</script>')[0]
 scripts[id]=body.replace('renderer.setSize(1536,1024)','renderer.setSize(1152,768)')+
  '\nwindow.releaseStation=()=>{renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}'
 photos[id]=Array.from({length:6},(_,i)=>image(id+i+(i?'.jpg':'.png')))
}
photos.R=[image('reference.png')]
const data={ids,scripts,photos,report:json('report'),times:json('times'),views:[...views,{at:[-2.94,10],look:[-4.97,9,1.92],vfov:55}],routes}
writeFileSync('Last-Train-6C.html',source('viewer.html')
 .replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
