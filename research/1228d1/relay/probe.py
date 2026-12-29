"""Frozen replay of a real station interaction, plus a colour-only intervention."""
import sys, json, base64, hashlib, zlib, struct
from pathlib import Path
import numpy as np
sys.path.insert(0,'station')
from snap import launch,sync_playwright
src=Path('station/Aphelion.html').read_text()
key='result=vec4(sqrt(tone(col+glow)),1.);'
tag='''
// Label surfaces using only alpha, which the film shader ignores.
vec2 center=r==0?vec2(6.,15.48):(r==3?vec2(37.,5.56):vec2(19.5,26.24));
float rr=length(p.xy-center);
float mask=0.;
if(m==4&&rr<1.045&&p.z>0.&&p.z<1.16)mask=p.z>1.15&&rr<.58?2.:1.;
if(m>=10)mask=3.;
result.a=mask/255.;
'''
assert src.count(key)==1
tmp=Path('marked.html')
tmp.write_text(src.replace(key,key+tag))
out=Path('frames');out.mkdir(exist_ok=True)
meta={'build':hashlib.sha256(src.encode()).hexdigest(),'size':[616,546],'platform':'Chromium / SwiftShader','trials':[]}
sample="""()=>{draw();
let pic=$("c").toDataURL("image/png").split(',')[1]
gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb)
let a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);
gl.bindFramebuffer(gl.FRAMEBUFFER,null)
let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384))
return [btoa(s),pic,gl.getError(),charge,total/3,Array.from(power.slice(slot,slot+3))]}"""
def capture(i,phase,condition):
 raw,png,err,charge,n,lamp=p.evaluate(sample)
 assert err==0 and charge==i+int(condition!='ready') and n==147938
 a=np.frombuffer(base64.b64decode(raw),np.uint8).reshape(546,616,4)[::-1].copy()
 path=f'{i}-{phase}-{condition}'
 (out/(path+'.png')).write_bytes(base64.b64decode(png))
 # Only the labelled colour buffer is needed to recompute the score.
 (out/(path+'.rgba.z')).write_bytes(zlib.compress(a.tobytes(),6))
 return a,lamp
with sync_playwright() as pl:
 b=launch(pl);p=b.new_page(viewport={'width':616,'height':546})
 p.add_init_script('window.requestAnimationFrame = ()=>0')
 p.on('pageerror',lambda e:print('ERROR',e,flush=True))
 p.goto(tmp.resolve().as_uri(),timeout=120000);p.set_default_timeout(120000)
 p.evaluate('window.saved=power.slice();stillLimit=1;prune=false;time=0;bob=0')
 for i,room in enumerate([0,3,5]):
  for phase in [2,0,1]:
   checks=p.evaluate("""([i,r,q])=>{if($('info').open)$('info').close();mode=q;dirty=true;charge=i;
    let [x,y]=links[i];px=x;py=y+(i==1?2.12:-2.12);pitch=-.153;yaw=i==1?Math.PI:0;
    power.set(saved);window.slot=r*21+18;hud();return [free(px,py),near(),here()==r,Math.abs(locs[slot]-x)<.001&&Math.abs(locs[slot+1]-y)<.001]}""",[i,room,phase])
   assert all(checks),checks
   ready,a=capture(i,phase,'ready')
   p.keyboard.press('e')
   live,b0=capture(i,phase,'live')
   assert a==b0
   p.evaluate("""()=>{let v=[.12,.95,.38],sum=power[slot]+power[slot+1]+power[slot+2];
    power.set(v.map(x=>x*sum/1.45),slot)}""")
   linked,c=capture(i,phase,'linked')
   assert abs(sum(a)-sum(c))<.00001
   assert np.array_equal(ready[:,:,3],live[:,:,3]) and np.array_equal(ready[:,:,3],linked[:,:,3])
   data={'relay':i,'phase':phase,'initialPower':a,'livePower':b0,'linkedPower':c}
   for num,name in enumerate(['body','cap','signal'],1):
    m=ready[:,:,3]==num
    assert m.sum()>0
    def diff(v,w):
     d=np.abs(v[m,:3].astype(int)-w[m,:3].astype(int))
     return [int((d.max(axis=-1)>0).sum()),int((d.max(axis=-1)>=8).sum()),int(d.max()),round(float(d.mean()),3)]
    data[name]=dict(n=int(m.sum()),activation=diff(ready,live),intervention=diff(live,linked))
   meta['trials'].append(data);Path('observations.json').write_text(json.dumps(meta,indent=2)+'\n')
   print(i,phase,data['cap'],data['signal'],flush=True)
 b.close()
tmp.unlink()
