"""Prepare only requested sheets, in chronological order without event labels."""
from trial import read,root,Path,Image,src
import sys,json
def prepare(folder):
    folder.mkdir(exist_ok=True)
    rows=read(root/'trace.json')
    manifest={}
    for i,t in enumerate(read(Path('trial.json'))['authored']['calls'],1):
        r=rows[t]
        sheet=Image.new('RGB',(1086,615),'#111827')
        for j,k in enumerate(r['keys']):
            with Image.open(root/(k+'.webp')) as im:
                sheet.paste(im.resize((360,203),Image.Resampling.LANCZOS),(362*(j%3),205*(j//3)))
        sheet.save(folder/f'{i}.png')
        manifest[str(i)]=r['state']['intent']
    (folder/'briefs.json').write_text(json.dumps(manifest,indent=1))
def grade():
    ref=read(src.parent/'world-alpha4f/review.json')
    calls=read(Path('trial.json'))['authored']['calls']
    answers=read(src/'answers.json')
    assert len(answers)==len(calls)
    mismatches=[];held=[];actual=[];disagreements=[]
    for t in range(1,33):
        if t in calls:
            a=answers[str(calls.index(t)+1)]
            held=sorted(a)
            assert set(held)<=set('cloth water weave signal stair bridge commission'.split())
            if held!=sorted(ref[str(t)]):disagreements.append(t)
        if held!=sorted(ref[str(t)]):mismatches.append(t)
        actual.append(held)
    result=dict(atReview=disagreements,carried=mismatches,actual=actual)
    print(result)
    Path('assessment.json').write_text(json.dumps(result,indent=1)+'\n')
if __name__=='__main__':
    if len(sys.argv)==2:prepare(Path(sys.argv[1]))
    else:grade()
