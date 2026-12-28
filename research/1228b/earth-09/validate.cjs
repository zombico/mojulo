const fs=require('fs'),vm=require('vm'),assert=require('assert')
const script=fs.readFileSync('Earth-09-Fieldbook.html','utf8').split('<script>')[1].split('</script>')[0]
let n={},make=()=>({style:{},value:0,children:[],classList:{toggle(){}},append(b){this.children.push(b)}})
const document={createElement:make,getElementById(id){return n[id]??=make()}}
vm.runInNewContext(script,{document})
for(let i=0;i<26;i++){n.zoom.value=i;n.zoom.oninput();assert(n.map.src.startsWith('data:image/webp'));assert(!n.width.textContent.includes('NaN'))}
for(let j=0;j<15;j++){n.probe.value=j;n.probe.oninput();assert(!n.plot.innerHTML.includes('NaN'))}
n.hold.checked=true;n.hold.onchange();assert.equal(n.map.style.transform,'scale(8192)')
console.log('26 levels, frozen tile and 15 cross-section probes passed')
