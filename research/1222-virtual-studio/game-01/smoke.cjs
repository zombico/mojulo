const fs=require('fs'),vm=require('vm'),els={}
const document={getElementById:id=>els[id]??={value:1,scrollIntoView(){},append(){}},documentElement:{style:{setProperty(){}}},createElement:()=>({})}
const script=fs.readFileSync('Studio-Bible-06.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(script+`
fs.writeFileSync('court.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 508">'+$('court').innerHTML+'</svg>')
for(let i=0;i<5;i++){
 choose(i)
 for(let a=0;a<12;a++){if(i===4&&a===10)continue;exercise(a);tick(150*a);f=trail.length-1;draw();if($('court').innerHTML.includes('NaN'))throw Error('nan')}
 for(let lane of [3,4])for(let j=0;j<12;j++){
 const q=L.trial(cards[i],lane,L.offsets[j])
 if(+q.top+2*q.cross!==data[i].lanes[lane-3][j])throw Error('diverged')}
 start(true);keys.add('KeyW');for(let h=0;h<60;h++)tick(2000+h*17)
 if(s.hero.p[1]<=-6)throw Error('stuck');start()
}
console.log('Five profiles, 59 replays, 120 approaches and live movement OK')
`,{document,console,fs,window:{},requestAnimationFrame(){}})
