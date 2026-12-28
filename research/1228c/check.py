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
