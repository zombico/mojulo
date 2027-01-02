"""Reference client for complete studio answers and acknowledged updates."""
import copy
def apply(before,reply):
    data={k:v for k,v in reply.items() if k not in ['anchor','ticket']}
    if data['form']!='update':
        assert data['form']!='page'
        return data
    assert before is not None
    out=copy.deepcopy(before)
    for path in data['remove']+list(data['replace']):
        assert path.startswith('/')
        steps=[key.replace('~1','/').replace('~0','~') for key in path[1:].split('/')]
        obj=out
        for key in steps[:-1]:obj=obj[key]
        if path in data['replace']:obj[steps[-1]]=data['replace'][path]
        else:del obj[steps[-1]]
    return out
