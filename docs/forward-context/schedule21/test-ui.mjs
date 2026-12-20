import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const page=fs.readFileSync('Mojulo-Scheduler-21.html','utf8');
const ids={},buttons=[];
for(const id of ['scenario','mode','metrics','timeline','inspection','results','compare','matrix','note','raw','lane0','lane1','lane2'])ids[id]={append:b=>buttons.push(b)};
ids.scenario.value='fault';ids.mode.value='parallel';
const document={getElementById:id=>ids[id],createElement:()=>({style:{},setAttribute(){}})};
vm.runInNewContext(page.split('<script>')[1].split('</script>')[0],{document});
const results=JSON.parse(fs.readFileSync('results.json'));
for(const [name,group] of Object.entries(results))for(const [mode,r] of Object.entries(group)){
 buttons.length=0;ids.scenario.value=name;ids.mode.value=mode;ids.mode.onchange();
 assert.deepEqual(JSON.parse(ids.raw.textContent),r);
 assert.equal(buttons.length,r.log.filter(t=>!t.skipped).length);
 for(const b of buttons){b.onclick();assert.ok(ids.inspection.textContent.startsWith(b.title))}
}
console.log('16 timeline selections and event handlers passed');
