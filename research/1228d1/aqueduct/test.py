from snap import *
import json
with sync_playwright() as a:
 b=launch(a);p=load(b,440,275)
 errors=[];p.on('pageerror',lambda err:errors.append(str(err)))
 out=p.evaluate('''()=>{
 const ok=(x,msg)=>{if(!x)throw Error(msg)}
 const tick=()=>frame(performance.now())
 const pixels=()=>{const a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
 let frames=[]
 const test=(commands,time)=>{
  choose(commands);seek(time);tick();const a=pixels()
  draw(true);const b=pixels()
  let diff=0
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff++
  ok(!gl.getError()&&!diff,'Redraw mismatch')
  frames.push({commands,t,diff,triangles:motion.n/3})
 }
 test([],1.21);const oldUploads=uploads
 camera(1);draw();ok(uploads===oldUploads,'Orbit should retain geometry')
 camera(0);test([],1.72);test([],2.23);test(['west'],2.74)
 test(['shore','west'],3.77);test(['west','east'],4)
 test(['lock','shore','east'],3)
 $('open').click();ok(!$('panel').hidden&&study,'Work orders')
 $('clear').click()
 for(const k of ['lock','east','shore'])$('works').querySelector('[data-k='+k+']').click()
 ok(plan.cost===5&&plan.mode==='hold','Salvage')
 $('extra').value=600;$('extra').dispatchEvent(new Event('input'))
 ok($('restLoad').textContent.includes('Overload'),'Probe')
 $('done').click();ok(!study,'Restore')
 $('orders').firstChild.click();ok(playing,'Play');frame(last+42);ok(t>0,'Advance')
 $('rest').click();ok(t===total&&!playing,'Settle')
 $('sweep').click();ok(plan.clear&&plan.finalAngle>.58,'Cleared angle')
 tick()
 return {staticTriangles:land.n/3,frames,orbitRetained:true,orders:true,ballast:true,webgl:gl.getError()}
}''')
 assert not errors,errors
 print(json.dumps(out,indent=2))
 b.close()
