"""Record the live standalone page using Playwright and Chromium. Silent, 12 frames/s."""
import sys, base64, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

cuts = [
    ('spillway','Flood',1,'Where does the water go?'),
    ('dam','Flood',1,'100 in. 40 to the turbine. 60 over the gates.'),
    ('penstock','Flood',1,'Head sets the speed of the jet.'),
    ('turbine','Flood',1,'The jet turns the runner.'),
    ('generator','Flood',0,'The shaft drives the generator.'),
    ('plant','Shutdown',0,'All 100 m³/s bypass the turbine.'),
    ('spillway','Divert 20',1,'80 spill. 20 through the turbine.'),
    ('spillway','Draw down',1,'Same spill. Twice the power.'),
    ('plant','Draw down',1,'The extra water comes from storage.'),
]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=sys.argv[2],args=[
        '--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':960,'height':540})
    page.goto(Path(sys.argv[1]).resolve().as_uri()+'#capture')
    page.add_style_tag(content='#stage{position:fixed;inset:0;width:100vw;height:100vh}')
    page.evaluate("""()=>{
      window.dispatchEvent(new Event('resize'))
      const c=document.createElement('canvas')
      c.width=960;c.height=540
      const g=c.getContext('2d')
      window.record=([i,name,trial,note])=>{
        sample(i/12,(i/24-.5)*.115,1+i/480)
        g.drawImage(document.querySelector('canvas'),0,0)
        const shade=g.createLinearGradient(0,352,0,540)
        shade.addColorStop(0,'#06141b00');shade.addColorStop(1,'#031117fc')
        g.fillStyle=shade;g.fillRect(0,352,960,188)
        g.fillStyle='#ffffff';g.font='32px Georgia,serif';g.fillText(note,30,468)
        g.fillStyle='#9af3df';g.font='bold 17px monospace'
        const txt=id=>document.getElementById(id).textContent
        g.fillText(txt('mw')+' MW     •     '+txt('spill')+' spill     •     '+txt('end')+' after 60 s',32,505)
        return c.toDataURL('image/jpeg',.96).split(',')[1]
      }
    }""")
    captions=['drawbox=x=23:y=21:w=420:h=34:color=0x0a1e26:t=fill']
    for i,(name,trial,_,_) in enumerate(cuts):
        title='SCIENCE STUDIO   /   '+name.upper()+'   /   '+trial.upper()
        captions.append(f"drawtext=font=monospace:fontsize=14:fontcolor=0x93ead5:x=36:y=32:text='{title}':enable='between(n,{24*i},{24*i+23})'")
    encoder=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','12',
        '-vcodec','mjpeg','-i','-','-an','-vf',','.join(captions),'-c:v','libx264','-threads','3','-pix_fmt','yuv420p',
        '-crf','16','-movflags','+faststart',sys.argv[3]],stdin=subprocess.PIPE)
    for name,trial,day,note in cuts:
        print(name,trial,flush=True)
        page.evaluate('args=>shot(...args)',[name,trial,day,False])
        for i in range(24):
            data=page.evaluate('args=>record(args)',[i,name,trial,note])
            encoder.stdin.write(base64.b64decode(data))
    encoder.stdin.close()
    if encoder.wait():
        raise RuntimeError('Video encoding failed')
    browser.close()
