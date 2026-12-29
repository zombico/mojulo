from snap import *
Path('frames').mkdir(exist_ok=True)
with sync_playwright() as a:
 b=launch(a);p=load(b,768,432)
 p.evaluate('startTour()')
 for i in range(180):
  if i%12==0:p.evaluate("window.gc?.()")
  snap(p,f'frames/{i:03}',f'time={i}/12;visit(({i}+.5)/180)')
 b.close()
