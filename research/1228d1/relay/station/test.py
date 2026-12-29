from snap import *
with sync_playwright() as a:
 b=launch(a);p=load(b,1040,640)
 p.keyboard.press('t')
 assert p.evaluate('!!touring')
 for i in range(5):
  assert p.evaluate("i=>{window.gc?.();visit((i+.4)/5);draw();return gl.getError()==0&&free(px,py)}",i)
 p.keyboard.press('t')
 assert p.evaluate('!touring&&theme==4&&py==1.75')
 p.keyboard.press('m');assert p.evaluate('mapMode===2');p.keyboard.press('m');p.keyboard.press('m')
 print('Tour and map passed',flush=True)
 record=p.evaluate(Path('walk.js').read_text());print(record,flush=True);assert all(x[2:4]==[6,3] and x[-1]=='' for x in record)
 p.evaluate('swap(4);draw();hud()')
 p.screenshot(path='ui.jpg')
 b.close()
