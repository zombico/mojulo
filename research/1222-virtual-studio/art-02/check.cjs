let s=require('fs').readFileSync('Art-Direction-02.html','utf8').split('<script>')[1].split('</script>')[0]
const el={},document={querySelector:x=>el[x]??={style:{}},querySelectorAll:()=>[]}
eval(s+`
for(let m of [0,1,2]){
tab(m);console.log(m,sel('main').innerHTML.match(/<img/g).length)
for (const k of sel('main').innerHTML.matchAll(/(?:onclick|oninput|onchange)="([^"]+)"/g)) new Function(k[1])
}
wipeTo(26);console.log(sel('#wipe').style.clipPath)
tab(0);picks.splice(0,3,'1','2','0');grade();console.log(sel('#result').textContent)
`)
