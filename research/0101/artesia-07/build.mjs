import {bendTable} from './stem.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const src=p=>readFileSync(p,'utf8'),prev=n=>src('base/'+n)
// Keep packed meshes out of source edits and restore their bytes once.
const payload=[]
const base=prev('Artesia-06.html').split('\n').map(line=>line.length>100000?'__BUNDLE_'+(payload.push(line)-1)+'__':line).join('\n')
function patch(doc,a,b){
 if(doc.split(a).length!==2)throw Error('Unexpected base '+a.slice(0,72))
 return doc.replace(a,()=>b)
}
let page=patch(base,'<title>Fable of Artesia · Storm Reef</title>','<title>Fable of Artesia · People of Lagoona</title>')
page=patch(page,'new T.MeshLambertMaterial({color:c,flatShading:true})','new T.MeshLambertMaterial({color:c,flatShading:false})')
page=patch(page,'new T.SphereGeometry(1,12,9)','new T.SphereGeometry(1,18,13)')
page=patch(page,'new T.CylinderGeometry(ratio,1,1,n)','new T.CylinderGeometry(ratio,1,1,n===10?18:n)')
page=patch(page," const dragons=Object.keys(shrines).filter(k=>k!=='storm').map(drake)"," let dragons")
page=patch(page,"  for(const d of dragons){","  dragons??=Object.keys(shrines).filter(k=>k!=='storm').map(drake)\n  for(const d of dragons){")
page=patch(page,'function coast(canvas){',src('light.js')+'\nfunction coast(canvas){')
page=patch(page,'function renderVault(s,mode,clock,title){',src('stormlight.js')+'\nfunction renderVault(s,mode,clock,title){')
page=patch(page,' renderer.render(vault,camera)',' lightReef9(s,clock,done,title,bright)')
// Defer construction of the two earlier campaign worlds until the first visit.
page=patch(page,"function coast(canvas){\n const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})",
 `function coast(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 let worlds
 const ready=()=>worlds??=buildCoast(canvas,renderer)
 return {renderer,draw:(...args)=>ready().draw(...args),xy:(...args)=>ready().xy(...args)}
}
function buildCoast(canvas,renderer){`)
page=patch(page,'<main id="stage">',src('story.html')+src('spar.html')+src('yard.html')+src('studio.html')+src('way.html')+'\n<main id="stage">')
page=patch(page,'return {draw,xy}', 'return {draw,xy,renderer}')
page=patch(page,'function draw(){coastView.draw(game,mode,now,opening)}\ndraw()', 'function draw(){coastView.draw(game,mode,now,opening)}')
page=patch(page,'window.onkeydown=e=>{',`window.onkeydown=e=>{if(shore.active)return;
 if(!e.altKey&&!e.metaKey&&!e.ctrlKey&&e.key.toLowerCase()==='b'){
   e.preventDefault();if(!e.repeat)shore.changeAttire();return
 }`)
page=patch(page,"else play('idle',t/150,true,t,0)",`else play('idle',t/150,true,t,0)
   if(main&&(key==='road'||key==='artesia'))shore.guard8(player,o,t,draw)`)
page=patch(page,'<kbd>J</kbd> Sword','<kbd>B</kbd> Attire　<kbd>J</kbd> Sword')
page=patch(page,'window.onblur=()=>{keys={};','window.onblur=()=>{if(shore.active)return;keys={};')
page=patch(page,'function loop(ts){','function loop(ts){\n if(shore.active){shore.frame(ts);requestAnimationFrame(loop);return}')
page=patch(page,'<button id="survey">','<button id="island">Lagoona</button><button id="survey">')
page=patch(page,'const pulse=facet(vault,',src('reef-shots.js')+'\nconst pulse=facet(vault,')
page=patch(page,' camera.updateMatrixWorld()\n liquid.uniforms.time.value=clock',' vaultLens9(s,x,y,z)\n camera.updateMatrixWorld()\n liquid.uniforms.time.value=clock')
page=patch(page,'const escape=done&&r.flight!=null?', "const escape=story9.shot?.id==='freed'?(story9.shot.n===0?0:story9.shot.u):done&&r.flight!=null?")
// The drake faces into the room. Climb above the player and clear the
// arch instead of receding through the stone rose behind the chains.
page=patch(page,'wyrm.position.z-=escape*15','wyrm.position.z+=escape*14')
// Keep shrine rewards, progression and collision data from AR06.
function section(doc,start,end,next){
 const a=doc.indexOf(start),b=doc.indexOf(end,a+1)
 if(a<0||b<a||a!==doc.lastIndexOf(start))throw Error('Unexpected section '+start)
 return doc.slice(0,a)+next+'\n'+doc.slice(b)
}
page=patch(page,' function drake(id){',src('tidekin.js')+'\n function drake(id){')
page=section(page,"  const belly=id==='crown'","  const crystal=gem(world",`
  const {wings,heads,collar,breathe}=tidekin(id,body,coat)
  body.scale.setScalar(id==='crown'?1.25:1)`)
page=patch(page,"return {id,body,wings,heads,collar,crystal","return {id,body,wings,heads,collar,breathe,crystal")
page=patch(page,'d.wings.forEach(g=>g.rotation.z=.27*Math.sin(ct*2.7))','if(d.body.visible)d.breathe(ct)')
page=section(page,'wyrm.scale.setScalar(1.31)','// A chain at a time', 'wyrm.scale.setScalar(1.26)\n'+src('moorings.js'))
page=section(page,' tempest.wings.forEach',' knot.visible=bossStage',` const a9=story9.shot,plea=a9?.id==='salt'&&a9.n===1?a9.pulse:0
 tempest.breathe(clock,escape,plea)
 tempest.heads[0].rotation.x=(title?.12:.27)+.077*Math.sin(clock*1.9)+((a9?.id==='freed'&&a9.n===0)?.145*Math.sin(Math.PI*a9.u):0)-.21*escape-.1*plea
 tempest.heads[0].rotation.y=a9?.id==='portrait'?.15+.175*Math.sin(clock*.47):title?.28:a9?.id==='freed'?-.16+.46*escape:a9?.id==='salt'?.19:Math.atan2(x,z+42.35)*.36
 clasp9.visible=tempest.collar.visible=bossStage<3
 cords.forEach((o,i)=>{o.visible=i>=bossStage;if(o.visible)o.userData.hang()})`)
page=patch(page,'function loop(ts){\n if(shore.active)',`function loop(ts){
 if(story9.shot){story9.frame(ts);requestAnimationFrame(loop);return}
 if(shore.active)`)
page=patch(page,'function tick(i){\n const prev=',`function tick(i){
 if(story9.shot)return
 const seen9=game.reef.seen,inside9=game.reef.inside,free9=game.has('storm')
 const prev=`)
page=patch(page,' if(game.t%180===1',` if(!screening){
  if(!inside9&&!(seen9&1)&&game.reef.inside&&!game.has('storm'))cutReef9('salt')
  if(!free9&&game.has('storm')&&game.reef.inside)cutReef9('freed')
 }
 if(game.t%180===1`)
page=patch(page," save();render()\n}\nel('begin')",` save();render()
 if(dive)cutReef9("salt")
}
el('begin')`)
page=patch(page,'window.onblur=()=>{if(shore.active)return;', 'window.onblur=()=>{if(shore.active||story9.shot)return;')
page=patch(page,'window.review={get game()',src('story.js')+`
function cutReef9(id){
 const epoch=now
 story9.start(id,()=>coastView.draw(game,mode,epoch+story9.shot.t*1000,false),()=>{
  if(id==='freed')game.reef.flight=-1000
  render()
 })
}
window.review={get game()`)
page=patch(page,'function begin(resume=false,dive=false){','function begin(resume=false,dive=false,confirmed=false){')
page=patch(page,'if(!resume&&stored&&!confirm(', 'if(!resume&&!confirmed&&stored&&!confirm(')
page=patch(page,'Lightning drains from the last brass chain. The drake unfurls its wings. You take the storm shard. A current rises south of the broken knot.', 'The three flashes fall silent. A storm shard lies in the opened clasp. A current rises south of the broken knot.')
page=patch(page,'function figurePlayer(parent,id){',"function figurePlayer(parent,id,role=id){")
page=patch(page,'function character(type,below=false){',"function character(type,below=false,role='carys'){")
page=patch(page,"morwen=character('folk')","morwen=character('folk',false,'morwen')")
page=patch(page,'figurePlayer(spin,key)','figurePlayer(spin,key,villager?role:key)')
page=patch(page,'return {root,play,at,skin,height:record.height}',`const actor={root,play,at,skin,record,height:record.height}
 const local=id==='carys'?shore.dress8(actor,role):null
 return actor`)
page=patch(page,'skin.material.color.setRGB(1+(flash','local?.act(t/60,key)\n  skin.material.color.setRGB(1+(flash')
const add=['const flexData='+JSON.stringify(Array.from(bendTable().data,x=>Math.round(x*255))),src('grass-contact.mjs').replaceAll('export ',''),src('flora.js'),src('meadow.js'),src('crossing.mjs').replaceAll('export ',''),src('mold.js'),src('tailor.js'),src('harbour.js'),src('dress.js'),src('acting.js'),src('atelier.js'),src('headland.js').replace('// SIGNAL LENSES',src('lenses.js')+'\n'+src('dusk.js')),'const routes='+src('runs.json'),src('arms.js'),src('spar.js'),src('yard.js').replace('// SPARRING',src('tideguard.js')).replace('// SCENERY',src('yard-scene.js')),src('lesson.js'),src('controls9.js'),src('controls.js')].join('\n')
page=patch(page,'window.review={get game()',"const shore=(()=>{\n"+add+"\n})();\nwindow.review={get game()")
writeFileSync('Artesia-09H.html',page.replace(/__BUNDLE_(\d+)__/g,(_,i)=>payload[+i]))
