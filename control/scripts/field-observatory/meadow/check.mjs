// CHROME=/path/to/chromium node check.mjs Meadow.html [overview.png canopy.png library.html screenshotDir]
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const browser=await puppeteer.launch({executablePath:process.env.CHROME,args:[
  '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader']});
try{
  for(const gpu of [true,false]){
    const t=await browser.newPage(),errors=[];
    t.on('pageerror',e=>errors.push(e.message));
    t.on('console',m=>{if(['error','warn','warning'].includes(m.type()))errors.push(m.text());});
    await t.setViewport({width:1560,height:725});
    await t.goto(pathToFileURL(process.argv[2]).href+(gpu?'':'?gl=1'));
    await t.waitForFunction(()=>window.stats||document.querySelector('#error').innerText);
    const stats=await t.evaluate(()=>window.stats);
    console.log(stats);
    assert.equal(stats.backend,gpu?'WebGPU':'WebGL 2');
    assert.deepEqual(stats.instances,[1,36,8500,275,275]);
    const n=stats.counts[0];
    assert.ok(n>0&&n<=610588);
    const check=async k=>assert.deepEqual(await t.evaluate(()=>window.stats.counts),Array(k).fill(n));
    await check(4);
    if(gpu&&process.argv[3])await t.screenshot({path:process.argv[3],fullPage:true});
    for(const i of [2,3,4]){
      await t.click('nav button:nth-child('+i+')');await check(4);
    }
    await t.click('section:nth-child(4)');await check(1);
    const shot=()=>t.screenshot({clip:{x:550,y:255,width:460,height:300}});
    const leaf=await shot();
    if(gpu&&process.argv[4])await t.screenshot({path:process.argv[4],fullPage:true});
    await t.click('#leaf');await check(1);
    assert.ok(!leaf.equals(await shot()));
    await t.click('#leaf');await check(1);
    assert.ok(leaf.equals(await shot()));
    assert.equal(stats.bytes,await t.evaluate(()=>window.stats.bytes));
    await t.click('#wind');
    const a=await shot();
    await t.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    assert.ok(!a.equals(await shot()));
    await t.click('#wind');await t.click('#all');await check(4);
    for(const id of ['maple','birch','willow','beech','rubberfig','oak']){
      await t.select('#species',id);
      await check(4);
    }
    if(process.argv[5]){
      await t.setViewport({width:1440,height:850});
      await t.goto(pathToFileURL(process.argv[5]).href+(gpu?'':'?gl=1'));
      await t.waitForFunction(()=>window.stats?.backend);
      const triangles=async n=>assert.equal(await t.evaluate(()=>window.stats.triangles),n);
      await triangles(12);
      assert.equal(await t.evaluate(()=>window.stats.backend),stats.backend);
      const capture=async name=>{
        const png=await t.screenshot({fullPage:true,...(gpu&&process.argv[6]?{path:process.argv[6]+'/'+name+'.png'}:{})});
        return png;
      };
      const day=await capture('Leaf-Library');
      await t.click('#lit');
      await t.evaluate(()=>{const input=document.querySelector('#age');input.value=85;input.dispatchEvent(new Event('input'));});
      assert.ok(!day.equals(await capture('Leaf-Age')));
      await t.click('article:nth-child(2)');await triangles(2);
      await t.click('#reset');await triangles(12);
      await t.setViewport({width:393,height:852});
      await t.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await triangles(12);
    }
    assert.deepEqual(errors,[]);await t.close();
  }
}finally{await browser.close();}
