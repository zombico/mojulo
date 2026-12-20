from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'])
 p=b.new_page(viewport={'width':1000,'height':564},offline=True)
 err=[]
 p.on('pageerror',lambda e:err.append(str(e)))
 p.goto(Path('River-WebGPU.html').resolve().as_uri()+'#flood')
 p.wait_for_function('window.ready&&!dirty',polling=200,timeout=90000)
 p.evaluate('device.queue.onSubmittedWorkDone()')
 p.keyboard.press('3')
 p.wait_for_function('cam[2]===48&&!dirty')
 p.evaluate('device.queue.onSubmittedWorkDone()')
 assert p.evaluate('gpuErrors.length===0&&historyId==="flood"') and not err
 print('PASS')
