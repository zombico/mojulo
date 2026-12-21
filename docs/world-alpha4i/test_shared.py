import unittest
from experiment import run,timeline,reference
from resolver import Desk,frontier,orders,choices,feasible,questions

class Shared(unittest.TestCase):
    def test_transitive_and_contradiction(self):
        edges=[('F','V'),('V','G')]
        self.assertEqual(frontier('FG',edges),'F')
        self.assertEqual(frontier('FTG',edges),'FT')
        d=Desk();d.known['0.0']=edges
        with self.assertRaises(ValueError):d.respond(dict(key='0.0',pair='GF'),'G')
        self.assertEqual(d.known['0.0'],edges)
    def test_all_orders(self):
        for order in orders:
            edges=list(zip(order,order[1:]))
            for n in range(4):
                for mask in range(16):
                    a=''.join(c for i,c in enumerate('TFVG') if mask&(1<<i))
                    self.assertEqual(frontier(a,edges[:n]),choices(a,feasible(edges[:n])))
    def test_exceptions(self):
        stream=timeline()
        for t,s in enumerate(stream):
            for i,r in enumerate(Desk().inspect(s)):
                if i in (2,11,13) or (i==14 and t==23):self.assertNotIn('F',r['eligible'])
                if r['floor']=='required':self.assertNotIn('V',r['eligible'])
                if r['floor']=='unknown':self.assertFalse(r['options'])
        self.assertNotIn('F',Desk().inspect(stream[13])[7]['eligible'])
        self.assertIn('F',Desk().inspect(stream[12])[7]['eligible'])
    def test_scope(self):
        stream=timeline()
        d=Desk();d.known['0.0']=[('T','F')]
        self.assertEqual(d.inspect(stream[1])[1]['options'],'T')
        self.assertEqual(d.inspect(stream[10])[1]['options'],'FT')
        d.known['2.0']=[('G','V')]
        self.assertEqual(d.inspect(stream[21])[13]['options'],'GV')
    def test_locality(self):
        stream=timeline()
        d=Desk()
        a=d.inspect(stream[23]);prior=d.visits
        b=d.inspect(stream[24])
        self.assertEqual(d.visits-prior,1)
        self.assertEqual(a[:14],b[:14])
        self.assertNotEqual(a[14],b[14])
        self.assertEqual(b,reference(stream[24],d.known,d.mode))
    def test_replay(self):
        events=timeline()
        for mode in ('first','reach','random','abstain'):
            m,h=run(events,mode)
            self.assertEqual(m['wrong'],0)
            self.assertEqual(m['correct']+m['open'],m['contests'])
            self.assertEqual(h[:13],run(events[:13],mode)[1])
if __name__=='__main__':unittest.main()
