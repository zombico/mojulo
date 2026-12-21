import {page,source} from './page.mjs'
import {views,routes} from '../world-alpha6/poses.mjs'
import {readFileSync as read,writeFileSync} from 'node:fs'
const html=page()
const imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
const moduleCode=html.split('<script type=module>')[1].split('</script>')[0]
const license=read(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const image=name=>'data:image/'+(name.endsWith('png')?'png':'jpeg')+';base64,'+read(name,'base64')
const rows=views.map((_,i)=>[2,3].map(n=>image('pass'+n+'-'+i+(i?'.jpg':'.png'))))
const audit=JSON.parse(read('scores.json'))
const data={held:image('station.png'),heldScore:JSON.parse(read('station.json')).final.mae,ref:image('reference.png'),rows,audit,views,routes}
writeFileSync('Last-Train-6B.html',source('viewer.html')
 .replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*SCENE*/',()=>JSON.stringify(moduleCode).replaceAll('<','\\u003c'))
 .replace('/*DATA*/',()=>JSON.stringify(data)))
