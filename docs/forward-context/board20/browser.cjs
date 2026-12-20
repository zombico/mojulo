const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:1370,height:920}});
p.on('pageerror',e=>console.log(e.message));p.setDefaultTimeout(2000);
await p.goto('file://'+process.cwd()+'/Mojulo-PCB-20.html');
const model=async()=>JSON.parse(await p.textContent('#raw'));
const toggle=async id=>{await p.click('[data-id="'+id+'/1"]');await p.click('#toggle')};
const route=async()=>console.log((await model()).plan.bind?.profiles);
await p.screenshot({path:'board20.png',fullPage:true});await route();
await toggle('snapshot');await route();await toggle('signer');await route();
await toggle('audit');assert.equal((await model()).plan.ok,false);
await p.click('#reset');assert.deepEqual((await model()).plan.bind.profiles,['bus/1','snapshot/1']);
for(let i=1;i<=6;i++){
 await p.selectOption('#machine',''+i);
 console.log(i,(await model()).proof.state,(await model()).plan.ok);
 if(i===1){
 await p.screenshot({path:'bed20.png',fullPage:true});
 await toggle('load');assert.equal((await model()).plan.ok,false);
 await toggle('load');assert.equal((await model()).proof.state,'unverified');
 await p.click('#reset');assert.equal((await model()).proof.state,'passed');
 }
 for(let j=0;j<await p.locator('#goal option').count();j++){
 await p.selectOption('#goal',''+j);assert.ok((await model()).nodes.length);
 }
}
const [f]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);
assert.deepEqual(JSON.parse(require('fs').readFileSync(await f.path())),await model());
await p.setViewportSize({width:390,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390));
}finally{await b.close()}
})();
