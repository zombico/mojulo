const fs=require('fs'),assert=require('node:assert/strict')
const els={},window={},devicePixelRatio=1,requestAnimationFrame=()=>1
function ImageData(data){this.data=data}
const stub=()=>({children:[],setAttribute(){},append(x){this.children.push(x)},getContext(){return {putImageData(x){assert(x.data.some(v=>v))},beginPath(){},arc(){},stroke(){}}},clientWidth:355,clientHeight:420})
const document={getElementById:i=>els[i]??=stub(),createElement:stub}
eval(fs.readFileSync('Humanji-08.html','utf8').split('<script>')[1].split('</script>')[0]+`
draw()
for(let i=1;i<6;i++){setMode(i);draw()}
assert($('test').className==='fail')
$('chosen').onclick();draw();assert(!$('test').className)
for(let i=1;i<5;i++){setView(i);draw()}
console.log('views OK')
`)
