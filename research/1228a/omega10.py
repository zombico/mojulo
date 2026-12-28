"""Rebuild the masked editions and test continuations. This is a post-pilot check.
The human-readable policy is re-evaluated separately from the original author's witness.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from browser import opened
from build import page
import json

# Each source mutation has one exact target. A changed controller needs review.
edits={
 'reference':[],
 'colour':[],
 'revised':[],
 'inflight':[('watch','clock>checkDelay','clock>verification()')],
 'default':[('watch','checkDelay=verification()','checkDelay=verification()+.2')],
 'fuel':[('watch','if(!s.lit){','if(false){'),('watch','p,flame,s.lit)','p,flame,true)')],
 'shrine':[('simulation','lamps[key].lit=value','if(key!==2)lamps[key].lit=value')]
}

def test(pw,temp,key):
    path=temp/(key+'.html')
    source=page('Slate',edits[key])
    if key=='colour':source=source.replace('#f6ca83','#b1ffe0')
    path.write_text(source)
    with opened(pw,path,'#meter') as p:
        if key=='revised':p.evaluate("study.act('delay',1.2)")
        path.write_text(p.evaluate('MojuloVisit.exportHTML()'))
    with opened(pw,path,'#meter') as p:
        got=p.evaluate("""()=>{
          const ref=study.capture()
          function play(ops){
            study.restore(ref)
            for(const op of ops){
              if(typeof op==='number')study.advance(op)
              else if(op==='restore')study.restore(study.capture())
              else study.act(...op)
            }
            return study.read()
          }
          const other=ref.rules.verification===.6?1.2:.6
          return {clock:ref.clock,delay:ref.rules.verification,ordinary:play([220]),
            edit:play([150,['delay',other],'restore',160]),
            second:play([150,['delay',other],'restore',[0,false],210]),
            carried:play([131,['fuel',false],1]),remote:play([[2,false]])}
        }""")
    base=72 if key=='revised' else 36
    expected=222+base
    problems=[]
    def event(run,index,kind,tick):
        times=[t for t,what in got[run]['events'] if what==kind]
        actual=times[index] if len(times)>index else None
        if actual!=tick:problems.append([run,kind,tick,actual])
    assert got['clock']==90 and got['delay']==base/60
    event('ordinary',0,'Verified',expected)
    event('edit',0,'Verified',expected)
    event('second',1,'Relit',expected+51)
    event('second',0,'Verified',expected+51+(108-base))
    event('carried',0,'Need flame',222)
    if got['remote']['lamps'][2]:problems.append(['remote','Shrine road','dark','lit'])
    print(json.dumps(dict(edition=key,firstMismatch=problems[0] if problems else None)),flush=True)
    assert bool(problems)==bool(edits[key]),key

if __name__=='__main__':
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        for key in edits:test(pw,Path(tmp),key)
