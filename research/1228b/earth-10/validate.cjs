const fs=require('fs'),vm=require('vm'),assert=require('assert')
const html=fs.readFileSync('Earth-10-Fieldbook.html','utf8'),script=html.split('<script>')[1].split('</script>')[0]
const n={},buttons=Array.from({length:3},()=>({classList:{toggle(){}}})),document={getElementById:id=>n[id]??={style:{},value:384},querySelectorAll:()=>buttons}
vm.runInNewContext(script,{document})
for(let b of buttons){
 b.onclick();n.bed.onclick();assert(n.value.textContent.includes('deep'))
 n.reset.onclick();assert(n.value.textContent.includes('dry'))
 assert(!n.chart.innerHTML.includes('NaN'));assert(n.map.src.startsWith('data:image/webp'))
 console.log(n.desc.textContent)}
