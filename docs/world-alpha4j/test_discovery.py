import unittest
from judge import *
class Discovery(unittest.TestCase):
    def test_archive(self):
        cases=archive()
        self.assertEqual(len(cases),400)
        self.assertEqual(sum(len(x[2])>1 for x in cases),233)
        self.assertEqual(len(stress()),150)
        self.assertEqual(len(teaching()),22)
        self.assertEqual(len(pool()),176)
        self.assertTrue(all(set(t)==set(teaching()[0][0]) for t in public(cases+pool()+stress())))
    def test_queries(self):
        a=interview(archive())
        self.assertEqual(a,interview(archive()))
        self.assertLessEqual(len(a),6)
        self.assertEqual(len(set(normalized(x[0]) for x in a)),len(a))
        self.assertEqual([answer(x) for x in a],json.loads((src/'results.json').read_text())['questions'])
    def test_support(self):
        h=teaching()+interview(archive())
        broad,fine=remaining(h),remaining(h,True)
        for x in archive()+stress():
            self.assertIn(answer(x)['choice'],broad(x))
            self.assertTrue(set(broad(x))<=set(fine(x)))
        for x in h:self.assertEqual(fine(x),answer(x)['choice'])
    def test_aggregation(self):
        h=teaching()+interview(archive())
        s,rows=assess(archive(),h)
        self.assertEqual(s,json.loads((src/'results.json').read_text())['scores'][-1])
        for r in s.values():
            self.assertEqual(r['right']+r['wrong']+r['open'],r['total'])
            self.assertLessEqual(r['fine'],r['supported'])
            self.assertLessEqual(r['supported'],r['right'])
    def test_holds(self):
        self.assertEqual(ticket(2,9,'FT')[2],'T')
        self.assertEqual(ticket(14,23,'FV',pierQuiet=True)[2],'V')
        self.assertEqual(ticket(4,9,'GV',fog=True)[2],'G')
        self.assertEqual(ticket(12,23,'FV',privacy='expired')[2],'FV')
        self.assertEqual(ticket(7,9,'FG',tower='confirmation')[2],'G')
if __name__=='__main__':unittest.main()
