import {build} from 'esbuild-wasm';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
const studies=[
 ['edges','04 · Lost and found'],
 ['soft','03 · Soft brushes'],
 ['review','02 · Review']
];
const [study,title]=studies.find(([key])=>process.argv.includes('--'+key))||['paint','01'];
const notes=study==='paint'?'passes.json':study+'.json';
const out=process.argv.slice(2).find(arg=>!arg.startsWith('--'))||(study==='paint'?'out':study+'-out');
mkdirSync(out,{recursive:true});
const js=await build({entryPoints:[fileURLToPath(new URL(study+'.js',import.meta.url))],bundle:true,globalName:'studio',format:'iife',write:false});
const b=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM,headless:true,args:['--no-sandbox','--disable-gpu']});
try{
const p=await b.newPage();
await p.addScriptTag({content:js.outputFiles[0].text});
const pages=await p.evaluate(()=>{
  const images=[],c=document.createElement('canvas');
  studio.paint(c,()=>images.push(c.toDataURL().split(',')[1]));
  return images;
});
const asset=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const passes=JSON.parse(asset(notes));
if(pages.length!==passes.length)throw Error('Missing painting pass');
for(const [n,data] of pages.entries()){
 const buf=Buffer.from(data,'base64');
 const name=out+'/Pass-0'+(n+1);
 writeFileSync(name+'.png',buf);
 for(const size of [study==='edges'?2400:1920,220]){
   const jpeg=await sharp(buf).resize(size).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer();
   passes[n].push('data:image/jpeg;base64,'+jpeg.toString('base64'));
 }
}
writeFileSync(out+'/North-Reach-Passes.html',asset('viewer.html').replace('02 · Review',title).replace('/*EDGE_STUDY*/false',String(study==='edges')).replace('/*PASSES*/',()=>JSON.stringify(passes)));
writeFileSync(out+'/Replay.html',`<!doctype html><html lang="en"><meta charset="utf-8"><title>North Reach · Paint from source</title>
<style>body{color:#eddbc5;background:#161e22;margin:3vw;font:18px Georgia}canvas{width:100%;max-width:1400px;display:block;margin:8px 0 32px}</style>
<h1>North Reach</h1><p>Painted locally from the bundled drawing instructions. Save any canvas as a PNG.</p>
<script>${js.outputFiles[0].text}
const passes=${asset(notes)};
let i=0;const page=document.createElement('canvas');
studio.paint(page,()=>{const c=page.cloneNode();c.getContext('2d').drawImage(page,0,0);document.body.append((i+1)+' · '+passes[i++][1],c)});
</script></html>`);
console.log(pages.length+' passes');
}finally{await b.close()}
