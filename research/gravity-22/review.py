from render import *
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1180,'height':900})
 p.on('pageerror',lambda e:print(e))
 p.goto(Path('Gravity-22.html').resolve().as_uri())
 p.screenshot(path='/tmp/full22.png')
 for j,r in enumerate(rows):
  p.locator('#tabs button').nth(j//2).click()
  p.locator('#pair button').nth(j%2).click()
  assert p.inner_text('#notes')==r['note']
  assert p.evaluate("""async png=>{let im=new Image();im.src='data:image/png;base64,'+png;await im.decode();let cv=document.createElement('canvas');cv.width=1200;cv.height=720;cv.getContext('2d').drawImage(im,0,0);return cv.toDataURL()===document.querySelector('canvas').toDataURL()}""",__import__('base64').b64encode(Path(r['id'],'final.png').read_bytes()).decode())
 p.set_viewport_size(dict(width=390,height=850))
 assert p.evaluate('document.documentElement.scrollWidth')<=390
 print('14 plates pixel matched, mobile width checked')
 p.set_viewport_size(dict(width=1280,height=850))
 p.evaluate("""()=>{
 document.body.innerHTML='<main style="max-width:none"><small>Mojulo　 /　Gravity 22 × INDRA × Skandha</small><h1>What remains of Iva?</h1><p>Fourteen builders, seven pairs. Each pair chose the same marks and inventory.</p><div id="s" style="display:grid;grid-template-columns:1fr 1fr;gap:22px"></div></main>'
 for(const j of [0,1,2,5,3,4,6,5]){
 let r=rows[j*2],box=document.createElement('div')
 let t=['01　 Catch the loop','02　 Guide the boat and promise supper','03　 Promise supper','05　 Keep the signed page','06　 No remaining obligation','04　 Guide the boat','07　 Hold the signal'][j]
 if($('s').children.length==7)t='04　 Signal alone, repeated for comparison'
 box.innerHTML='<small>'+t+'</small><canvas style="margin:7px 0" width=1100 height=380></canvas><span>'+[r.body?'Iva at the pier':'No figure',r.page?'signed page available':'no stored page',r.cost+' gas'].join('　·　')+'</span>'
 $('s').append(box)
 let c=document.createElement('canvas');c.width=1200;c.height=720;draw(c,{...base,...r.finish,marks:r.marks,hold:r.hold})
 box.querySelector('canvas').getContext('2d').drawImage(c,440,285,550,190,0,0,1100,380)
 }
 }""")
 p.locator('main').screenshot(path='Gravity-22-Plates.png')
