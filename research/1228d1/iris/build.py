from pathlib import Path
def read(name):return Path(name).read_text()
s=read('Iris-Vesper-17.html')
def sw(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b,1)
s=s[:s.index('<div class=group><button id=ref>')]+read('page')+s[s.index('<script type="importmap">'):]
s=s[:s.index('if(cap) document.body.classList')]+read('ui.js')+'</script></html>'
sw('Iris Vesper · Shoulder to Fist','Iris Vesper · On the Return')
sw('17</small><h1>Shoulder to Fist','18B &nbsp; / &nbsp; Humanji</small><h1>On the Return')
sw('const atlas=',read('actor.js')+'\nconst atlas=')
sw('const cfg={stage17:',"const phrase18=read18()\nconst cfg={take:'control',other:'still',early:3,residue:1,hint:1,stage17:")
sw(' source13(clip14(track),phase14(track,t))',' solve17(t*240)')
sw('const focus=mode===', "const focus=mode==='portrait'?head.clone().add(v(0,-.029,.022)):mode==='study'?head.clone().add(v(0,-.087,.05)):mode===")
sw('const width=mode===',"const width=mode==='portrait'?.376:mode==='study'?.692:mode===")
sw('const size=mode===',"const size=mode==='portrait'?.407:mode==='study'?.609:mode===")
sw("  const newer=half?!!j:side==='new'", """  const live=half?!!j:side==='new',newer=true
  const acting=act18(phrase18,t*240,live?cfg.take:cfg.other,cfg.early,cfg.residue,cfg.hint)
  Object.assign(state,acting.p)
  U.hinge07.value=state.open
  window.cue18=acting""")
sw('  portrait(false,gaze,blink)','  portrait(false,state.x,state.close)')
sw('  window.results16.push({raise:', '  window.results16.push({face:{...acting.p},raise:')
sw('X=148,Y=146,Z=194','X=100,Y=122,Z=174')
sw('v(-.666,-.189,-.072)','v(-.45,-.117,-.054)')
sw('const capacity=49000','const capacity=35000')
# One signed mouth coordinate shared by the surface and its ink.
sw('const aperture07=`','const aperture07=`\nuniform float corner18;')
sw('bow=mix(bow,bow09,contour09.y);','bow=mix(bow,bow09,contour09.y)+corner18*2.68*smoothstep(.06,1.08,-u);')
sw('const uniforms05={...params,','const uniforms05={...params,corner18:{value:0},')
sw('uniforms05.jaw.value=p.open;', 'uniforms05.corner18.value=p.corner||0;uniforms05.jaw.value=p.open;')
Path('Iris-Vesper-18B.html').write_text(s)
