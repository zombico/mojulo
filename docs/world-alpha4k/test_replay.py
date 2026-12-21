import unittest
from replay import *

class Review(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=json.loads(Path('runs.json').read_text())

    def test_frozen(self):
        verify();check()
        self.assertEqual(set(self.data),set(worlds))
        a=self.data['Original']['4J']
        d=json.loads((j/'results.json').read_text())
        self.assertEqual(a['questions'],d['questions'])
        for r,s in zip(a['log'],d['scores'],strict=True):
            self.assertEqual(r['contests'],s['contests'])
            self.assertEqual(r['all'],s['all'])

    def test_interview(self):
        for name,runs in self.data.items():
            self.assertEqual(runs['4J']['questions'],runs['Same replies']['questions'])
            approved={ref.normalized(answer(x)) for x in remap(pool(),worlds[name])}
            for v in runs.values():
                labels=list(map(ref.normalized,v['questions']))
                self.assertTrue(set(labels)<=approved)
                self.assertEqual(len(labels),len(set(labels)))
                self.assertLessEqual(len(labels),6)
                self.assertEqual(len(v['log']),len(labels)+1)
            if 'Probe K' in runs:
                self.assertEqual(runs['Probe K']['questions'],runs['Probe J']['questions'])
                self.assertEqual(runs['Probe K']['questions'][:-1],runs['4J']['questions'][:5])

    def test_totals(self):
        for runs in self.data.values():
            for v in runs.values():
                self.assertEqual(v['shiftAll']['total'],150)
                for i,r in enumerate(v['log']):
                    t=r['contests']
                    self.assertEqual(r['all']['total'],400)
                    self.assertEqual(sum(t[k] for k in ['right','wrong','open']),233)
                    for k,z in zip(('right','wrong','open'),'CWO'):
                        self.assertEqual(t[k],sum(x[z] for x in r['bySite'].values()))
                    if i:
                        d=r['delta']
                        self.assertEqual(sum(d['flows'].values()),233)
                        self.assertLessEqual(d['otherKept'],d['otherCorrect'])
                        self.assertGreaterEqual(d["changed"],sum(n for k,n in d["flows"].items() if k.split("-")[0]!=k.split("-")[1]))

    def test_repeatability(self):
        import reviser
        run2,_=experiment(reviser,{},reviser.ask)
        self.assertEqual(run2,self.data['Original']['4K'])
if __name__=='__main__':unittest.main()
