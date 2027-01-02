"""Check keyboard handoff, autosave and the compass on the unmodified live clock."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':1100,'height':700},device_scale_factor=.4)
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:250]))
 p.set_default_timeout(180000)
 p.goto(Path('Artesia-07b.html').resolve().as_uri())
 p.wait_for_function('!!window.review')
 p.locator("#tour7").click()
 p.wait_for_function("crossing.cursor>2")
 p.locator("#stop7").click()
 p.locator("#take7").click()
 p.keyboard.down("w")
 p.wait_for_function("crossing.state.z<37")
 p.keyboard.up("w")
 p.keyboard.press("m")
 p.locator("#home7").click()
 p.locator("#back7").click()
 p.locator('#watch').click()
 p.wait_for_function('review.game.reef.live')
 p.keyboard.press('p')
 assert p.locator('#play').inner_text()=='Play'
 p.locator('#nextRoom').click()
 p.locator('#take').click()
 start=p.evaluate('review.game.hero.p[0]')
 p.keyboard.down('a')
 p.wait_for_function('x=>review.game.hero.p[0]<x-.34',arg=start)
 p.keyboard.up('a')
 p.keyboard.press('m')
 assert p.locator('#chart').is_visible()
 p.keyboard.press('m')
 p.keyboard.press('p')
 p.locator('#title').click()
 p.locator('#resume').click()
 assert p.evaluate('review.game.reef.live && review.game.reef.inside && !review.replay')
 assert not errors,errors
 print('Live clock, replay, pause, scene skip, takeover, walking, chart and saved return passed.')
 b.close()
