// MOJULO_CHROMIUM=/path/to/chrome node scripts/webgpu-geocube/check-sky.mjs world.webgpu.html
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { traceRay } from '../../lib/graph/science-worlds/relativistic/geodesic.js';

const url = pathToFileURL(process.argv[2]);
const browser=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM,pipe:true,protocolTimeout:360000,
  args:['--enable-unsafe-webgpu',...(process.env.WEBGPU_SOFTWARE ? ['--enable-unsafe-swiftshader',
    '--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog','--enable-features=Vulkan,SkiaGraphite',
    '--use-vulkan=swiftshader','--use-angle=swiftshader','--disable-vulkan-surface'] : []),
    ...(process.env.WEBGPU_NO_SANDBOX ? ['--no-sandbox'] : [])]});
// Exercise the exported sky-comparison.json example in a real WebGPU context.
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const ready=async()=>{
    await page.waitForFunction(()=>window.rayReady||window.gpuError,{timeout:90000});
    assert.equal(await page.evaluate(()=>window.gpuError),undefined);
  };
  const state=()=>page.evaluate(()=>window.comparison);
  const results=[];
  for(const [width,height] of [[1320,890],[390,844]]){
    await page.setViewport({width,height});
    await page.goto(url.href);
    await ready();
    const {w,h,slope,D,selected,alternate,beacon,radius,stacked}=await state();
    assert.equal(stacked,width<761);
    assert.equal(D,30);
    assert.ok(selected.source && alternate.source);
    assert.ok((selected.x-w/2)*(alternate.x-w/2)<0);
    const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
    for(const s of [selected,alternate])assert.ok(distance(s.source,beacon)<radius);
    const readSamples=()=>page.evaluate(()=>{
      const {w,h}=window.comparison;
      const list=[];
      for(let i=0;i<17;i++)for(let j=0;j<13;j++)
        list.push(window.readRay(Math.floor((i+.5)*w/17),Math.floor((j+.5)*h/13)));
      return list;
    });
    const samples=await readSamples();
    const artwork=(await state()).artwork;
    if(artwork){
      await page.click('#art');
      assert.equal((await state()).artwork,false);
      assert.deepEqual(await readSamples(),samples);
      assert.deepEqual((await state()).selected,selected);
      assert.deepEqual((await state()).alternate,alternate);
      await page.click('#art');
    }
    let maxError=0,escaped=0;
    for(const s of [selected,alternate,...samples]){
      // Construct an independent camera for the equatorial observer.
      const u=(2*s.x+1-w)*slope/h,v=(h-2*s.y-1)*slope/h;
      const d=[-1,u,v].map(n=>n/Math.hypot(1,u,v));
      const ray=traceRay([D,0,0],d);
      assert.equal(s.fate,ray.fate);
      assert.ok(distance(d,s.initial)<1e-10);
      if(ray.fate==='escaped'){
        escaped++;
        const theta=2*Math.asin(Math.min(1,distance(d,ray.dir)/2))*180/Math.PI;
        maxError=Math.max(maxError,Math.abs(s.separation-theta));
      } else assert.equal(s.separation,undefined);
    }
    assert.ok(maxError<.1,'Largest angular discrepancy in degrees '+maxError);
    await page.click('#other');
    assert.deepEqual((await state()).selected,alternate);
    await page.click('#grid');
    assert.deepEqual((await state()).selected,alternate);
    await page.click('#align');
    assert.ok(Math.abs((await state()).selected.offset-16.16)<.25);
    await page.click('#shadow');
    assert.equal((await state()).selected.fate,'captured');
    assert.equal(await page.$eval('#sep',e=>e.textContent),'—');
    await page.evaluate(()=>{
      const zoom=document.querySelector('#zoom');
      zoom.value='1.5';zoom.dispatchEvent(new Event('input'));
    });
    await ready();
    assert.ok(Math.abs((await state()).slope*1.5-slope)<1e-10);
    await page.click('#reset');await ready();
    assert.deepEqual((await state()).selected,selected);
    const outside=samples.find(s=>s.source&&!s.point);
    assert.ok(outside);
    await page.evaluate(({x,y})=>{
      const c=document.querySelector('canvas'),b=c.getBoundingClientRect();
      const {w,h,stacked}=window.comparison;
      c.dispatchEvent(new MouseEvent('click',{clientX:b.left+(x+.5+(stacked?0:w))*b.width/c.width,
        clientY:b.top+(y+.5+(stacked?h:0))*b.height/c.height}));
    },outside);
    assert.ok((await page.$eval('#note',e=>e.textContent)).includes('outside'));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    results.push({width,height,artwork,rays:samples.length+2,escaped,maxErrorDegrees:maxError,
      twinOffsets:[selected.offset,alternate.offset],twinSeparations:[selected.separation,alternate.separation]});
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(results,null,2));
} finally {await browser.close();}
