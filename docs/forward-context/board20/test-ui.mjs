import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync('Mojulo-PCB-20.html','utf8');
const controls={};let exported;
for(const [,id] of html.matchAll(/ id=(\w+)/g))controls[id]={value:'0',replaceChildren(...opts){this.options=opts;this.value='0'},setAttribute(k,v){this[k]=v},querySelectorAll(){return []}};
const document={getElementById:id=>controls[id],createElement:()=>({click(){}})};
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],{structuredClone,document,Option:class{constructor(t,v){this.text=t;this.value=v}},Blob,URL:{createObjectURL:b=>{exported=b}},setTimeout(){}});
const read=()=>JSON.parse(controls.raw.textContent);
const save=id=>{if(process.env.SVG)fs.writeFileSync('/tmp/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+controls.pcb.viewBox+'" font-family="monospace"><rect width="100%" height="100%" fill="#112d31"/>'+controls.pcb.innerHTML+'</svg>')};
save('bus20');
assert.deepEqual(read(),JSON.parse(fs.readFileSync('Board-20.json')));
controls.toggle.onclick();assert.deepEqual(read().plan.bind.profiles,['archive/1','bus/1','signer/1']);
controls.reset.onclick();
for(let i=0;i<7;i++){
 controls.machine.value=i;controls.machine.onchange();
 if(i===1)save('bed20');
 for(let j=0;j<controls.goal.options.length;j++){
  controls.goal.value=j;controls.goal.onchange();
  const model=read();
  if(!j)assert.equal(model.proof.state,['unverified','passed','unverified','failed','passed','failed','unverified'][i]);
  controls.toggle.onclick();assert.equal(read().proof.state,'unverified');
  controls.toggle.onclick();assert.deepEqual(read().plan,model.plan);
  controls.reset.onclick();assert.deepEqual(read(),model);
  controls.save.onclick();assert.deepEqual(JSON.parse(await exported.text()),model);
 }
}
console.log('Embedded UI handlers passed');
