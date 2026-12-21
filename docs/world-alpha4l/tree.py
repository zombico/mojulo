"""Post-run refinement. Record permission predicates before independent holds are applied."""
from propagation import validate,applies,menu,decide

def build(cache):
    tree={}
    for i,t in enumerate(cache['tickets']):
        if not t['online']:continue
        s=t['site'];plaque=cache['places'][s]['plaque']
        site=tree.setdefault(s,dict(gate={},rank={}))
        # Quiet and notice are outside the edit language. Neither can be overridden.
        if 'F' in t['requests'] and plaque!='quiet' and not(s=='P' and t['pier_notice']):
            for field,reads in [('privacy',s in 'BNSV'),('signal',plaque=='signal')]:
                value=t[field]
                blocked=int(reads and value!='clear')
                site['gate'].setdefault(field,{}).setdefault(value,{}).setdefault(str(blocked),[]).append(i)
        site['rank'].setdefault(cache['outputs'][i][0],[]).append(i)
    return tree

def repair(cache,tree,rules):
    validate(rules,cache['places'])
    gates=set();ranks=set()
    for rule in rules:
        for s in rule['sites']:
            if s not in tree:continue
            f=rule['field']
            if f=='rank':
                for options,indices in tree[s]['rank'].items():
                    if rule['order'][0] in options and set(options)<=set(rule['order']):
                        ranks.update(i for i in indices if applies(rule,cache['tickets'][i]))
            else:
                for status,states in tree[s]['gate'].get(f,{}).items():
                    opposite=str(int(status not in rule['block']))
                    gates.update(i for i in states.get(opposite,[]) if applies(rule,cache['tickets'][i]))
    # Store a sparse overlay. Any changed menu can activate a previously inapplicable rank.
    overlay={}
    for i in gates:
        pair=menu(cache['places'],cache['tickets'][i],rules)
        if pair!=cache['outputs'][i][:2]:
            overlay[i]=pair+[None];ranks.add(i)
    for i in ranks-set(overlay):overlay[i]=cache['outputs'][i].copy()
    decide(cache,rules,overlay,sorted(ranks))
    return overlay,dict(gates=sorted(gates),ranks=sorted(ranks),untouched=len(cache['tickets'])-len(gates|ranks))
