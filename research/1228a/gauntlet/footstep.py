"""Bind a comparison to the existing Infinite Gauntlet 01 game and stage without changing them."""
from pathlib import Path
import json,sys,subprocess
here=Path(__file__).resolve().parent

def build(src,out):
    out.mkdir(parents=True,exist_ok=True)
    report=out/'procession.json'
    subprocess.run(['node',here/'procession.mjs',src,report],check=True)
    iris=json.loads(report.read_text())['iris']
    data=iris['trial']['decisions']
    variants=[d for d in data if d['proposal']['x']==6 and d['proposal']['y'] in (4,5)]
    tmpl=(src/'lab/index.tpl').read_text()
    draw=(src/'lab/scene.js').read_text()
    game=(src/'runs/iris/game.mjs').read_text().replace('export function','function')
    altered=game.replace('let d=dx||dy?road(s):0','let d=s.x!==old.x||s.y!==old.y?road(s):0')
    assert all('</script' not in v for v in [draw,game,altered])
    def module(code):
        return '(()=>{\n'+code+'\nreturn {start,view,step}})()'
    def between(start,end):
        return tmpl[tmpl.index(start):tmpl.index(end,tmpl.index(start))]
    chunks=[
      between('<!doctype','<nav>').replace('Before Nightfall','The Disputed Footstep'),
      (here/'choices.tpl').read_text(),
      between('<div class="play">','<details>')+'</aside></div>',
      '<p class="fine">A study of Iris from Before Nightfall. The father carries the stand on the first walk and the urn on the second. Change the start to try another version. The original stays intact.</p></main>',
      '<script>\n'+draw+'\nconst variants='+json.dumps(variants),
      'const visits='+json.dumps(iris['firstVisit']['rows']),
      'const games={original:'+module(game)+',landing:'+module(altered)+'}',
      "const $=q=>document.querySelector(q), world=2",
      "let g,s,history=[],choice=0",
      between('function render()', "$('#reset').onclick"),
      between('onkeydown=e=>','let tour=null'),
      between("$('canvas').onclick","function checkpoint"),
      (here/'choices.js').read_text(),
      '</script></html>']
    (out/'The-Disputed-Footstep.html').write_text('\n'.join(chunks))
if __name__=='__main__':build(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())
