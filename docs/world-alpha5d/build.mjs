import {readFileSync,writeFileSync} from 'node:fs'
import {bellwaterPage} from '../world-alpha5b/capture.mjs'
import {pose} from '../world-alpha5c/pose.mjs'
import {resolveStyle} from './style.mjs'
const text=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const read=name=>JSON.parse(text(name+'.json'))
const plan=read('final'),style=read(plan.style),checks=read('holdout')
const audit=JSON.parse(readFileSync('audit.json'))
const images={},lights={},poses={}
for(const x of [...audit.frames.map(f=>Object.values(f.shots)),...audit.hidden.map(f=>[f.game,f.camera])].flat()){
 images[x.name]='data:image/jpeg;base64,'+readFileSync('shots/'+x.name+'.jpg').toString('base64')
}
for(const k of ['game','camera','shared']){
 lights[k]=[1,2,3,4,5].map(beat=>resolveStyle(style,k,beat))
 if(k!=='shared')poses[k]=plan[k].map(pose)
}
checks.forEach((c,i)=>poses['test'+i]=[1,2,3,4,5].map(beat=>pose({...c,beat})))
const {html,ledger}=bellwaterPage({seatPosts:true})
const eyes={}
for(const k of ['game','camera'])eyes[k]=audit.frames.filter(r=>r.view===k).map(r=>r.shots[k].eye)
checks.forEach((_,i)=>eyes['test'+i]=audit.hidden.filter(r=>r.i===i).map(r=>r.game.eye))
const bridge=ledger.show.map(row=>Object.fromEntries([...'WHLCR'].map(id=>[id,row[id][2]])))
const {palette}=read('../world-alpha5/direction')
const imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
const moduleCode=html.split('<script type=module>')[1].split('</script>')[0]
const license=readFileSync(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const data={eyes,bridge,palette,plan,images,poses,lights,checks,verdict:text('verdict.md'),log:text('log.md')}
writeFileSync('Two-Views.html',text('viewer.html')
 .replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*SCENE*/',()=>JSON.stringify(moduleCode).replaceAll('<','\\u003c'))
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
