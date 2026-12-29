"""Render the six views of a single observation with the lab's own readouts."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[2],args=[
        '--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1660,'height':1676})
    page.goto(Path(sys.argv[1]).resolve().as_uri()+'#capture')
    page.add_style_tag(content='#stage{position:fixed;inset:0;width:784px;height:441px}')
    page.evaluate("""()=>{
        window.dispatchEvent(new Event('resize'))
        const plate=document.createElement('canvas')
        plate.width=1660;plate.height=1676
        plate.style='position:absolute;left:0;top:0;width:1660px;height:1676px;z-index:22'
        const g=plate.getContext('2d')
        g.fillStyle='#091318'
        g.fillRect(0,0,1660,1676)
        g.fillStyle='#83e4cc';g.font='bold 19px monospace'
        g.fillText('MOJULO    /    SCIENCE STUDIO            1228d1    /    HYDRO 01',36,42)
        g.fillStyle='#eff8f7';g.font='55px Georgia,serif'
        g.fillText('The Water That Went Around',34,108)
        g.textAlign='right';g.fillStyle='#bfcdce';g.font='24px system-ui'
        g.fillText('Flood    /    60 m head    /    100 m³/s inflow',1624,102)
        const read=id=>document.getElementById(id).textContent
        for(const [i,id] of ['dam','penstock','turbine','generator','plant','spillway'].entries()){
            shot(id,'Flood',i===3||i===4?0:1,true,1.2)
            const x=36+(i%2)*804,y=142+Math.floor(i/2)*506
            g.drawImage(document.querySelector('canvas'),x,y)
            g.textAlign='left';g.font='bold 21px monospace';g.fillStyle='#82dfc9'
            g.fillText('0'+(i+1),x,y+476)
            g.font='600 25px system-ui';g.fillStyle='#f0f4f3'
            g.fillText(id.charAt(0).toUpperCase()+id.slice(1),x+46,y+477)
            g.font='23px system-ui';g.textAlign='right';g.fillStyle='#b9ccce'
            g.fillText(read('measure')+'    '+read('number'),x+784,y+477)
        }
        document.body.append(plate)
    }""")
    page.screenshot(path=sys.argv[3],quality=95,type='jpeg')
    browser.close()
