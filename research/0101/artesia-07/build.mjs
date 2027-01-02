import {bendTable} from './stem.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const src=p=>readFileSync(p,'utf8'),prev=n=>src('base/'+n)
const base=prev('Artesia-06.html')
function patch(doc,a,b){
 if(doc.split(a).length!==2)throw Error('Unexpected base '+a.slice(0,72))
 return doc.replace(a,()=>b)
}
let page=patch(base,'<title>Fable of Artesia · Storm Reef</title>','<title>Fable of Artesia · The Commander’s Instinct</title>')
// Defer construction of the two earlier campaign worlds until the first visit.
page=patch(page,"function coast(canvas){\n const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})",
 `function coast(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 let worlds
 const ready=()=>worlds??=buildCoast(canvas,renderer)
 return {renderer,draw:(...args)=>ready().draw(...args),xy:(...args)=>ready().xy(...args)}
}
function buildCoast(canvas,renderer){`)
page=patch(page,'<main id="stage">',src('spar.html')+src('yard.html')+src('studio.html')+src('way.html')+'\n<main id="stage">')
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
const add=['const flexData='+JSON.stringify(Array.from(bendTable().data,x=>Math.round(x*255))),src('grass-contact.mjs').replaceAll('export ',''),src('flora.js'),src('meadow.js'),src('crossing.mjs').replaceAll('export ',''),src('mold.js'),src('dress.js'),src('acting.js'),src('atelier.js'),src('headland.js'),'const routes='+src('runs.json'),src('arms.js'),src('spar.js'),src('yard.js').replace('// SPARRING',src('tideguard.js')).replace('// SCENERY',src('yard-scene.js')),src('lesson.js'),src('controls9.js'),src('controls.js')].join('\n')
page=patch(page,'window.review={get game()',"const shore=(()=>{\n"+add+"\n})();\nwindow.review={get game()")
writeFileSync('Artesia-09CD.html',page)
