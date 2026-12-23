const fs=require('fs'),assert=require('assert'),{createCanvas}=require('@napi-rs/canvas')
let els={};for(let [name,w,h] of [['game',1500,900],['film',1000,600],['page',1500,2010]])els[name]=createCanvas(w,h)
const document={getElementById:i=>els[i]??={},querySelectorAll:()=>[]},window={addEventListener(){}},requestAnimationFrame=()=>{}
eval(fs.readFileSync('Humanji-02.html','utf8').split('<script>')[1].split('</script>')[0]+`
function sim(x,y){press(x,y);lift();for(let i=0;i<300;i++)update(.02,i*.02)}
sim(320,285);assert.equal(s.view,'box');sim(822,260);assert(s.keys);sim(954,46);sim(887,131);assert.equal(s.view,'fridge');sim(411,510);assert(s.post&&s.hold&&s.sw[0].x===762)
press(762,205);slide(939,366);lift();assert(s.sw[0].d===-1&&!s.hold);press(916,366);slide(380,178);lift();assert.equal(s.sw[0].x,380)
let prior=JSON.stringify(s);tab(1);tab(2);for(let f=0;f<1968;f+=17)seek(f);seek(1967);tab(0);assert.equal(prior,JSON.stringify(s))
$('reset').onclick();sim(94,213);assert.equal(s.view,'bag');sim(960,53);sim(855,187);sim(320,495);assert(s.post&&!s.keys);sim(954,48);sim(360,258);sim(811,294);assert(s.keys&&!s.hold);sim(944,46);sim(640,359);assert.equal(s.view,'oven')
for(let i=1;i<6;i++)loop(i*30)
console.log('checks pass')`)
