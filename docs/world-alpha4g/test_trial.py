import unittest,hashlib
from trial import read,root,src,prev,Path,scene,replay,score

class Trial(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows=read(root/'trace.json')
        cls.record=read(src/'trial.json')

    def test_blind_input(self):
        x=scene(self.rows[0])
        self.assertEqual(set(x),{'images','owner','intent','tags'})
        self.assertFalse(x['images']['market'].flags.writeable)
        self.assertEqual(self.record['digest'],hashlib.sha256((src/'watch.py').read_bytes()).hexdigest())

    def test_replay(self):
        self.assertEqual(replay(self.rows),self.record['log'])
        self.assertEqual(replay(self.rows[:11]),self.record['log'][:10])
        self.assertFalse(any(x['wake'] for x in replay([self.rows[0]]*4)))

    def test_scores(self):
        ref=read(prev/'review.json')
        truth=[sorted(ref[str(i)]) for i in range(len(self.rows))]
        calls=self.record['authored']['calls']
        self.assertEqual(score(truth,[i in calls for i in range(1,len(self.rows))]),self.record['authored'])
        self.assertEqual(len(calls),self.record['randomMean']['calls'])
        prior=read(prev/'results.json')['totals']['relations']['calls']
        self.assertEqual(sorted(set(calls+prior)),self.record['union']['calls'])

    def test_partial_recovery(self):
        import recovery
        log=self.record['log']
        ref=read(prev/'review.json')
        actual=read(src/'assessment.json')['actual']
        result=recovery.replay(log,[sorted(ref[str(i)]) for i in range(33)],actual)
        self.assertEqual(result['held'],read(src/'recovery.json')['actual']['held'])
        self.assertEqual(result['held'][9],['cloth'])
        self.assertEqual(result['held'][19],['stair'])

    def test_handoff(self):
        calls=self.record['authored']['calls']
        assessment=read(src/'assessment.json')
        answers=read(src/'answers.json')
        last=[]
        for i,a in enumerate(assessment['actual'],1):
            if i in calls:last=sorted(answers[str(calls.index(i)+1)])
            self.assertEqual(last,a)
if __name__=='__main__':unittest.main()
