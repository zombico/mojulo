"""Make the offline viewer from the recorded renderings and measured receipts."""
import base64, json,sys
from pathlib import Path

def image(p):
    return 'data:image/png;base64,'+base64.b64encode(Path(p).read_bytes()).decode()

def document():
    data=json.loads(Path('evidence.json').read_text())
    for row in data['ports']:
        for op in row['calls']:
            # The detailed counts remain in the evidence. Display the paths that
            # were actually reached, including the process baseline.
            op['modules']=sorted(op.pop('execution'))
    data['images']=[image('resident-'+k+'.png') for k in ['before','after']]+[
        image('logs/2/output-5-'+str(k)+'.png') for k in range(4)]
    return Path(__file__).with_name('viewer.html').read_text().replace('/*RUN*/',json.dumps(data,separators=(',',':')).replace('<','\\u003c'))

if __name__=='__main__':Path(sys.argv[1]).write_text(document())
