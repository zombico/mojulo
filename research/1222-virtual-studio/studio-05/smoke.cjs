const fs=require('fs'),assert=require('assert'),s=fs.readFileSync('Studio-Bible-05.html','utf8').split('<script>')[1].split('</script>')[0]
let el={},buttons=[]
const document={getElementById:k=>el[k]??={append:b=>buttons.push(b)},querySelectorAll:()=>[],createElement:()=>({})}
eval(s+`
for(let e=0;e<4;e++)for(let l=0;l<5;l++){
 preset(e,l); assert($('rows').innerHTML.includes('Cinema')||$('rows').innerHTML.includes('Rabbit'))
 assert.equal($('ranking').innerHTML.match(/<tr/g).length,25)
 assert.equal($('grid').innerHTML.match(/<article>/g).length,10)
}
preset(1,1);assert($('score').innerHTML.includes('4 / 4'))
for(let i=0;i<6;i++){buttons=[];preset(i%3,1);buttons[0].onclick()}
assert(view(state).end)
console.log('All 20 combinations and playthrough passed with DOM stubs')
`)
