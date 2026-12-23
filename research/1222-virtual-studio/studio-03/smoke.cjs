const assert=require('node:assert/strict'),fs=require('fs')
const script=fs.readFileSync('Studio-Bible-03.html','utf8').split('<script>')[1].split('</script>')[0]
let nodes={},buttons=[]
const window={scrollTo(){}},document={querySelector:q=>nodes[q]??={append(b){buttons.push(b)}},querySelectorAll:()=>[],createElement:()=>({})}
eval(script+`
assert.equal(main.innerHTML.match(/class="card"/g).length,6)
picks.splice(0,3,'2','0','1');grade();assert.match(el('#answer').textContent,/^3/)
for(let i=0;i<6;i++){
 for(let branch of [0,1]){
 delete runs[i];buttons=[];play(i)
 let n=0;while(buttons.length){const b=buttons[branch?buttons.length-1:0];buttons=[];b.onclick();assert(++n<=7)}
 assert(n>=4);assert(el('#stage').innerHTML.includes('<svg'));back()
 }
}
inherit();assert(main.innerHTML.includes('founders left'));evidence();assert(main.innerHTML.length>100)
console.log('6 games × 2 paths, match, inheritance, findings passed.')
`)
