import unittest
from performance import run, inspect, compile_rules, attempt, inherited, direction, snapshot


class Performance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = run()

    def test_wrong_scope_rejected_before_journal(self):
        draft = self.r['draft']
        self.assertFalse(draft['published'])
        self.assertEqual((draft['head'], draft['staged'], len(draft['errors'])), (12,35,26))
        self.assertEqual({e[2] for e in draft['errors']}, {'outside scope'})
        self.assertTrue(all(not c['errors'] for c in draft['checks'].values()))

    def test_alternate_boards_catch_omitted_beats(self):
        blanket, partial = self.r['controls']
        self.assertEqual(len(blanket['errors']), 13)
        self.assertFalse(partial['errors'])
        self.assertFalse(partial['scope'])
        self.assertEqual([x[0] for x in partial['checks']['clear']['errors']], ['L','R'])
        for control in [blanket, partial]:
            self.assertEqual(control['head'], 12)
            self.assertFalse(control['published'])

    def test_show_and_release(self):
        show, release = self.r['show'], self.r['release']
        self.assertEqual((show['head'], show['staged'], show['evaluated']), (13,9,20))
        self.assertEqual((release['head'],release['hits'],release['evaluated']), (14,20,0))
        self.assertEqual([(s,t) for s,t,_,v in self.r['visible'] if s in 'WHLCR' and v[2]=='F'],
                         [('W',18),('H',19),('C',21)])
        for t in [show,release]:
            self.assertTrue(t['published'])
            self.assertEqual(t['steps'][-1]['op'], 'commit')

    def test_inactive_overreach_is_still_stopped(self):
        db = inherited()
        self.addCleanup(db.close)
        before = snapshot(db)
        rules = compile_rules(direction['rules'])
        extra = dict(rules[-1], sites='P', lo=22, hi=22, id='dormant')
        result = attempt(db, rules + [extra])
        self.assertEqual(result['scope'], ['dormant'])
        self.assertFalse(result['published'])
        self.assertEqual(snapshot(db), before)

    def test_protect_path_and_release(self):
        rows = [dict(site='W', time=18)]
        old = [['FG','required','G']]
        self.assertTrue(inspect(rows, old, [['FG','none','F']]))
        self.assertTrue(inspect(rows, old, [['FG','required','F']], release=True))
        with self.assertRaises(ValueError):
            compile_rules([dict(direction['rules'][0], field='reading')])


if __name__ == '__main__':
    unittest.main()
