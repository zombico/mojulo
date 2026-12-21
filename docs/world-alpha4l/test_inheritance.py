import random,unittest
from audit import *
class Handoff(unittest.TestCase):
    def test_transcript(self):
        frozen()
        self.assertEqual(len(list(questions())),6)
        self.assertEqual(len(history),28)

    def test_original(self):
        patch=json.loads(read('patch.json'))
        for name,cases in [('evening',archive()),('shift',stress())]:
            stats,rows=trial(cases,patch)
            self.assertEqual(stats,json.loads(read('results.json'))[name+'-all'])
            self.assertEqual(stats['scoped']['stale'],0)
            if name=='evening':
                self.assertEqual(stats['keep']['contests'],[182,3,48])
                self.assertEqual(stats['scoped']['repaired'],3)
                self.assertEqual(stats['scoped']['retained'],347)
                self.assertEqual(sum(x['asked'] and x['before']!=x['after'] for x in rows),2)
                self.assertEqual(trial(cases,patch[:1])[0]['direct']['stale'],3)

    def test_combinations(self):
        rng=random.Random(410)
        tickets=ref.public(archive()+stress())
        cache=checkpoint(directory(),history,tickets)
        snapshot=json.dumps(cache)
        tree=json.loads(json.dumps(build(cache)))
        self.assertEqual(cache['outputs'],execute(cache,[],'full')[0])
        for n in range(24):
            rules=[]
            for field in ('privacy','signal','rank'):
                valid=['clear','active','confirmation','unknown']+(['expired'] if field=='privacy' else [])
                p={'field':field,'sites':''.join(rng.sample(ids,rng.randint(1,15))),
                   'from':rng.randint(0,14),'to':rng.randint(15,30),'why':'test'}
                if field=='rank':p['order']=''.join(rng.sample('FGTV',rng.randint(2,4)))
                else:p['block']=rng.sample(valid,rng.randrange(len(valid)+1))
                rules.append(p)
            correct=execute(cache,rules,'full')[0]
            self.assertEqual(execute(cache,rules)[0],correct)
            sparse,_=repair(cache,tree,rules)
            self.assertEqual([sparse.get(i,v) for i,v in enumerate(cache['outputs'])],correct)
        self.assertEqual(snapshot,json.dumps(cache))

    def test_conflict(self):
        p=dict(field='rank',sites='K',order='FTV',why='test')
        p.update({'from':0,'to':30})
        c=checkpoint(directory(),history,ref.public(archive()))
        with self.assertRaises(ValueError):repair(c,build(c),[p,dict(p,order='TFV')])
if __name__=='__main__':unittest.main()
