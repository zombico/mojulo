"""Offline Chromium smoke checks for the generated film."""
import json, os, subprocess
from pathlib import Path
from branding import show_watermark
for kind in ("game","animation","film",None):
 assert not show_watermark({"production":kind})
assert not show_watermark({})
for kind in ("science","explainer"):
 assert show_watermark({"production":kind})
from playwright.sync_api import sync_playwright
info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_chapters','-show_streams','-of','json','The-Crossing.mp4']))
assert len(info['chapters'])==6
assert [s['tags']['language'] for s in info['streams'] if s['codec_type']=='audio']==['eng','fra','spa','zxx']
for code in ('en','fr','es'):
 cues=json.loads(Path(f'access/{code}.json').read_text())['cues']
 assert len(cues)==9
 for cue in cues:
  n=cue['narration']
  assert cue['start']==n['start']<n['spokenEnd']<=cue['end'] and n['text']==cue['text']
assert [s['tags']['language'] for s in info['streams'] if s['codec_type']=='subtitle']==['eng','fra','spa']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(locale='fr-CA',reduced_motion='reduce',offline=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)[:150]))
 page.goto(Path('The-Crossing.html').absolute().as_uri())
 wait=page.wait_for_function
 wait('v.readyState>=1 && v.textTracks[1].cues?.length===9')
 assert page.title()=='La Traversée'
 assert page.evaluate("voiceMode===1 && a.src.endsWith(data.voices.fr)")
 page.evaluate('v.play()')
 wait('!a.paused && a.currentTime>0.1')
 page.evaluate('v.pause()')
 page.select_option('#cc','off')
 wait('Array.from(v.textTracks).every(t=>t.mode==="disabled")')
 page.select_option('#cc','es')
 page.select_option('#language',index=0)
 wait('v.readyState>=1 && v.textTracks[2].cues?.length===9')
 page.locator('#list button').nth(4).press('Enter')
 wait('v.currentTime>21.6 && v.currentTime<25 && !v.paused')
 page.select_option('#voice',index=1)
 page.select_option('#speed',index=1)
 wait('!a.paused && a.playbackRate===0.75 && Math.abs(v.currentTime-a.currentTime)<0.2')
 page.click('#lab')
 page.locator('#area').press('End')
 assert page.inner_text('#rate')=='+2×' and page.evaluate('!motion && v.paused && a.paused')
 page.click('#back')
 page.select_option('#language',index=2)
 wait('v.readyState>=1')
 assert page.evaluate("voiceMode===1 && a.src.endsWith(data.voices.es)")
 page.click('summary')
 page.set_input_files('#file','voice-es.wav')
 wait('voiceMode===2')
 page.evaluate('v.currentTime=44.6;v.play()')
 page.wait_for_selector('#end')
 assert page.title()=='El Cruce'
 page.set_viewport_size({'width':375,'height':800})
 assert page.evaluate('document.documentElement.scrollWidth<=375')
 assert not errors,errors
 browser.close()
print('Offline player checks passed')
