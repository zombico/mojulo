// From control/ set MOJULO_CHROMIUM to a WebGPU-capable browser.
// node scripts/webgpu-geocube/visual-check.mjs OUT [case ...]
// Repeat with a different OUT and WEBGPU_BASELINE pointing at the reviewed OUT.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { registerMojuloLoader } from '../register-loader.mjs';
await registerMojuloLoader();
const { webgpuPage } = await import('../../lib/graph/scene/webgpu-page.js');
const { compareImages, decodeImage, GATE_FIXTURES } = await import('../../lib/graph/scene/visual-gate.js');
const [out,...requested] = process.argv.slice(2);
const baseline=process.env.WEBGPU_BASELINE;
if (!out || (baseline && resolve(out)===resolve(baseline))) throw Error('Supply a new output directory');
const cases={
  lounge: [JSON.parse(readFileSync(new URL('neo-deco.json',import.meta.url))), 'lounge'],
  crypt: [{kind:'stage',kit:'gothic-stone',dress:false,program:{use:'crypt',seed:1}}],
  trail: [GATE_FIXTURES.trail.sketch.manifest,'island'],
  city: [{kind:'geocube',cube:'valley-morning',show:'geocity',seed:2,hour:'noon',
    geocity:{metro:{from:'lakeshore',rings:{core:160,frame:330}},extent:[900,800],
      water:{sides:['s'],depth:100},core:[.5,.45],evoke:'neighbourhood',at:'core'}},'skyline'],
  fire: [null,null,'campfire.html'],
  field: [null,null,'taiji-field.html'],
};
// A second view of the same city checks tree crowns and the understory.
cases.grove=[cases.city[0],'asked',null,'at=44,325,49&look=22,348,48&yfov=.64&reflect=0&res=320x180'];
const pages=new Map();
mkdirSync(out,{recursive:true});
const browser=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM,pipe:true,protocolTimeout:360000,
  args:['--enable-unsafe-webgpu',...(process.env.WEBGPU_SOFTWARE ? ['--enable-unsafe-swiftshader',
    '--use-webgpu-adapter=swiftshader','--disable-gpu-watchdog','--enable-features=Vulkan,SkiaGraphite',
    '--use-vulkan=swiftshader','--use-angle=swiftshader','--disable-vulkan-surface'] : []),
    ...(process.env.WEBGPU_NO_SANDBOX ? ['--no-sandbox'] : [])]});
const report={};
try {
  for(const name of requested.length?requested:Object.keys(cases)) {
    if(!Object.hasOwn(cases,name)) throw Error('Unknown fixture '+name);
    const [manifest,cam,study,pose]=cases[name];
    const page=await browser.newPage();
    try {
      await page.setViewport(name==='grove'?{width:320,height:180}:name==='trail'?{width:416,height:234}:{width:640,height:360});
      let file=study && fileURLToPath(new URL(study,import.meta.url));
      if(pages.has(manifest)) file=pages.get(manifest);
      else if(manifest) {
        const result=await webgpuPage({ref:'sk_check_'+name,title:name,manifest});
        file=join(out,name+'.html');
        writeFileSync(file,result.bytes);
        pages.set(manifest,file);
      }
      const url=pathToFileURL(file);
      url.search='still=1&hud=0&hour=15'+(pose?'&'+pose:cam?'&cam='+cam:'');
      await page.goto(url.href);
      await page.waitForFunction(()=>window.__stats?.gpuError || window.__stats?.firstFrameMs>0 ||
        document.getElementById('state')?.textContent==='WEBGPU' ||
        document.getElementById('statusText')?.textContent.startsWith('WEBGPU'),{timeout:300000});
      const stats=await page.evaluate(()=>window.__stats||{});
      if(!manifest && !(await page.evaluate(()=>document.querySelector('#state,#statusText')?.textContent.startsWith('WEBGPU'))))
        throw Error('WebGPU study fell back to Canvas');
      if(stats.gpuError || (cam && stats.cam!==cam)) throw Error(stats.gpuError || 'Missing '+cam);
      const png=Buffer.from(await page.screenshot({fullPage:!manifest}));
      writeFileSync(join(out,name+'.png'),png);
      const frame=decodeImage(png);
      const reference=baseline?decodeImage(readFileSync(join(baseline,name+'.png'))):frame;
      const {ssim,deltaE,blank,worst,resized}=compareImages(reference,frame);
      if(blank.engine || blank.page || resized || ssim<.96 || deltaE.mean>4) process.exitCode=1;
      report[name]={cam:stats.cam,blank,...(baseline?{ssim,deltaE,worst,resized}:{})};
      console.log(name,JSON.stringify(report[name]));
    } finally {await page.close();}
  }
} finally {
  writeFileSync(join(out,'scores.json'),JSON.stringify(report,null,2));
  await browser.close();
}
