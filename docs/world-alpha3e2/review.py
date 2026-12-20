from pathlib import Path
import base64,json,random
from PIL import Image
here=Path(__file__).parent
# Reuse the existing offline comparison controls and add a post-reveal draft view.
source=(here.parent/'world-alpha3e1/review.py').read_text()
html=source.split('html="""')[1].split('"""')[0]
assert 'All five' in html and 'const names=' in html
order=random.Random(3202).sample(list('jqmthx'),6)
names=dict(j='Brief alone',q='Visual',m='Measurements',t='Both',h='Both + catalyst',x='Shuffled control')
runs=json.loads((here/'decisions.json').read_text())
frames={}
for v in ['cut','market','span']:
    for letter,k in zip('ABCDEF',order):
        for suffix in ([''] if k=='x' else ['','0']):
            stem=v+letter+suffix
            p=Path(stem+'.webp')
            with Image.open(p) as im:
                assert im.size==((1280,720) if suffix else (1920,1080))
                im.load()
            frames[stem]='data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode()
assert len(set(frames.values()))==33
html=html.replace('3E.1','3E.2').replace('ABCDE','ABCDEF').replace('All five','All six')
html=html.replace('%5','%6').replace('(b+4)','(b+5)').replace('?1:4','?1:5')
html=html.replace('let view=0','let draft=false,view=0')
html=html.replace('<section><nav id=choices>', '<div style="margin:12px 0 18px;line-height:1.5;color:#d8d8c8">'+(here/'brief.txt').read_text().splitlines()[0]+'</div><section><nav id=choices>')
html=html.replace('<p id=key','<button id=revision hidden>Show draft</button><p id=note hidden></p><p id=key')
html=html.replace('const names='+html.split('const names=')[1].splitlines()[0], 'const names='+json.dumps([names[k] for k in order])+'\nconst notes='+json.dumps([runs.get(k) for k in order]))
html=html.replace("$('base').src=src(a)", """const available=shown&&mode===0&&notes[a]
  $('revision').hidden=!available
  $('note').hidden=!shown||mode!==0
  if(!available)draft=false
  $('revision').textContent=draft?'Show final':'Show draft'
  $('note').textContent=notes[a]?notes[a][draft?'draftNote':'finalNote']:'The same settings as the combined feedback plan, reassigned to different surfaces.'
  $('base').src=draft?frames[views[view]+letters[a]+'0']:src(a)""")
html=html.replace("$('left').textContent=title(a)","$('left').textContent=title(a)+(draft?' · Draft':'')")
html=html.replace("$('drag').oninput=split","$('revision').onclick=()=>{draft=!draft;draw()}\n$('drag').oninput=split")
html=html.replace('Where did you look first? Where did your eye go next?', 'Which world best fits the brief? Where did your eye go first and next?')
Path('Bellwater-3E2.html').write_text(html.replace('FRAMES',json.dumps(frames)))
