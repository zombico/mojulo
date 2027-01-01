"""Join actual tool names, pack dispatch, signatures and engine work. Run in the study directory."""
from pathlib import Path
from hashlib import sha256
import json

def read(path):
    return json.JSONDecoder().raw_decode(Path(path).read_text().lstrip())[0]

def route(args):
    if args[0]=='call':
        envelope=json.loads(args[2])
        return args[1],envelope['tool'],envelope['args']
    return None,args[2],json.loads(args[-1])

def png(path):
    return sha256(Path(path).read_bytes()).hexdigest()

def match(tree,op):
    tool=tree.get(op['name'])
    assert tool and (not op['pack'] or op['pack']==tool['pack'])
    assert set(tool['requires'])<=set(op['inputs'])
    if 'operations' in tool:
        fields=tool['operations'][op['operation']]
        assert set(op['inputs'])-{'op'}<=set(fields)

def collect():
    c=read('catalogue.json')
    tree={e['name']:e for e in c['rows']}
    for e in (c['prime'],c['edit']):
        assert all(e[k]==v for k,v in tree[e['name']].items())
        tree[e['name']]=e
    assert len(tree)==len(c['rows'])
    reports=[]
    for slot in [1,2]:
        path=Path('logs')/str(slot)
        calls=read(path/'calls.json')
        base=read(path/'trace-2.json')
        records=[]
        for n,call in enumerate(calls,1):
            pack,name,args=route(call['argv'])
            reply=read(path/f'reply-{n}')
            assert not call['exit'] and not reply.get('error') and not reply.get('isError')
            traces=read(path/f'trace-{n}.json')
            # Calls observed in the local world and rendering layers. A list
            # operation is the reference for shared startup functions.
            execution={}
            for key,functions in traces.items():
                if not key.startswith(('core/lib/prime-world/','runtime/world/')): continue
                counts={f:v for f,v in functions.items() if v>0 and not f.startswith('get ')}
                if counts:execution[key]=counts
            op=dict(name=name,pack=pack,operation=args.get('op',name),inputs=sorted(args),
                    outputs=sorted(reply),seconds=call['seconds'],chars=len((path/f'reply-{n}').read_text()),
                    additionalModules=sorted(set(execution)-set(base)),execution=execution)
            match(tree,op)
            assert op['seconds']<=150 and op['chars']<=12000
            records.append(op)
        assert len(records)==6
        inv=read(path/'reply-1')
        assert inv['stamp']==c['stamp'] and inv['total']==len(tree) and inv['entry']==c['prime']
        before=read(path/'reply-3')
        preview=read(path/'reply-5')
        saved=read(path/'reply-6')
        assert saved['committed'] and saved['motionUnchanged'] and preview['proposedState']==saved['stateDigest']
        assert preview['preserved']=={**{k:v for k,v in saved['progress'].items() if k!='collection'},
            **{k:saved['progress']['collection'][k] for k in ['picked','unlocked']}}
        assert saved['progress']['gas']==10 and saved['progress']['tick']==14
        assert png(path/'frame-4.png')=='a0f75acf21cacdd66a9587339cc8f7ea6b40a8f7df1c67265ce4d2e33c37ca7b'
        for i,(view,side) in enumerate((v,s) for v in ['down','inspection'] for s in ['before','after']):
            assert png(path/f'output-5-{i}.png')==preview['screen']['views'][view][side]['image']
        assert records[2]['execution']['core/lib/prime-world/manual.mjs']['compile']==before['manual']['compilations']
        hit=records[4]['execution']
        assert hit['core/lib/prime-world/manual.mjs']['compile']==preview['cost']['probes']
        assert hit['runtime/world/render/pickups.mjs']['addPickups']==preview['cost']['frames']
        assert hit['runtime/world/indra.mjs']['retarget'] and hit['runtime/world/bifrost.mjs']['update']
        reports.append(dict(port='CLI' if slot==1 else 'MCP',calls=records,cold=before['manual']['compilations'],
                            preview=preview,commit=saved))
    a,b=reports
    assert a['commit']==b['commit']
    assert a['preview']['stamp']==b['preview']['stamp']
    controls=read('controls.json')
    assert a['preview']['screen']==b['preview']['screen']==controls['x']['screen']
    checked=read('check/audit.json')['visits']
    assert len(checked)==2 and all(v['pass'] and len(v['checks'])==13 for v in checked)
    assert checked[0]['after']==checked[1]['after']
    for side in ('before','after'):
        assert png('resident-'+side+'.png')==a['preview']['screen']['views']['resident'][side]['image']
    rebind=read('rebind.json')
    for name in ['x','radius']:
        for camera,pair in controls[name]['screen']['views'].items():
            trial=rebind[name+'-'+camera]
            assert trial['default']==pair['plan']
            assert pair['changed']<=trial['named']['redraw']<=trial['default']['redraw']
    return dict(catalogue=c,ports=reports,controls=controls,rebind=rebind)

def compact(data):
    c=data['catalogue']
    result=dict(rebind=data['rebind'],stamp=c['stamp'],runtime=c['runtime'],tools=len(c['rows']),pages=c['pages'],
        operations=list(c['prime']['operations']),screen=data['ports'][0]['preview']['screen'],ports=[],controls={})
    for row in data['ports']:
        calls=[]
        for call in row['calls']:
            functions=call['execution']
            calls.append({k:call[k] for k in ['name','operation','pack','seconds','chars']}|
                         {'modules':len(functions),'newVsList':len(call['additionalModules'])})
        p=row['preview']
        result['ports'].append(dict(port=row['port'],calls=calls,cold=row['cold'],cost=p['cost'],
            dependencies=p['dependencies'],reopened=row['commit']['stateDigest'],motion=row['commit']['motionProof']))
    for name,item in data['controls'].items():
        result['controls'][name]=dict(id=item['id'],probes=item['probes'],cost=item['cost'],
            changed={k:v['changed'] for k,v in item['screen']['views'].items()})
    return result

if __name__=='__main__':
    data=collect()
    result=compact(data)
    Path('evidence.json').write_text(json.dumps(data,indent=2)+'\n')
    Path('results.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result['tools'],'tools,',len(result['operations']),'world operations')
    for row in result['ports']:
        print(row['port'],round(sum(c['seconds'] for c in row['calls']),2),row['cost'])
