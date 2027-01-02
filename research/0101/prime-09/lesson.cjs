// Offline functional check on the generated lesson. No visual approval.
const puppeteer=require('puppeteer-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const path of process.argv.slice(2)){
   const page=await browser.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.setOfflineMode(true);
   await page.goto(pathToFileURL(path).href);
   await page.waitForSelector('#compare',{timeout:5000});
   const read=()=>page.evaluate(()=>({
    prompt:document.querySelector('#question').textContent,
    runs:['a','b'].map(id=>document.getElementById(id).textContent),
    diagrams:document.querySelector('article').children.length
   }));
   const before=await read();
   assert.match(before.prompt,/Predict/);
   await page.click('#compare');
   const after=await read();
   console.log({before,after,errors});
   assert.equal(before.diagrams,1);
   assert.equal(after.diagrams,2);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
