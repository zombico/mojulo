# Optional. Build in this directory first. Requires Chromium and Playwright.
from snap import *
import json,tempfile
with sync_playwright() as a, tempfile.TemporaryDirectory() as tmp:
 b=launch(a);p=load(b,480,270)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 result=p.evaluate('''()=>{
 const samples=[]
 const assert=(condition,why)=>{if(!condition)throw Error(why)}
 const pixels=()=>{const a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
 const compare=label=>{
  draw();const cached=pixels(),cost=metric
  forceFull=true;draw();const fresh=pixels();forceFull=false
  assert(metric.rebuilt===2,'Full reference')
  let differences=0,max=0
  for(let i=0;i<cached.length;i++)if(cached[i]!==fresh[i]){differences++;max=Math.max(max,Math.abs(cached[i]-fresh[i]))}
  samples.push({label,staticPasses:cost.rebuilt,instanceBytes:cost.upload,differences,max})
  assert(differences===0&&gl.getError()===gl.NO_ERROR,'Pixel mismatch '+label)
 }
 compare('Held')
 assert(metric.triangles===624*8,'Facet count')
 t=active.first+.11;compare('Release in progress')
 assert(samples.at(-1).staticPasses===0,'Static surfaces')
 const flux=saved.output.flux,light=saved.output.lamps
 mode=2;compare('Consequences only')
 assert(saved.output.shapes.length===0,'Hide body')
 assert(JSON.stringify([flux,light])===JSON.stringify([saved.output.flux,saved.output.lamps]),'Lighting altered')
 mode=0;pick(1);compare('Petals')
 camera(1);compare('Balcony')
 assert(samples.at(-1).instanceBytes===0&&samples.at(-1).staticPasses===2,'Orbit')
 mono=true;compare('Grayscale')
 const gray=pixels();for(let i=0;i<gray.length;i+=4)assert(gray[i]===gray[i+1]&&gray[i]===gray[i+2],'Gray')
 mono=false;camera(0);pick(3);t=active.last+.1;compare('After contact')
 pick(4);compare('Imported curves')
 const old=active;study(true);compare('Carry off')
 const now=t
 assert(active.nodes[280].landing.material==='stone','No carry')
 $('full').click();compare('Carry on')
 assert(t===now&&active.nodes[280].landing.material==='water','Full carry')
 $('return').click();assert(active===old&&t===active.hero,'Study restore')
 panel(true)
 const control=(k,v,ev='input')=>{const el=$(k);el.value=v;el.dispatchEvent(new Event(ev))}
 control('paths','Wings','change');control('motion','Sway','change')
 control('release','Fold','change');control('material','Moon ice','change')
 assert(active.reuseFlight,'Colour')
 control('wind','1.77');assert(active.reuseSource&&!active.reuseFlight,'Wind')
 control('sample','42');$('arrive').click()
 assert(trace===42&&t===active.nodes[42].contact,'Probe selection')
 compare('Remix')
 $('preview').click();window.later(clock+32)
 assert(playing&&t>0,'Clock');toggle()
 assert(!playing,'Stop')
 return {width:W,height:H,hdr,staticTriangles:count/3,samples}
}''')
 with p.expect_download() as job:p.evaluate("$('save').click()")
 f=Path(tmp)/'saved.json'
 job.value.save_as(f)
 expected=json.loads(f.read_text())
 assert expected['release']['gust']==1.77
 p.evaluate("pick(0)")
 p.set_input_files('#file',f)
 p.wait_for_function("active.r.release.gust===1.77",polling=100)
 assert p.evaluate('active.r')==expected
 f.write_text('{"version":-2}')
 p.set_input_files('#file',f)
 p.wait_for_function("$('footnote').textContent.startsWith('Could not')",polling=100)
 assert p.evaluate('active.r')==expected
 assert not errors,errors
 result.update(validRoundTrip=True,invalidInputRetainedCast=True,engine=b.version)
 print(json.dumps(result,indent=2));b.close()
