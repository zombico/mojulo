const assert=require('node:assert/strict'),fs=require('fs')
const script=fs.readFileSync('Studio-Bible-01.html','utf8').split('<script>')[1].split('</script>')[0]
const nodes={},document={getElementById:id=>nodes[id]??={value:''}}
eval(script+`
assert.equal(el('art').src,images.reed)
act('law',true);assert(el('handoff').textContent.includes('institution'))
el('note').value='test';el('check').checked=true;act('approve')
act('take','ash');assert.equal(el('art').src,images.ash)
act('restore');assert.equal(el('art').src,images.reed)
base();act('approve');assert(el('status').textContent.includes('painted'))
base();act('geometry');assert(el('status').textContent.includes('Outside'))
for (let k of ['childhood','adventure','decline']){act('commission',k);assert.equal(state.brief,k)}
for(const k of el('options').innerHTML.matchAll(/onclick="([^"]+)"/g))new Function(k[1])
console.log('UI smoke passed')
`)
