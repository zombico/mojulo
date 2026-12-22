const fs=require('fs'),vm=require('vm'),els={}
const document={getElementById:id=>els[id]??={value:1,scrollIntoView(){},append(){}},createElement:()=>({})}
const script=fs.readFileSync('Game-Director-02.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(script+`
function save(){fs.writeFileSync('yard'+i+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 525">'+$('plan').innerHTML+'</svg>')}
save()
for(let d of [0,10,20,30,40,50,60]){
wait=d;panels();console.log(d,$('summary').textContent)
for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let q of [0,1]){
swap(a,b,q)
if(!!available(a,b,q)!==(frames.at(-1)[5]==='Ferry'))throw Error([a,b,q,d])
if($('plan').innerHTML.includes('NaN'))throw Error('nan')
}}
for(let a=0;a<5;a++)for(let n=0;n<cases[a].length;n++){
example(a,n);f=Math.floor(frames.length*.5);draw();save();console.log(a,n,frames.length-1,frames.at(-1)[5])}
fly();if(frames.at(-1)[5]!=='Ferry'||frames.length!==141)throw Error('air')
start(true);press('ArrowRight');for(let a=1;a<40;a++)tick(a*17)
if(s.hero.p[1]<=-7.5)throw Error('motion')
console.log('ok')
`,{document,console,fs,window:{},requestAnimationFrame(){}})
