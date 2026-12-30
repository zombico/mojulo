from pathlib import Path
import sys,json,shutil,subprocess,os
from visit import VERSION
root=Path(__file__).resolve().parent
for x in sys.argv[1:]:
 i=int(x);lane=(i-1)%3+1
 d=root/'visits'/str(lane)
 log=root/'logs'/x
 assert not (log/'closed').exists()
 state=d/'.mojulo-rc'/VERSION/'state' if lane==2 else d/'state'
 shutil.copytree(state,log/'snapshot')
 if (state/'data/outcomes').exists(): print('outcomes',list((state/'data/outcomes').glob('*/*')))
 args=[root/'kit/studio/node_modules/.bin/mojulo','script','recipes','--out',log/'recipes']
 out=subprocess.run(args,cwd=d,env=dict(HOME=str(d),MOJULO_HOME=str(log/'snapshot'),PATH=os.environ['PATH'],MOJULO_UI_NO_FETCH='1',MOJULO_SEMANTIC_INDEX_DISABLED='1'),capture_output=True)
 print(x,out.stdout[:200],out.stderr[:90])
 (log/'closed').touch()
