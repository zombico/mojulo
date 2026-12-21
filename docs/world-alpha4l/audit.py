from score import *
from tree import build,repair
def audit():
    frozen()
    out={}
    for name,cases in [('evening',archive()),('shift',stress())]:
        cache=checkpoint(directory(),history,ref.public(cases))
        tree=json.loads(json.dumps(build(cache)))
        rules=json.loads(read('patch.json'))
        for arm,part in [('all',rules),('gates',rules[:1]),('rank',rules[1:])]:
            overlay,work=repair(cache,tree,part)
            after=[overlay.get(i,v) for i,v in enumerate(cache['outputs'])]
            full=execute(cache,part,'full')[0]
            assert after==full
            out[name+'-'+arm]=work
            print(name,arm,'gates',len(work['gates']),'rank',len(work['ranks']),'reused',work['untouched'])
    Path('tree.json').write_text(json.dumps(out,indent=1)+'\n')
if __name__=='__main__':audit()
