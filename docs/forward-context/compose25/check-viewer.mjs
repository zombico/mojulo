import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=fs.readFileSync('Mojulo-Composition-25.html','utf8').split('<script>')[1].split('</script>')[0];
const controls=['17','1','strict','2'].map(value=>({value,add(){}}));
const main={},pre={};
const document={querySelectorAll:()=>controls,querySelector:k=>k==='main'?main:pre};
vm.runInNewContext(src,{document,Option:function(){}});
for(const file of ['results','probe'])for(const x of JSON.parse(fs.readFileSync(file+'.json'))){
 [x.id,x.operator,x.mode,x.cap].forEach((v,i)=>controls[i].value=String(v));
 document.onchange();
 assert.deepEqual(JSON.parse(pre.textContent).result,x.answer);
 assert.ok(main.innerHTML.includes(x.bytes+' / 2,048'));
}
