"""Keep an independent record of completed writes. Do not alter a visit."""
from pathlib import Path
import json, time, sys, shutil
root=Path(sys.argv[1])
done=set()
while True:
    try: spans=json.loads((root/'clock.json').read_text())
    except FileNotFoundError: spans={}
    for key,span in spans.items():
        if key in done or not all(k in span for k in ('start','end')):continue
        n,i=key.split('-')
        try:c=json.loads((root/'logs'/n/'calls.json').read_text())[int(i)-1]
        except (ValueError,IndexError):continue
        if c['exit'] is None:continue
        done.add(key)
        if c['exit']!=124:continue
        argv=c['argv']
        try:
            a=json.loads(argv[2] if argv[0]=='call' else argv[argv.index('--json')+1])
            args=a.get('args',a)
        except (ValueError,IndexError):continue
        if 'export_model' not in argv and a.get('tool')!='export_model':continue
        if not args.get('ref') or args.get('format') not in ['html','webgpu']:continue
        outcomes=root/'homes'/n/'state'/'data'/'outcomes'
        for file in outcomes.glob('*/*.html'):
            if not span['start']<=file.stat().st_mtime<=span['end']:continue
            if args['ref'] not in file.parent.name:continue
            dest=root/'outside'/key
            dest.mkdir(parents=True,exist_ok=True)
            shutil.copy2(file,dest/file.name)
            print(key,file.name,file.stat().st_size,flush=True)
    if (root/'done').exists():break
    time.sleep(.5)
