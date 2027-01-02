import {bendTable} from './stem.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const src=p=>readFileSync(p,'utf8'),prev=n=>src('base/'+n)
const base=prev('Artesia-06.html')
function patch(doc,a,b){
 if(doc.split(a).length!==2)throw Error('Unexpected base '+a.slice(0,72))
 return doc.replace(a,()=>b)
}
let page=patch(base,'<title>Fable of Artesia · Storm Reef</title>','<title>Fable of Artesia · Wings of Lagoona</title>')
page=patch(page,'<main id="stage">',src('way.html')+'\n<main id="stage">')
page=patch(page,'return {draw,xy}', 'return {draw,xy,renderer}')
page=patch(page,'function draw(){coastView.draw(game,mode,now,opening)}\ndraw()', 'function draw(){coastView.draw(game,mode,now,opening)}')
page=patch(page,'window.onkeydown=e=>{','window.onkeydown=e=>{if(shore.active)return;')
page=patch(page,'window.onblur=()=>{keys={};','window.onblur=()=>{if(shore.active)return;keys={};')
page=patch(page,'function loop(ts){','function loop(ts){\n if(shore.active){shore.frame(ts);requestAnimationFrame(loop);return}')
page=patch(page,'<button id="survey">','<button id="island">Lagoona</button><button id="survey">')
const add=['const flexData='+JSON.stringify(Array.from(bendTable().data,x=>Math.round(x*255))),src('grass-contact.mjs').replaceAll('export ',''),src('flora.js'),src('meadow.js'),src('crossing.mjs').replaceAll('export ',''),src('headland.js'),'const routes='+src('runs.json'),src('controls.js')].join('\n')
page=patch(page,'window.review={get game()',"const shore=(()=>{\n"+add+"\n})();\nwindow.review={get game()")
writeFileSync('Artesia-07d.html',page)
