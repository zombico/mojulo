"""Test all eight performances in every viewing mode."""
import sys
from film import browser,sync_playwright
with sync_playwright() as p:
    page,errors=browser(p,900,720)
    for mode in ['source','live','clay']:
        for i,clip in enumerate(['turn','wave','crosswind','bow','walk','idle','palm','reach']):
            k=dict(clip=clip,time=1.13,mode=mode,zoom=.91 if i<2 else .04,
                   angle=[10,-23,177,81,48,0,-20,-79][i],light=i%2,tilt=1)
            result=page.evaluate("""k=>{
                const v=show(k),c=document.querySelector('canvas'),gl=c.getContext('webgl2')
                return [v,c.toDataURL('image/jpeg',.8).length,gl.getError()]
            }""",k)
            print(mode,clip,result,flush=True)
            assert not errors and result[1]>5000 and result[2]==0,errors
    checks=page.evaluate("""()=>{
      const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
      const frame=k=>{
        show(k)
        const out=new Uint8Array(4*canvas.width*canvas.height)
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,out)
        return out
      }
      function delta(a,b,x1=0,y1=0,x2=900,y2=720){
        let n=0
        for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){
          const i=((719-y)*900+x)*4
          if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)n++
        }
        return n
      }
      const test={clip:'idle',mode:'live',light:0,az:-65,expression:'neutral',time:1.50,angle:0,tilt:0,zoom:1,cast:true}
      const a=frame(test),b=frame({cast:false}),c=frame({az:65}),d=frame({cast:true})
      const e=frame({az:-65,expression:'joy'}),f=frame({mode:'source'}),g=frame(test)
      return {leftCast:delta(a,b),rightCast:delta(c,d),forehead:delta(a,b,410,260,490,300),
        lightWithoutCast:delta(b,c),expression:delta(a,e),vs01:delta(a,f),restore:delta(a,g),gl:gl.getError()}
    }""")
    print(checks,flush=True)
    assert not errors and checks['gl']==checks['restore']==0,errors
    for key in ['leftCast','rightCast','forehead','lightWithoutCast','expression','vs01']:
        assert checks[key]>0,key
    page.goto(page.url.split('?')[0])
    page.wait_for_function('!!window.frameReady')
    page.click('#play')
    assert page.inner_text('#play')=='Play'
    page.keyboard.press('b')
    assert page.is_disabled('#face')
    page.click('[data-mode=live]')
    page.select_option('#face','joy')
    page.click('#cast')
    assert page.get_attribute('#cast','aria-pressed')=='false'
    page.click('#light')
    page.select_option('#motion','wave')
    page.click('#figure')
    page.keyboard.press('r')
    page.click('#play')
    for w,h in [(1280,720),(390,844)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_function('document.querySelector("canvas").width===innerWidth')
        assert page.evaluate("""()=>[...document.querySelectorAll('button,input,select')].every(el=>{
          let r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
        })""")
    assert not errors,errors
    print('controls and viewport checks passed')
