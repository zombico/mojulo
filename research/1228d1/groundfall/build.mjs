import {wire} from './wire.mjs'
import {revise} from './revise.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
import {revisionProject,projectCLI} from './project.mjs'
const src=read('Anika-06.html')
const defaults=JSON.parse(src.split('const recipe=')[1].split(',bank=')[0])
Object.assign(defaults,{actor:'Ren',finish:'leg',yaw:-32,light:-32,zoom:10,guides:true,response:1,lift12:0,toe:6,stride:420,outward:0,shift14:1,clear14:64,yield14:1,release:40,extension:1,pressure:1,mirror:false,form:1,pivot:1,depth11:1,stance:1,travel:1,lift:1,version:'14',link:1,turnAmount:32,bendAmount:15,view:'single',clip:'first',t:1.86,breath:1,ribs:0,hips:0,lock:false})
function recipeFor(spec,prior={}){
 const r={...defaults,...prior,...spec}
 if(!['Anika','Erik','Ren'].includes(r.actor)||!['breath','turn','reach','brace','settle','sweep','twist','bend','spiral','squat','shift','drive','rise','push','calf','roll','cut','first','long','diagonal','soft'].includes(r.clip)||!['pair','single','legacy'].includes(r.view)||!['tie','bob','off'].includes(r.hair)||typeof r.high!=='boolean')throw Error('Invalid scene')
 for(const [k,a,b] of [['stride',300,540],['clear14',32,104],['outward',0,150],['shift14',0,1.15],['yield14',0,1.5],['link',0,1.35],['turnAmount',0,42],['bendAmount',0,18],['travel',0,1.3],['lift',0,1.3],['ribs',-20,20],['hips',-20,20],['yaw',-180,180],['light',-85,85],['gain',0,1.35],['t',0,4.4],['relief',0,1.5],['bridge',0,1.4],['power',0,1.5],['delay',0,.35],['flare',.7,1.3],['fold',0,1.4],['zoom',0,11],['release',0,47],['extension',0,1],['pressure',0,1.25],['toe',0,25],['lift12',-120,120],['response',0,1.2],['depth11',0,1.1],['pivot',0,1.2],['form',0,1.4],['stance',.7,1.3],['breath',0,1.5]])if(!Number.isFinite(r[k])||r[k]<a||r[k]>b)throw Error('Outside range '+k)
 return r
}
function build(recipe){
let js=src.split('<script type=module>')[1].split('</script>')[0]
js=js.slice(0,js.lastIndexOf('packed=actor.mesh'))+read('stage14.js')+'\n'+read('stage.js')+'\n'+read('cases.mjs').replace('export const','const')+'\n'+read('panel.js')+'\n'+read('viewer.js')
const sw=(a,b)=>{if(!js.includes(a))throw Error(a);js=js.replace(a,()=>b)}
js=js.replace(/const recipe=.+?,bank=/,()=> 'const recipe='+JSON.stringify(recipe)+',bank=')
sw('const actors=[actor],orbit=[orbitData],maps=[tattoo],skinRecipes=[actor.stats]',`const {atlas,people}=${read('subjects.json')}
const actors=[actor,...people],orbit=[orbitData,{setback:9},{setback:9}],maps=[tattoo,tattoo,tattoo],skinRecipes=actors.map(p=>p.stats)`)
sw('const unpack=s=>',`const img7=new Image();img7.src='data:image/png;base64,'+atlas;await img7.decode()
const unpack=s=>`)
sw('vec3 sampleRef(vec2 p){return texture(img,p/vec2(512.,512.)).rgb;}','uniform float male07;vec3 sampleRef(vec2 p){return texture(img,p/(male07>.5?vec2(1536.,1024.):vec2(512.,512.))).rgb;}')
sw('gl.activeTexture(gl.TEXTURE2);',`const original07=gl.getParameter(gl.TEXTURE_BINDING_2D),maleTex=gl.createTexture()
gl.bindTexture(gl.TEXTURE_2D,maleTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img7);gl.generateMipmap(gl.TEXTURE_2D)
gl.activeTexture(gl.TEXTURE2);`)
sw("gl.uniform1f(loc('newHair'),1)",`gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,subject?maleTex:original07)
 gl.uniform1f(loc('male07'),+!!subject)
 gl.uniform1f(loc('newHair'),subject?0:1)`)
sw('if(kind==4.&&newHair<.5){','if(kind==4.&&newHair<.5&&style!=3){')
sw("+(cfg.hair==='tie')","+(!subject&&cfg.hair==='tie')")
sw("loc('ink'),+$('grain').checked","loc('ink'),subject?0:+$('grain').checked")
sw("const groomed=cfg.hair==='tie'?tied03():groom02();","const groomed=subject?groom(subject,3,1):cfg.hair==='tie'?tied03():groom02();")
sw('const count=groomed.steps[3];','const count=subject?groomed.hair.size:groomed.steps[3];')
sw('const arr=new Float32Array(1150000),indices=new Uint32Array(350000)','const arr=new Float32Array(3000000),indices=new Uint32Array(1200000)')
sw("const sig=cfg.flare+'/'+cfg.fold","const sig=subject+'/'+cfg.flare+'/'+cfg.fold")
sw('upload(earMesh05,v,f)','if(subject)for(let i=0;i<v.length;i+=10){v[i]*=subject===1?1.055:1.027;v[i+2]=(v[i+2]+14)*1.09-15}\n  upload(earMesh05,v,f)')
sw('let pattern6,body6,coarse6',read('shape.mjs').replace('export function','function')+'\nlet pattern6,body6,coarse6,person6=-1')
sw('if(!pattern6){pattern6=pattern06();coarse6=pattern06(2);body6=buffer()}','if(person6!==subject){pattern6=fitFrame07(pattern06(),subject);coarse6=fitFrame07(pattern06(2),subject);if(!body6)body6=buffer();person6=subject}')
sw('const tag=[playing,','const tag=[subject,playing,')
sw('revised?form06():form04(true)','form06()')
sw("loc('body06'),+revised","loc('body06'),1")
sw("loc('chinBlend'),1","loc('chinBlend'),subject===1?.4:1")
sw('vec3 warp=vec3(.068,.137,.157)*', 'vec3 warp=(male07>.5?vec3(.117,.143,.177):vec3(.068,.137,.157))*')
sw('const recipe=',"const names07=['Anika','Erik','Ren'];const recipe=")
sw("packed=actor.mesh\nawait load(0);cast[0].patch=fit(cast[0],profiles[0])",`for(let i=0;i<3;i++){packed=actors[i].mesh;await load(i);cast[i].patch=fit(cast[i],profiles[i])}`)
sw('Object.assign(cfg,opts)',`Object.assign(cfg,opts)
 subject=names07.indexOf(cfg.actor)
 for(const b of document.querySelectorAll('[data-actor]'))b.setAttribute('aria-pressed',b.dataset.actor===cfg.actor)
 $('actorTitle').textContent=cfg.actor
 $('hair').options[0].textContent=subject?'Short hair':'Hair up'
 $('hair').options[1].hidden=!!subject
 if(subject&&cfg.hair==='bob')cfg.hair='tie'`)
sw("$('reset').click()",`for(const el of document.querySelectorAll('[data-actor]'))el.onclick=()=>{pause();display({actor:el.dataset.actor})}
$('reset').click()`)
const join=read('join.mjs').replaceAll('export function','function')
sw('let pattern6,body6,coarse6',`const {adaptSkull07,join07,finish07}=(()=>{${join}\nreturn {adaptSkull07,join07,finish07}})()
let shared07
function weld07(){
 if(!shared07)shared07=buffer()
 const key=[subject,playing,cfg.clip,cfg.t,cfg.high,cfg.power,cfg.delay,cfg.breath,cfg.relief,cfg.finish].join('/')
 if(shared07.key!==key){
  const person=cast[subject],lod=playing?2:1
  if(!person.skull07)person.skull07=adaptSkull07(person)
  if(!person.join07)person.join07=[]
  let mesh=person.join07[lod]
  if(!mesh)mesh=person.join07[lod]=join07(person.skull07,fitFrame07(pattern06(lod),subject))
  pose06(mesh.body,motion04,perform04(cfg.t),{...cfg,plain:['clay','grid','map','paths','bridge','leg'].includes(cfg.finish)})
  const {v,f}=finish07(mesh)
  upload(shared07,v,f);shared07.key=key
 }
 return shared07
}
let pattern6,body6,coarse6`)
sw('const weight=s(42,146,d),anchor=', 'const weight=s(42,146,d)*(mesh.joined?s(0,44,k):1),anchor=')
sw('const under=16.4*b((d-85)/16)+6.7*b((d-95)/11)','const under=mesh.joined?0:16.4*b((d-85)/16)+6.7*b((d-95)/11)')
sw('const muscle=cfg.relief*','const muscle=(mesh.joined?s(0,21,k):1)*cfg.relief*')
sw('frontNeck*14*pitch','(mesh.joined?s(0,25,k):1)*frontNeck*14*pitch')
sw('const carry=1-.85*s(68,372,d)','const carry=1-.85*s(68,372,d)*(mesh.joined?s(0,45,k):1)')
sw('out float K,J;', 'flat out float K;out float J;')
sw('in float K,J;', 'flat in float K;in float J;')
sw('remodel?[person.face05,auricle05(),form06()]:[person.mesh,form04(active)]','revised?[weld07(),auricle05()]:[person.face05,auricle05(),form06()]')

revise(sw,read)
js=wire(js,read)
const page=read('page.html').replace('<!--studio-->',()=>'<script type=module>\n'+js+'\n</script>')
return page
}
const page='Character-14.html'
const project=revisionProject({format:'1228c.realistic.14',page,recipeFor,build})
if(process.argv[2])projectCLI(project)
else writeFileSync(page,build(recipeFor({})))
