import unittest
from policy import publish,flags,schedule,json,src,root
from score import score

class Wake(unittest.TestCase):
    def test_race(self):
        a,b,c=[dict(keys=[i],state={'intent':'relief'}) for i in range(3)]
        self.assertIs(publish(a,b,b),b)
        self.assertIsNone(publish(a,b,c))
        d=dict(keys=[0],state={'intent':'dread'})
        self.assertIs(publish(a,d,d),d)

    def test_stale_duration(self):
        result=score([[],['new'],['new'],['new'],[]],[False,False,True,True])
        self.assertEqual(result['stale'],[1,2])
        self.assertEqual(result['missed'],[1])
        self.assertEqual(result['recover'],[3])

    def test_replay(self):
        report=json.loads((src/'results.json').read_text())
        rows=json.loads((root/'trace.json').read_text())
        replay=schedule(rows)
        self.assertEqual([x['wakes'] for x in replay],[x['wakes'] for x in report['decisions']])
        self.assertEqual([x['t'] for x in replay if x['retried']],[17,30])
        self.assertFalse(replay[14]['wakes']['inputs'])
        self.assertTrue(replay[14]['wakes']['relations'])
        self.assertEqual(schedule(rows[:12]),replay[:11])
        self.assertEqual(sum(r['new'] for r in rows),len(set(k for r in rows for k in r['keys'])))

    def test_control(self):
        result=json.loads((src/'results.json').read_text())
        self.assertEqual(result['totals']['always']['stale'],[])
        self.assertEqual(result['totals']['guard']['stale'],[])
        self.assertEqual(result['randomMean']['calls'],len(result['totals']['relations']['calls']))
        for r in result['phases']:
            self.assertEqual(len(r['calls']),8)

if __name__=='__main__': unittest.main()
