// Reuse the disposable fixture created by Prime 02. No writes to its manifests.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]),home=resolve(process.argv[3]),mode=process.argv[4];
const load=p=>import(pathToFileURL(join(root,p)));
const read=name=>JSON.parse(readFileSync(join(home,name),'utf8'));
const save=(name,data)=>writeFileSync(join(home,name),JSON.stringify(data,null,2));
process.chdir(root);
Object.assign(process.env,{HOME:home,MOJULO_HOME:home,MOJULO_DATA_DIR:home,SQLITE_PATH:join(home,'game.sqlite'),
  MOJULO_PACKS:'creative',MOJULO_TOOL_PACKS:'on',MOJULO_KEPT:'off',MOJULO_OUTCOMES_DIR:join(home,'art'),
  MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
if(mode==='probe'){
  // Keep Chromium and scene compilation in separate processes for this control.
  const {playDecision}=await load('lib/graph/game/course-decision.js');
  const require=createRequire(join(root,'package.json'));
  const puppeteer=require('puppeteer-core');
  const browser=await puppeteer.launch({executablePath:process.env.MOJULO_CHROMIUM,headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage();
    await page.setViewport({width:420,height:320});
    await page.setContent(readFileSync(join(home,'short.html'),'utf8'),{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__mojCapture?.ready,{polling:100,timeout:30000});
    const plan=read('plan.json');
    const result=await page.evaluate(playDecision,plan,{g:'__mojCapture',step:'step'},false);
    assert.equal(result.landing.tick,149);
    assert.equal(result.landing.material.added,1);
    assert(result.landing.material.contact);
    console.log(JSON.stringify({source:plan.source,landing:result.landing},null,2));
  }finally{await browser.close();}
}else{
  (await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
  await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
  const {SketchRepository:repo}=await load('lib/db/repositories/sketches.js');
  const {levelRef,w}=read('visit.json');
  if(mode==='measure'){
    const {rehearse}=await load('lib/mcp/tools/rehearsal.js');
    const result=await rehearse(w.practice,{game:ref=>repo.getByRef(ref).manifest});
    assert.equal(result.report.withPress.landing.material.added,0);
    save('decision.json',result);
  }else if(mode==='shorten'){
    const {decisionPlan}=await load('lib/graph/game/course-decision.js');
    const {coursePage}=await load('lib/graph/game/auto-audit-runner.js');
    const row=structuredClone(repo.getByRef(levelRef));
    const ends=row.manifest.faces.filter(f=>f.group==='floor')[1].corners;
    for(const point of ends)if(point[1]>11.31)point[1]=11.31;
    const plan=decisionPlan(row.manifest,read('decision.json').recipe.rehearse.decision);
    assert.notEqual(plan.source,plan.recording.source);
    save('plan.json',plan);
    writeFileSync(join(home,'short.html'),(await coursePage(row)).html);
  }else throw Error('Use measure, shorten or probe after package and fixture directories.');
}
