import {build} from 'esbuild-wasm';
import puppeteer from 'puppeteer-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
const cut=JSON.parse(readFileSync('cut.json'));
const [dir,start='0',end=String(cut.seconds),stride='1']=process.argv.slice(2);
mkdirSync(dir,{recursive:true});
const js=await build({entryPoints:['frame.js'],bundle:true,write:false,format:'iife'});
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await b.newPage();
 page.on('pageerror',e=>console.error(e));
 await page.addScriptTag({content:js.outputFiles[0].text});
 for(let i=Math.round(start*cut.fps);i<Math.round(end*cut.fps);i+=+stride){
  const file=dir+'/'+String(i).padStart(4,'0')+'.jpg';
  if(existsSync(file))continue;
  const data=await page.evaluate(t=>window.frame(t),i/cut.fps);
  writeFileSync(file,Buffer.from(data.split(',')[1],'base64'));
  if(i%48===0)console.log(i,new Date());
 }
}finally{await b.close()}
