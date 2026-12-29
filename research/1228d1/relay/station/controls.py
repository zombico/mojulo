from snap import *
with sync_playwright() as a:
 b=launch(a);p=load(b,740,435)
 p.on("console",lambda e:print(e.text[:240],flush=True) if "GL_" in e.text else None)
 p.keyboard.down('w')
 p.evaluate('for(let i=0;i<50;i++)move(.025)')
 p.keyboard.up('w')
 assert 5.68<p.evaluate('py')<5.85
 p.evaluate("px=6;py=14.11;hud()");p.keyboard.press('e')
 assert p.evaluate('charge===1')
 for i in [1,4,3,2,5]:
  p.evaluate('window.gc?.()')
  p.keyboard.press(str(i))
  assert p.evaluate('[theme,px,py,charge,free(px,py)]')==[i-1,6,14.11,1,True]
 p.evaluate('px=16;py=10;yaw=1.2;time=9;pitch=.1;hud()')
 before=p.evaluate('[px,py,yaw,time,pitch,charge,theme]')
 p.keyboard.press('t');p.evaluate('visit(.9)');p.keyboard.press('t')
 assert before==p.evaluate('[px,py,yaw,time,pitch,charge,theme]')
 p.keyboard.press('h');assert p.evaluate('$("hud").hidden')
 p.keyboard.press('h');p.keyboard.press('?')
 assert p.evaluate('$("info").open')
 p.evaluate('$("detail").click();$("again").click();draw()')
 print(p.evaluate("[lite,py,charge,gl.isContextLost()]"),flush=True)
 assert p.evaluate('lite&&py===1.75&&charge==0&&gl.getError()===0')
 print('Keyboard, movement, objective retention across all settings, tour return, HUD, help, Lite mode and restart passed.')
 b.close()
