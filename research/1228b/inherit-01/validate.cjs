const fs=require('fs'),vm=require('vm'),assert=require('assert')
const script=fs.readFileSync('/mnt/data/Inheritance-01-Passes.html','utf8').split('<script>')[1].split('</script>')[0]
const make=()=>({style:{},children:[],classList:{toggle(){}},append(b){this.children.push(b)}})
let n={},document={createElement:make,getElementById:id=>n[id]??=make(),querySelector:()=>make()}
vm.runInNewContext(script,{document})
for(let b of n.shots.children)for(let a of n.list.children)for(let c of [true,false]){
 b.onclick();a.onclick();n.prior.checked=c;n.prior.onchange()
 for(let im of [n.left,n.right])assert(im.src.startsWith('data:image/webp;base64,'))
 assert(!n.cost.textContent.includes('undefined'))
}
console.log('Viewer selections passed')
