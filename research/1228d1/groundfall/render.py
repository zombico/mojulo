from capture import *
def still(ev,opts,name,low=False):
 ev('study.'+('sample' if low else 'display')+'('+json.dumps(opts)+')')
 assert ev('study.check()')==0
 data=ev("""(()=>{let c=document.createElement('canvas');c.width=960;c.height=690;let g=c.getContext('2d');g.fillStyle='#354749';g.fillRect(0,0,960,690);g.drawImage(document.querySelector('#b'),0,0,960,690);return c.toDataURL('image/jpeg',.97).split(',')[1]})()""")
 Path(name+'.jpg').write_bytes(base64.b64decode(data))
 print(name,flush=True)
