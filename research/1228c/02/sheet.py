"""Render the six views from the new head, using only the live viewer."""
from film import browser,sync_playwright,Path,base64,sys
with sync_playwright() as p:
    t,errors=browser(p,720,720)
    png=t.evaluate("""()=>{
      const sheet=document.createElement('canvas')
      sheet.width=2160;sheet.height=1440
      const pen=sheet.getContext('2d')
      const views=[
        ['gaze',2,1.04,-65,0.25],['surprise',10,1.04,-65,1.5],['joy',-8,1.04,-65,3.36],
        ['warm',34,1.04,-65,4.42],['warm',77,1.04,-65,4.42],['gaze',-37,1.04,-108,4.42]
      ]
      views.forEach(([expression,angle,zoom,az,time],i)=>{
        show({expression,angle,zoom,az,time,tilt:-2,clip:'idle'})
        pen.drawImage(document.querySelector('#stage canvas'),i%3*720,Math.floor(i/3)*720)
      })
      return sheet.toDataURL().split(',')[1]
    }""")
    assert not errors,errors
    Path(sys.argv[2] if len(sys.argv)>2 else 'Iris-Vesper-02.png').write_bytes(base64.b64decode(png))
