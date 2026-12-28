"""Offline test on six real standalone pages. Requires Node 24 and Python Playwright."""
import json,os,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
# Independent control interpreter. Use the page's actual mission, camera,
# composition and HUD, with no additional game code in the generated pages.
fly="""async ({rows,ticks,index})=>{
 probe.newRun()
 const s=probe.run(),steer=d=>Math.max(-1,Math.min(1,d/11))
 for(let i=0;i<5000&&s.phase!==4&&probe.mode()==='play';i++){
   const dest=s.phase===0?[24,168]:s.phase===1?[11,107]:[12,-98]
   let x=steer(dest[0]-s.p.x),z=steer(dest[1]-s.p.z)
   if(s.phase===1)z=-1
   if(s.phase===2){x=Math.sin(s.age*1.2)*.9;z=0}
   probe.update(1/60,{x,z,fire:s.phase===2,boost:false})
 }
 if(s.phase!==4)throw Error('Approach did not reach Rhino')
 const events=[],trace=[]
 let mark=null,impact=null,seen=null
 for(let i=0;i<ticks&&s.phase===4&&probe.mode()==='play';i++){
   const hp=s.hp,ap=s.ap,lock=s.over
   const input={x:0,z:0,boost:false,fire:false}
   for(const [a,b,x,z,u,f] of rows){
     if(i<a||i>=b)continue
     if(x||z)Object.assign(input,{x,z,boost:!!u})
     if(f)input.fire=true
   }
   probe.update(1/60,input)
   if(mark===null&&s.warning)mark=i
   if(impact===null&&s.impacts.some(e=>e.k===1.35))impact=i
   if(s.hp<hp)events.push(['damage',i])
   if(s.over>0&&lock<=0)events.push(['lock',i])
   trace.push([s.p.x,s.p.z,+(ap>s.ap),+input.boost])
   if(i===170+index*5){
     const before=JSON.stringify(MojuloVisit.snapshot())
     const frames=flightGPU.report().frames
     if((index%2===1)!==(probe.view()==='cockpit'))document.querySelector('#seat').click()
     else probe.draw()
     await flightGPU.done()
     const stats=flightGPU.report(),report=probe.report()
     if(stats.frames<=frames||!stats.triangles||stats.faults.length)throw Error('Missing WebGPU frame')
     if(JSON.stringify(MojuloVisit.snapshot())!==before)throw Error('Drawing changed mission')
     seen={triangles:stats.triangles,spent:report.spent,limit:report.limit,view:probe.view()}
   }
 }
 const actual={clear:s.phase===5,hull:s.hp,distance:Math.hypot(s.p.x-12,s.p.z+98),
   boost:s.boost,heat:s.heat,locked:s.over>0,ticks:trace.length,armour:Math.max(0,s.ap)}
 return JSON.stringify({seen,result:{actual,events,trace,mark,impact}})
}"""
def match(a,b,path='run'):
    if a==b:return 0
    if isinstance(a,dict) and isinstance(b,dict) and a.keys()==b.keys():
        return max((match(v,b[k],path+'.'+k) for k,v in a.items()),default=0)
    if isinstance(a,list) and isinstance(b,list) and len(a)==len(b):
        return max((match(v,b[i],path+'['+str(i)+']') for i,v in enumerate(a)),default=0)
    if type(a) in (float,int) and type(b) in (float,int) and abs(a-b)<1e-9:
        return abs(a-b)
    raise AssertionError((path,str(a)[:100],str(b)[:100]))

flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--js-flags=--max-old-space-size=340 --expose-gc']
if os.getenv('USE_SWIFTSHADER'):
    flags+=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
            '--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader']
with TemporaryDirectory() as d,sync_playwright() as pw:
    subprocess.run(['node',root/'gpu-handoff.mjs',d],check=True)
    count=steps=0
    max_error=0
    for src in sorted(Path(d).glob('*.json')):
        trial=json.loads(src.read_text())
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
        try:
            p=b.new_page(offline=True,viewport={'width':720,'height':405})
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)[:280]))
            p.on('console',lambda m:errors.append(m.text[:280]) if m.type=='error' else None)
            p.add_init_script('window.requestAnimationFrame=()=>0')
            p.goto(src.with_suffix('.html').resolve().as_uri()+'?verify&webgpu')
            p.wait_for_function('window.ready || document.querySelector("#loading").textContent.includes("Unable")',polling=100,timeout=60000)
            assert not errors and p.evaluate('flightGPU.backend')=='WebGPU',errors
            p.evaluate('()=>{if(window.gc)gc()}')
            cleared=[];ready=[];polygons=[]
            for i,pilot in enumerate(trial['runs']):
                result=json.loads(p.evaluate(fly,dict(rows=pilot['rows'],ticks=trial['ticks'],index=i)))
                seen=result['seen']
                assert seen and seen['spent']<=seen['limit']==trial['pages'] and not errors,(seen,errors)
                assert seen['view']==('cockpit' if i%2 else 'chase')
                polygons.append(seen['triangles'])
                max_error=max(max_error,match(result['result'],pilot['reference'],pilot['id']))
                a=result['result']['actual']
                count+=1;steps+=a['ticks']
                if a['clear']:cleared.append(pilot['id'])
                if (a['clear'] and a['hull']==100 and a['distance']<=6 and a['boost']>=.90 and
                    not a['locked'] and a['heat']<=.30 and a['ticks']<=756):ready.append(pilot['id'])
            assert (cleared,ready)==(trial['clear'],trial['ready'])
            print(src.stem,'cleared',len(cleared),'ready',len(ready),'sample triangles',min(polygons),max(polygons),flush=True)
        finally:
            b.close()
    assert count==72
    print('PASS',count,'browser traces and live WebGPU samples,',steps,'encounter steps. Maximum numeric delta',max_error)
