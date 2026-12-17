// Run with CHROME set to a WebGPU-capable executable. Any flags follow the HTML path.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const browser=await puppeteer.launch({protocolTimeout:600000,executablePath:process.env.CHROME,args:process.argv.slice(3)});
try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const ready=()=>page.waitForFunction(()=>!document.getElementById('start').disabled,{timeout:600000});
  const status=()=>page.$eval('#status',x=>x.textContent);
  await page.exposeFunction('reportProgress',message=>console.log(message));
  await page.goto(pathToFileURL(process.argv[2]).href);
  await page.evaluate(()=>{const status=document.getElementById('status');new MutationObserver(()=>window.reportProgress(status.textContent)).observe(status,{childList:true});});
  await ready();
  await page.click('#start');
  await page.click('#stop');
  await ready();
  assert.match(await status(),/Stopped/);
  await page.click('#start');
  await ready();
  assert.match(await status(),/Complete/,await status());
  await page.select('#plot','compute');
  for (const depth of ['0','1','2']) {
    await page.select('#view',depth);
    assert.equal(await page.$$eval('#rows tr',xs=>xs.length),8);
  }
  // Inspect the exact downloadable payload without creating files.
  await page.evaluate(()=>{
    const create=URL.createObjectURL;
    URL.createObjectURL=blob=>{window.saved=blob;return create.call(URL,blob);};
    HTMLAnchorElement.prototype.click=()=>{};
  });
  await page.click('#save');
  const {results}=await page.evaluate(async()=>JSON.parse(await window.saved.text()));
  assert.equal(results.length,24);
  for (const [i,r] of results.entries()) {
    assert.equal(r.count,1024<<(i%8));
    assert.equal(r.depth,Math.floor(i/8));
    assert.ok(r.valid, JSON.stringify(r));
    assert.equal(r.samples.length,5);
    assert.ok(r.samples.every(a=>a.length===5));
  }
  console.log('24 cases, max error',Math.max(...results.map(r=>r.maxError)));
  await page.evaluateOnNewDocument(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('figure').hidden);
  assert.match(await status(),/WebGPU unavailable/);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
