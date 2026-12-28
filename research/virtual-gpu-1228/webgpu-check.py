"""Replay one section per process. Requires the generated page, CPU RGBs and Playwright."""
from playwright.sync_api import sync_playwright
import os,sys,json
from pathlib import Path
from statistics import median
D=Path(sys.argv[1]).resolve()
section=int(sys.argv[2])
assert section in range(5)
with sync_playwright() as p:
    args=['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan'] if os.getenv('USE_SWIFTSHADER') else []
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=args+['--allow-file-access-from-files'])
    page=browser.new_page()
    page.on('pageerror',lambda e:print(e,flush=True))
    (D/'test.html').write_text('<title>WebGPU replay</title>')
    page.goto((D/'test.html').as_uri())
    js=(Path(__file__).resolve().parents[2]/'world/render/merit-gpu.mjs').read_text().replace('export ','')
    print(page.title(),flush=True)
    print(page.evaluate('''async()=>{
      '''+js+'''
      const a=await navigator.gpu.requestAdapter()
      const d=await a.requestDevice({requiredFeatures:a.features.has('timestamp-query')?['timestamp-query']:[]})
      window.tape=await (await fetch('tape.json')).json()
      window.runner=await openMeritGPU(d,new Uint8Array(await (await fetch('source')).arrayBuffer()))
      await runner.draw(tape[0],{read:true,measure:true})
      return [a.info.vendor,a.info.architecture,runner.allocated]
    }'''))
    import numpy as np
    import base64
    details=[]
    with (D/'after.rgb').open('rb') as selective,(D/'ref.rgb').open('rb') as direct:
        size=512*288*3
        for i in range(section*36,(section+1)*36):
            pair=page.evaluate('''async i=>{
              const ret=[]
              for(const j of i%2?[1,0]:[0,1]){
                const start=performance.now()
                const {ms,rgba}=await runner.draw(tape[i],{full:!!j,measure:true,read:true})
                const wall=performance.now()-start
                const array=new Uint8Array(512*288*3)
                for(let k=0;k<array.length/3;k++)for(let c=0;c<3;c++)array[3*k+c]=rgba[4*k+c]
                let s=''
                for(let k=0;k<array.length;k+=16384)s+=String.fromCharCode(...array.subarray(k,k+16384))
                ret[j]={ms:ms??null,wall,rgb:btoa(s)}
              }
              return ret
            }''',i)
            for f,r in zip((selective,direct),pair):
                f.seek(i*size)
                cpu=np.frombuffer(f.read(size),np.uint8)
                gpu=np.frombuffer(base64.b64decode(r.pop('rgb')),np.uint8)
                assert len(cpu)==len(gpu)==size
                err=np.abs(cpu.astype('int16')-gpu).reshape(-1,3).max(axis=1)
                r.update(over=int((err>1).sum()),peak=int(err.max()))
            details.append(pair)
    (D/f'check-{section}.json').write_text(json.dumps(details))
    for j in range(2):
        count=sum(pair[j]['over'] for pair in details)
        print(['selective','direct'][j],count,'pixels outside one level, median readback run ms',median(pair[j]['wall'] for pair in details))
        assert count<36*512*288*.001
    browser.close()
