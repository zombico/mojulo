const fs=require('fs'),assert=require('assert')
const elements={},document={getElementById:id=>elements[id]??={}}
const s=fs.readFileSync('Studio-Bible-02.html','utf8').split('<script>')[1].split('</script>')[0]
eval(s+`
for(let i=0;i<3;i++)for(let j=0;j<2;j++){
way(i);round(j)
for(let a=-1;a<d['ABC'[i]][j].events.length;a++){
see(a);assert(by('art').src.startsWith('data:image/webp'));assert(by('why').textContent.length)
}
}
console.log('All viewer states passed with DOM stubs.')
`)
