let s=require('fs').readFileSync('Art-Direction-01.html','utf8').split('<script>')[1].split('</script>')[0]
const el={},document={querySelector:x=>el[x]??={},querySelectorAll:()=>[]}
eval(s+`
for(let m of [0,1,2]){
mode(m);console.log(m,$('main').innerHTML.match(/<img/g).length)
}
mode(0);picks.splice(0,3,'2','0','1');grade();console.log($('#result').textContent)
`)
