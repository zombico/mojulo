const fs=require('fs'),vm=require('vm'),els={}
const document={getElementById:id=>els[id]??={value:1,scrollIntoView(){},append(){}},createElement:()=>({})}
const script=fs.readFileSync('Game-Director-03.html','utf8').split('<script>')[1].split('</script>')[0]
vm.runInNewContext(script+`
let checks=0
for(let k=0;k<8;k++){
 for(let h=0;h<3;h++){
 loadCase(k,h)
 for(let a=0;a<stages().length;a++){
 if(h>0&&a!==2)continue
 d=a
 for(let z=0;z<tests[i].length;z++){
 q=z
 let ok=values(d),r=limits()
 t=ok.length?ok[ok.length>>1]:r[0];start()
 const trial=G.play(card,worlds[i],l,G.script(i,q,t).p)
 if(G.wins(i,q,trial)!==ok.includes(t))throw Error([k,h,a,z,t,ok])
 if($('plan').innerHTML.includes('NaN'))throw Error('nan')
 if(z===0&&h===0&&a===2)fs.writeFileSync('gd'+k+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 525">'+$('plan').innerHTML+'</svg>')
 checks++
 }
 }
 }
 console.log(k,checks)
}
for(let a of [0,1,2,3,4]){toll(a,0,195);console.log(a,frames.at(-1)[5]);toll(a,1,68);console.log(a,frames.at(-1)[5])}
start(true);press('ArrowRight');for(let a=1;a<40;a++)tick(a*17)
if(s.hero.p[1]<=-7.5)throw Error('motion')
console.log('ok')
`,{structuredClone,document,console,fs,window:{},requestAnimationFrame(){}})
