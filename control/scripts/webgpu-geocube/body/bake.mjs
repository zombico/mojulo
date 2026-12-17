import {readFileSync,writeFileSync} from 'node:fs';
import {buildFigureSpecs} from '../../../lib/graph/polygonizer/figure-musculature.js';
import {sampleTaiji} from '../../../lib/graph/polygonizer/taiji.js';
import {galleryHtml} from '../../../lib/graph/exhibit/gallery.js';
const here=f=>new URL(f,import.meta.url),read=f=>readFileSync(here(f),'utf8');
const figure=buildFigureSpecs({proportions:{
 heights:{ankle:.045,knee:.275,wrist:.444,hip:.515,elbow:.605,navel:.61,shoulder:.808,crown:1},
 widths:{shoulder:.107,hip:.05,elbow:.151,wrist:.186,knee:.061,ankle:.074}}});
const vec=p=>[p.x,p.z,p.y].map(v=>Math.round(v*18000)/10);
const joints=Object.fromEntries(Object.entries(figure.positions).map(([k,v])=>[k,vec(v)]));
const fields=figure.muscles.map(m=>{
 const s=sampleTaiji({...m,crossSections:48});
 return {twist:m.twist,radius:m.radius*1800,paths:[s.strands.yin.map(vec),s.strands.yang.map(vec)]};
});
const data={joints,fields,bones:JSON.parse(read('knight-bone.json'))};
const page=read('room.template.html').replace('/*data*/',()=>JSON.stringify(data));
writeFileSync(here('The-Weave.html'),page.replace('/*inside*/',()=>read('inside.js')));
writeFileSync(here('Within.html'),page.replace('<title>The Weave','<title>Within').replace('/*inside*/',()=>read('inside.js')));
const rooms=[{ref:'within',title:'Within',label:'Parts of the body',lead:'Print and isolate organs, blood vessels and lymphatic branches.',stops:5},{ref:'the-weave',title:'The Weave',label:'Form and motion',lead:'Follow a figure from exposed bone to a moving bronze sculpture.',stops:5}];
writeFileSync(here('index.html'),galleryHtml({title:'Mojulo · Studies in form',rooms,kiosk:true},{src:r=>r.ref==='within'?'Within.html':'The-Weave.html'}));
