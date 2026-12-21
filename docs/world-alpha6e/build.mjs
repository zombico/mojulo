import {page} from './trial.mjs'
import {source} from './page.mjs'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {views,routes} from '../world-alpha6/poses.mjs'
const audit=JSON.parse(read('record.json'))
const scripts={},full={},crops={}
let imports
for(const id of ['base','trial']){
 const html=page(id)
 imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
 const body=html.split('<script type=module>')[1].split('</script>')[0]
 scripts[id]=body.replace('renderer.setSize(1536,1024)','renderer.setSize(1152,768)')+
 '\nwindow.releaseStation=()=>{renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}'
}
const png=buf=>'data:image/png;base64,'+buf.toString('base64')
for(const k of Object.keys(audit.rows)){
 if(['reference','base','poolLarge','exposure'].includes(k))full[k]=png(read(k+'.png'))
 crops[k]=audit.specs.map(({region:[x,y,u,v]})=>png(execFileSync('convert',[k+'.png','-crop',(u-x)+'x'+(v-y)+'+'+x+'+'+y,'+repage','png:-'])))
}
const license=read(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const data={audit,scripts,full,crops,views:[...views,{at:[-2.94,10],look:[-4.97,9,1.92],vfov:55}],routes}
writeFileSync('Last-Train-6E.html',source('viewer.html').replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
