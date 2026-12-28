"""Exercise the standalone benchmark with Chromium and save measured runs."""
import sys,os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    args=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan'] if os.getenv('USE_SWIFTSHADER') else []
    for kind,counts in enumerate([[0,4,16,64],[4,16,64,128],[4,16,64],[4,16,64]],1):
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=args)
        page=browser.new_page()
        page.goto((root/'Shrine-10.html').as_uri())
        page.evaluate("""async()=>{
          const a=await navigator.gpu.requestAdapter()
          window.dev=await a.requestDevice({requiredFeatures:a.features.has('timestamp-query')?['timestamp-query']:[]})
          window.executor=await openPrice(dev,source)
        }""")
        for n in counts:
            result=page.evaluate('([k,n])=>sweepPrice(executor,tape,k,n)',[kind,n])
            assert len(result['rows'])==9
            print(kind,n,result['choice'],result['clock'],flush=True)
            (root/f'grid{kind}-{n}.json').write_text(json.dumps(result))
        browser.close()
