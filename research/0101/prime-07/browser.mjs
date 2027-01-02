// Drive the installed offline build through its keyboard surface. Control the
// animation clock so that a slow software GPU cannot introduce extra inputs.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const [kit,dir,out]=process.argv.slice(2,5).map(p=>resolve(p));
const puppeteer=createRequire(join(kit,'package.json'))('puppeteer-core');
const read=name=>JSON.parse(readFileSync(join(dir,name),'utf8'));
const {world,season}=read('recipe.json').journey;
const report=read('report.json');
mkdirSync(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM,headless:true,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 page.on('request',r=>{if(!/^(file|data|blob|about):/.test(r.url()))errors.push('external request')});
 await page.evaluateOnNewDocument(()=>{
   let frame,at=1000;
   window.requestAnimationFrame=fn=>{frame=fn;return 1};
   window.advance=n=>{at+=n*1000/60+.0001;frame(at)};
 });
 await page.setViewport({width:960,height:550});
 await page.goto(pathToFileURL(join(dir,'game.html')).href);
 await page.waitForFunction(()=>!!window.mojuloJourney,{polling:100,timeout:15000});
 const snapshot=()=>page.evaluate(()=>({state:mojuloJourney.read(),checkpoint:mojuloJourney.recording(),events:mojuloJourney.events()}));
 const opened=await snapshot();
 assert.deepEqual(opened.state,report.state);
 assert.deepEqual(opened.events,report.events);
 await page.evaluate(()=>advance(0));
 await page.screenshot({path:join(out,season+'.jpg'),quality:92});
 console.log('opened',opened.state);
 await page.setViewport({width:340,height:210});
 if(season==='rain')await page.evaluate(()=>document.getElementById('reset').click());
 async function press(key,count){
   await page.keyboard.down(key);
   await page.evaluate(n=>{while(n>0){const m=Math.min(6,n);advance(m);n-=m}},count);
   await page.keyboard.up(key);
 }
 if(season==='rain'){
   await press('w',40);
   await press(world.side==='left'?'a':'d',60);
   await press(world.side==='left'?'d':'a',60);
   await press('w',90);
   await press('f',150);
   const save=await snapshot();
   console.log('player',save.state);
   assert.equal(save.state.discovery,world.relic);
   assert.deepEqual(save.state.cleared,[world.guards[0]]);
   assert.equal(save.state.mode,'walk');
   writeFileSync(join(out,'player.json'),JSON.stringify(save,null,2)+'\n');
 }else{
   const save=JSON.parse(readFileSync(join(out,'player.json'),'utf8'));
   assert.deepEqual(opened,save);
 }
 await press('w',20*world.spacing);
 await press('f',150);
 const next=await snapshot();
 assert.equal(next.state.cleared.length,2);
 writeFileSync(join(out,season+'-next.json'),JSON.stringify(next,null,2)+'\n');
 console.log('next',next.state);
 if(season==='winter'){
   assert.deepEqual(next,JSON.parse(readFileSync(join(out,'rain-next.json'),'utf8')));
   await press('w',20*world.spacing);
   await press('f',150);
   await press('w',130);
   const finish=await snapshot();
   assert.equal(finish.state.mode,'won');
   assert.equal(finish.events.at(-1).type,'arrived');
   assert.equal(finish.state.hp,world.health);
   writeFileSync(join(out,'finish.json'),JSON.stringify(finish,null,2)+'\n');
   console.log('arrived',finish.state);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
