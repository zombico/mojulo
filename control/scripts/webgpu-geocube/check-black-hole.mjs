// Run on an exported relativistic light exhibit with a disk.
// MOJULO_CHROMIUM=/path/to/chrome node scripts/webgpu-geocube/check-black-hole.mjs world.webgpu.html
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { traceRay } from '../../lib/graph/science-worlds/relativistic/geodesic.js';

const url = pathToFileURL(process.argv[2]);
url.searchParams.set('hud','1');
const browser=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM,pipe:true,protocolTimeout:360000,
  args:['--enable-unsafe-webgpu',...(process.env.WEBGPU_SOFTWARE ? ['--enable-unsafe-swiftshader',
    '--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog','--enable-features=Vulkan,SkiaGraphite',
    '--use-vulkan=swiftshader','--use-angle=swiftshader','--disable-vulkan-surface'] : []),
    ...(process.env.WEBGPU_NO_SANDBOX ? ['--no-sandbox'] : [])]});
try {
  const page = await browser.newPage();
  await page.setViewport({width:960,height:540});
  await page.goto(url.href);
  await page.waitForFunction(()=>window.rayReady || window.gpuError, {timeout:90000});
  const results = [];
  for (const degrees of [80,0,143]) {
    await page.evaluate(async value=>{
      const angle = document.querySelector('#angle');
      angle.value = value;
      angle.dispatchEvent(new Event('input'));
      await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    },degrees);
    await page.waitForFunction(value=>window.gpuError || (window.rayCamera[0]===960 &&
      Math.abs(window.rayCamera[4]-value*Math.PI/180)<1e-6),{},degrees);
    assert.equal(await page.evaluate(()=>window.gpuError),undefined);
    const [camera,samples] = await page.evaluate(async()=>{
      const points=[];
      for(let y=30;y<540;y+=60) for(let x=32;x<960;x+=64)
        points.push([x,y,...await window.sampleRay(x,y)]);
      return [window.rayCamera,points];
    });
    const [w,h,D,slope,i,az,inner,outer,beta]=camera;
    assert.ok(!beta && outer>0);
    const {sin,cos,hypot,abs,max} = Math;
    const axis=[cos(az)*sin(i),sin(az)*sin(i),cos(i)];
    const right=[-sin(az),cos(az),0], up=[-cos(az)*cos(i),-sin(az)*cos(i),sin(i)];
    const counts={disk:0,captured:0,escaped:0};
    let maxRadiusError=0,maxShiftError=0,maxDirectionError=0;
    for(const [x,y,r,a,g,fate] of samples){
      const u=(2*x+1-w)*slope/h, v=(h-2*y-1)*slope/h;
      const rd=axis.map((n,j)=>(-n+u*right[j]+v*up[j])/hypot(1,u,v));
      const ray=traceRay(axis.map(n=>n*D),rd,{inner,outer});
      const tag=ray.hits.length?'disk':ray.fate;
      assert.equal(['escaped','disk','captured'][fate],tag,JSON.stringify({x,y,degrees}));
      counts[tag]++;
      if(tag==='disk'){
        maxRadiusError=max(maxRadiusError,abs(r/ray.hits[0].r-1));
        maxShiftError=max(maxShiftError,abs(g/ray.hits[0].g-1));
      }else if(tag==='escaped'){
        maxDirectionError=max(maxDirectionError,hypot(...ray.dir.map((n,j)=>n-[r,a,g][j])));
      }
    }
    assert.ok(max(maxRadiusError,maxShiftError,maxDirectionError)<.005);
    results.push({degrees,counts,maxRadiusError,maxShiftError,maxDirectionError});
  }
  console.log(JSON.stringify(results,null,2));
} finally {
  await browser.close();
}
