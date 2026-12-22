const fs=require('fs'),vm=require('vm'),els={}
const document={getElementById:id=>els[id]??={value:1,scrollIntoView(){},append(){}},createElement:()=>({})}
const script=fs.readFileSync('Game-Director-04.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(script+`
function save(id,w,h){fs.writeFileSync(''+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'">'+rect(0,0,w,h,'#112832')+$(id).innerHTML+'</svg>')}
save('field',664,342);save('track',800,124)
for(let k=0;k<rows.length;k++){
 pick(k)
 for(let a=0;a<3;a++){
 agent(a);$('compare').onclick();$('reveal').onclick()
 if($('field').innerHTML.includes('NaN'))throw Error('bad map')
 }
 if(current().grid.some(x=>x.some(v=>v[1]))&&trace.at(-1)[5]!=='Ferry')throw Error('replay '+k)
 bestPlain()
 if((trace.at(-1)[5]==='Ferry')!==!!current().bare.length)throw Error('plain '+k)
}
console.log('27 yards, 81 sampling maps and all plain replays checked')
`,{document,console,fs,window:{},requestAnimationFrame(){}})
