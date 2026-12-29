from snap import *
import json
with sync_playwright() as a:
 b=launch(a);p=load(b,768,432)
 p.screenshot(path='screen.jpg')
 result=p.evaluate('''()=>{
 const assert=(v,k)=>{if(!v)throw Error(k)}
 const pixels=()=>{const q=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,q);assert(gl.getError()===0,'GL');return q}
 const hash=q=>q.reduce((a,x)=>Math.imul(a^x,16777619)>>>0,2166136261).toString(16)
 const report={width:W,height:H,hdr,triangles:count/3,styles:{},budgets:[],cameras:[]}
 const render=()=>{later(performance.now());return pixels()}
 for(let i=0;i<6;i++){
  buttons[i].click()
  const q=render(),cached={...metric}
  assert(!cached.uploads&&!cached.rebuilds&&!cached.lighting,'cache')
  forced=true;draw();forced=false
  const full=pixels(),diff=q.reduce((s,x,i)=>s+(x!==full[i]),0)
  report.styles[names[i]]={hash:hash(q),diff,cached,forced:metric}
  assert(diff===0,'reference mismatch '+i+' '+diff)
 }
 assert(new Set(Object.values(report.styles).map(x=>x.hash)).size===6,'different looks')
 buttons[4].click()
 for(budget=0;budget<=2;budget++){
  dirty=true;const q=render()
  report.budgets.push({hash:hash(q),...metric})
  assert(metric.counts.moving+metric.counts.settled===160&&metric.shadowFaces===0,'pieces')
  forced=true;draw();forced=false
  assert(hash(pixels())===hash(q),'budget reuse')
 }
 budget=1;dirty=true;const init=hash(render())
 $('witness').click();const w=render()
 $('shading').click();const off=render()
 const changed=w.reduce((s,x,i)=>s+(Math.abs(x-off[i])>5),0)
 assert(changed>W*H*.01,'shade')
 report.shadeChannelsOverFive=changed
 $('reset').click();assert(hash(render())===init,'reset')
 $('witness').click();render();$('witness').click();assert(hash(render())===init,'witness restoration')
 $('play').click();later(lastTick+40);assert(playing&&t<0,'play');$('play').click();assert(!playing,'pause')
 for(let i=0;i<9;i++){
  $('cam').selectedIndex=i;$('cam').dispatchEvent(new Event('change'))
  go([.01,.15,.91,1.36,2.9,4.8,6,7.8,8.87][i])
  report.cameras.push({t,view,hash:hash(render())})
 }
 for(const mat of ['glass','brass','timber','stone']){
  $('mat').value=mat;$('mat').dispatchEvent(new Event('change'));$('ping').click();render()
  assert(active.material===mat&&trace===active.trigger.id&&view===1,'screen')
  $('drop').click();render();assert(view===2,'water')
 }
 $('reset').click();render()
 report.receivers=[]
 function plinth(){
  const q=render()
  let sum=0,n=0
  for(let y=H*.44|0;y<H*.56;y++)for(let x=W*.46|0;x<W*.54;x++){
   const i=(y*W+x)*4;sum+=.2126*q[i]+.7152*q[i+1]+.0722*q[i+2];n++
  }
  return {luma:sum/n,hash:hash(q),transmission:airflow.transmission}
 }
 camera(7);witness()
 for(let age of [3.4,4.5,6.5]){
  for(let v of [0,1,3]){
   go(age);vents=v;shade=true;const dark=plinth()
   shade=false;dirty=true;const lit=plinth()
   report.receivers.push({age,v,dark,lit})
   assert(dark.luma<lit.luma,'light must respond '+age+' '+v)
  }
 }
 const r=report.receivers
 assert(r[0].dark.hash===r[1].dark.hash&&r[1].dark.hash===r[2].dark.hash,'prior cause')
 $('reset').click();render();$('compare').click();const actual=hash(render())
 assert(split&&reference.east===0&&airflow.east>0&&t===5.6,'split')
 $('compare').click();assert(hash(render())===actual,'single vs split')
 const retained=hash(pixels())
 go(8.2);render();go(5.6);assert(hash(render())===retained,'replay')
 const materialHash=JSON.stringify(active.contacts)
 ventButtons[3].click();render();assert(metric.uploads===0,'shutter geometry')
 assert(JSON.stringify(active.contacts)===materialHash,'contacts changed')
 const restored=hash(pixels())
 forced=true;draw();forced=false;assert(hash(pixels())===restored,'gate reset')
 $('options').click();$('reset').click();render()

 return report
}''')
 Path('browser.json').write_text(json.dumps(result,indent=2))
 p.screenshot(path='options.jpg')
 p.set_viewport_size(dict(width=390,height=844))
 p.evaluate('panel(false);resize();dirty=true;later(performance.now())')
 p.screenshot(path='mobile.jpg')
 p.evaluate('panel(true)')
 p.screenshot(path='mobile2.jpg')
 b.close()
 print('passed')
