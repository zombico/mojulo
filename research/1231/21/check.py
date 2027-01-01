"""Recheck committed evidence. Re-running the trials requires the installed kit."""
import copy,hashlib,json,sys
from pathlib import Path
here=Path(__file__).resolve().parent
folder=Path(sys.argv[1]) if len(sys.argv)>1 else here
def check(rows):
    assert [(r['arm'],r['slot']) for r in rows]==[('base',i) for i in range(1,5)]+[('focus',i) for i in range(1,7)]
    guides={}
    for r in rows:
        slot=r['slot']
        assert r['transport']==('CLI' if slot%2 else 'MCP')
        task=r['task']
        assert task==['scene','world','audit'][(slot-1)//2]
        calls=r['calls']
        assert 0<len(calls)<=6 and all(0<c['characters']<=12000 for c in calls)
        errors=[(n,c['tool'],c['exit']) for n,c in enumerate(calls,1) if c['exit']!=0]
        if r['arm']=='focus' and slot==2:
            assert errors==[(6,'get_sketch',1)]
            assert calls[4]['capture']
        else:assert not errors
        if r['arm']=='focus':
            first=calls[0]
            assert first['tool']=='forward_context' and first['exact']
            assert first['route']=='PCB · '+dict(scene='scene · import',world='world · guide',audit='world · inspect')[task]
            assert guides.setdefault(task,first['guideHash'])==first['guideHash']
            calls=calls[1:]
        lesson=task=='world'
        assert r['reopened']==dict(who='Iva',place='Quay',revision=0,gas=23 if lesson else 24,
            tick=int(lesson),skills=['signals'] if lesson else [])
        if task=='scene':
            assert len(r['sketches'])==1
            assert {c['ref'] for c in calls if 'ref' in c}==set(r['sketches'])
            assert [c['tool'] for c in calls if c['tool'] not in ['script recipes','manual','help export_model','get_sketch']]==[
                'create_sketch','export_model','update_sketch','export_model']
            assert [c['method'] for c in calls if c['tool']=='update_sketch']==['patch' if r['arm']=='focus' else 'manifest']
            v=r['visual']
            assert v['changed']==['lights'] and v['onlyLightColor'] and v['color']==['#ff9a40','#388cff']
            assert [c['page'] for c in calls if 'capture' in c]==[p['html'] for p in v['pages']]
            assert len(v['pages'])==2 and len({p['html'] for p in v['pages']})==2
            for page in v['pages']:
                assert not page['errors'] and not page['external']
                assert set(page['views'])=={'spawn','far'}
            assert set(v['views'])=={'spawn','far'}
            for view,stats in v['views'].items():
                assert v['pages'][0]['views'][view]!=v['pages'][1]['views'][view]
                assert 0<stats['over12']<=1120*780
        else:
            assert not r['sketches'] and all(c['tool']=='prime_world' for c in calls)
            assert [c['op'] for c in calls]==(['list','inspect','act','inspect'] if lesson else ['list','inspect'])
            assert calls[1]['tick']==0 and calls[1]['skills']==[]
            if lesson:
                assert calls[2]['action']=={'op':'learn','from':'Ren','skill':'signals'}
                assert calls[-1]['tick']==1 and calls[-1]['skills']==['signals']
    flames=json.loads((folder/'flame.json').read_text())
    for key,page in zip(['base-2-2','base-2-4'],rows[1]['visual']['pages']):
        assert page['html']==flames[key]['html'] and page['views']['spawn']==flames[key]['view']
        assert flames[key]['warm']>0 and flames[key]['cool']==0
    assert flames['direct']['warm']==0 and flames['direct']['cool']>0 and flames['direct']['outside']>0

if __name__=='__main__':
    for file,digest in json.loads((folder/'sources.json').read_text()).items():
        assert hashlib.sha256((here/file).read_bytes()).hexdigest()==digest,file
    rows=json.loads((folder/'results.json').read_text())
    check(rows)
    for mutation in ['free route','wrong input','extra call','lost pixels','lost history','other skill','unrequested turn']:
        test=copy.deepcopy(rows)
        if mutation=='free route':test[4]['calls'].pop(0)
        if mutation=='wrong input':test[4]['calls'][0]['exact']=False
        if mutation=='extra call':test[0]['calls']*=2
        if mutation=='lost pixels':test[1]['visual']['views']['spawn']['over12']=0
        if mutation=='lost history':test[6]['reopened']['tick']=0
        if mutation=='other skill':test[2]['calls'][2]['action']['skill']='other'
        if mutation=='unrequested turn':test[-1]['reopened']['tick']=1
        try:check(test)
        except AssertionError:continue
        raise AssertionError(mutation)
    for arm in ('base','focus'):
        pairs=[r for r in rows if r['arm']==arm and r['task']!='audit']
        print(arm,[len(r['calls']) for r in pairs],sum(len(r['calls']) for r in pairs),
              sum(c['characters'] for r in pairs for c in r['calls']),'reply characters')
    print('Visit evidence passed. Rejected seven mutations.')
