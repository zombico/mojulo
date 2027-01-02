"""Build the research index in memory. Store only aggregate records and reviewed pointers."""
import csv, json, re, sqlite3, sys
from collections import Counter
from pathlib import Path
kit,snapshot,candidates,dest=map(Path,sys.argv[1:5])
dest.mkdir(parents=True,exist_ok=True)
s,c=[json.loads(f.read_text()) for f in (snapshot,candidates)]
db=sqlite3.connect(':memory:')
db.row_factory=sqlite3.Row
run=db.execute
def add(table,*values):
    run('insert into '+table+' values ('+','.join('?' for _ in values)+')',values)
def rows(sql):return [dict(r) for r in run(sql)]
def count(sql):return run('select count(*) from '+sql).fetchone()[0]
def save(name,data):
    (dest/name).write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def table(name,data):
    with (dest/name).open('w',newline='') as stream:
        w=csv.DictWriter(stream,fieldnames=list(data[0]),lineterminator='\n')
        w.writeheader()
        w.writerows(data)
db.executescript("""
create table tool(name text primary key,pack,required,inputs,declared,readHint,purpose);
create table visible(profile,name,primary key(profile,name));
create table field(name,path,origin,bounds,guide,description,primary key(name,path));
create table handoff(name,path,notes,primary key(name,path));
create table operation(name,op,parameters,primary key(name,op));
create table relationship(name,id,path,primary key(name,id));
create table doc(file primary key,header,summary,outputs);
create table link(file,name,role,primary key(file,name,role));
create table mention(name,target,line,symbol);
create table guard(name,line,fields,enclosing,condition,rejection);
create table vocab(reader,id,folder,title,wording,owner,selected,choices,verdict,primary key(reader,id));
create table result(name,line,field);
create table testcall(name,file,line,inputs);
create table assertion(name,file,line,field);
create table transfer(name,field,target,input,file,line,negative);
create view supported_key as select distinct r.name,r.field from result r join assertion a using(name,field);
""")
names=set(s['profiles']['creative']['names'])
for profile,info in s['profiles'].items():
    for name in info['names']:add('visible',profile,name)
bounds=set('minimum maximum exclusiveMinimum exclusiveMaximum multipleOf minItems maxItems minLength maxLength minProperties maxProperties const enum pattern'.split())
def walk(field,path,origin):
    limits={k:v for k,v in field.items() if k in bounds}
    guide=field.get('guide')
    if guide:assert guide['tool'] in names
    add('field',name,path,origin,json.dumps(limits) if limits else None,
        json.dumps(guide) if guide else None,field.get('description'))
    for k,v in field.get('properties',{}).items():walk(v,path+'.'+k,origin)
    if 'items' in field:walk(field['items'],path+'.[]',origin)
for t in s['study']:
    face,extra,manual=t['face'],t.get('extra',{}),t['manual']
    name=face['name']
    fields=face['inputSchema']['properties']
    add('tool',name,t['pack'],len(manual['requires']),len(fields),int(manual['outputs'] is not None),
        manual['hints'].get('readOnlyHint'),face.get('description'))
    for key,v in fields.items():
        supplement=extra.get('fields',{}).get(key)
        walk(supplement or v,key,'supplement' if supplement else 'face')
    actual=run('select count(*) from field where name=? and bounds is not null',(name,)).fetchone()[0]
    assert actual==manual['audit']['limits']['boundedFields'],name
    for path,note in extra.get('handoffs',{}).items():
        assert run('select 1 from field where name=? and path=?',(name,path)).fetchone()
        add('handoff',name,path,json.dumps(note))
    for op,args in extra.get('operations',{}).items():add('operation',name,op,json.dumps(args))
assert count('tool')==len(names)
for rel in s['relations']:
    assert run('select 1 from handoff where name=? and path=?',(rel['owner'],rel['field'])).fetchone()
    add('relationship',rel['owner'],rel['id'],rel['field'])
# Match only explicit front matter. Quarantine fixtures and unknown targets.
routing={r['id']:r['entry'] for r in s['cards']}
inventory=Counter()
unresolved=Counter()
for f in sorted(kit.rglob('*.md')):
    inventory['markdown']+=1
    file=f.relative_to(kit).as_posix()
    if '__fixtures__' in f.parts:
        inventory['fixture']+=1
        continue
    match=re.match(r'^---\s*\n([\s\S]*?)\n---(?:\s|$)',f.read_text())
    header={}
    if match:
        try:header=json.loads(match[1])
        except ValueError:inventory['nonJson']+=1
    # The quick-start shelf has one subject/goal card per route. Preserve
    # the raw header and count each visible owner once per document.
    starts=[]
    if file=='lib/mcp/starts.md':
        assert isinstance(header,list) and header, file
        assert all(isinstance(row,dict) and isinstance(row.get('owner'),str) for row in header), file
        starts=sorted({row['owner'] for row in header})
    metadata=header if isinstance(header,dict) else {}
    outputs=metadata.get('outputContract')
    if header:inventory['metadata']+=1
    add('doc',file,json.dumps(header) if header else None,metadata.get('summary'),json.dumps(outputs) if outputs else None)
    def link(target,role):
        if target in names:add('link',file,target,role)
        else:unresolved[role+' '+str(target)]+=1
    for owner in starts:link(owner,'start')
    if file.startswith('lib/mcp/routing-cards/'):
        assert routing[header['id']]==header['entry']
        link(header['entry'],'routing')
    elif metadata.get('entry'):link(header['entry'],'entry')
    if file.startswith('lib/mcp/relationships/'):link(header['owner'],'relationship')
    for tool in sorted(set(metadata.get('mcpTools',{}).get('mojulo',[]))):link(tool,'workflow')
assert count("link where role='routing'")==len(routing)
assert count("link where role='relationship'")==len(s['relations'])
for card in s['catalogs']:
    entry=card.get('entry')
    eligible=entry in names
    assert eligible==('selected' in card)
    assert card['reader'] in names and card['when']
    choice=card.get('selected')
    options=card.get('choices',[])
    verdict=('unlisted' if entry else 'unspecified') if not eligible else (
        'same' if choice==entry else 'offered' if entry in options else
        'different' if choice else 'other choices' if options else 'deferred')
    add('vocab',card['reader'],card['id'],card['folder'],card.get('title'),card['when'],
        entry,choice,json.dumps(options),verdict)
for v in c['mentions']:add('mention',v['owner'],v['target'],v['line'],v['symbol'])
for v in c['guards']:
    add('guard',v['owner'],v['line'],json.dumps(v['fields']),json.dumps(v['enclosing']),v['condition'],v['reject'])
for v in c['returns']:add('result',v['owner'],v['line'],v['field'])
for v in c['calls']:add('testcall',v['owner'],v['path'],v['line'],json.dumps(v['keys']))
for v in c['expects']:add('assertion',v['owner'],v['path'],v['line'],v['field'])
for v in c['edges']:add('transfer',v['owner'],v['field'],v['target'],v['input'],v['path'],v['line'],v['rejects'])
for t in ['field','handoff','operation','relationship','link','guard','result','testcall','assertion','transfer']:
    assert count(t+' where name not in (select name from tool)')==0
coverage=rows("""
select name,pack,inputs,required,declared,readHint,
 (select count(*) from field f where f.name=t.name) paths,
 (select count(*) from field f where f.name=t.name and bounds is not null) bounded,
 (select count(*) from field f where f.name=t.name and guide is not null) guides,
 (select count(*) from operation o where o.name=t.name) operations,
 (select count(*) from handoff h where h.name=t.name) handoffs,
 (select count(*) from relationship r where r.name=t.name) relations,
 (select count(*) from link l where l.name=t.name and role='routing') routing,
 (select count(distinct file) from link l where l.name=t.name) documents,
 (select count(*) from vocab v where v.owner=t.name) vocabEntries,
 (select count(*) from vocab v where v.reader=t.name) readableCards,
 (select count(*) from guard g where g.name=t.name) guards,
 (select count(*) from guard g where g.name=t.name and fields!='[]') fieldGuards,
 (select count(distinct field) from result r where r.name=t.name) returnKeys,
 (select count(*) from testcall a where a.name=t.name) testCalls,
 (select count(distinct field) from assertion a where a.name=t.name) expectKeys,
 (select count(*) from supported_key k where k.name=t.name) sharedKeys,
 (select count(*) from supported_key k where k.name=t.name and field!='ok' and substr(field,1,1)!='_') candidateKeys
from tool t order by pack,name""")
table('coverage.csv',coverage)
table('transfers.csv',[dict(source=v['owner'],output=v['field'],target=v['target'],input=v['input'],
    expectation='rejects' if v['rejects'] else 'unclassified',sourceOptions=json.dumps(v['sourceOptions']),
    targetOptions=json.dumps(v['targetOptions']),file=v['path'],producer=v['producerLine'],consumer=v['line']) for v in c['edges']])
table('field-evidence.csv',rows("""
select name,field, min(r.line) as handlerLine, min(a.file||'#L'||a.line) as testExample
from result r join assertion a using(name,field) group by name,field order by name,field"""))
table('catalog.csv',rows("""
select reader,id,folder,owner,selected,choices,verdict from vocab order by reader,id"""))
table('guards.csv',rows("""
select name,line,fields,enclosing,condition,rejection from guard where fields!='[]' order by name,line"""))
stats={'profiles':{k:len(v['names']) for k,v in s['profiles'].items()},
       'tools':len(coverage),'purposes':count("tool where purpose is not null and purpose!=''"),
       'readHints':count('tool where readHint is not null'),
       'counts':{k:dict(tools=sum(bool(r[k]) for r in coverage),total=sum(r[k] for r in coverage))
                 for k in coverage[0] if k not in ['name','pack','readHint']},
       'catalog':{'total':count('vocab'),'distinctWording':count('(select distinct wording from vocab where owner in (select name from tool))'),
                  'verdicts':rows('select verdict,count(*) cards from vocab group by verdict'),
                  'readers':rows('select reader,count(*) cards from vocab group by reader'),
                  'byOwner':rows('select owner,count(*) cards,sum(verdict="same") same,sum(verdict="offered") offered from vocab where owner in (select name from tool) group by owner')},
       'mentions':rows('select * from mention order by name,target'),
       'concentration':rows("""select case when id like 'animal/%' then 'animal/*' else 'other' end cohort,
            count(*) cards, sum(verdict='same') same,sum(verdict='offered') offered,
            sum(selected='create_character' and owner='mint_solid') characterToSolid
            from vocab where owner in (select name from tool) group by cohort"""),
       'pathSources':rows('select origin,count(*) paths,count(bounds) bounded from field group by origin'),
       'docs':dict(inventory,linked=count('(select distinct file from link)'),workflowsWithOutputs=count('doc where outputs is not null')),
       'links':rows('select role,count(distinct file) docs,count(distinct name) tools,count(*) links from link group by role'),
       'unresolved':dict(unresolved),'testFiles':c['files'],'matchingImports':c['parsed'],
       'assertions':count('assertion'),'returns':count('result'),
       'transfers':rows('select name,field,target,input,count(*) sites,sum(negative) rejects from transfer group by name,field,target,input order by name,field,target,input'),
       'new':{'guardWithoutBounds':sum(bool(r['fieldGuards'] and not r['bounded']) for r in coverage),
              'crossTool':count('transfer where name<>target'),
              'documentsWithoutRouting':sum(bool(r['documents'] and not r['routing']) for r in coverage)}}
# Keep negative examples and nested guards visible.
assert count("""transfer where negative=1 and ((name='create_pixelizer_game' and target='pixelizer_asset_painter')
    or (name='create_exhibit' and target='get_exhibit'))""")>=2
assert count("mention where name='create_character' and target='mint_solid'")>0
assert count("vocab where verdict='unlisted' and owner='create_figure' and reader='get_sketch_vocab'")>0
assert count("supported_key where name='measure_solid' and field='volume'")==1
assert count('transfer t where not exists(select 1 from field f where f.name=t.target and f.path=t.input)')==0
assert count("guard where name='get_motion_vocab' and enclosing like '%vfx%'")>0
save('summary.json',stats)
print(json.dumps(stats['counts']))
print(stats['docs'],stats['links'],stats['unresolved'],stats['new'])
if len(sys.argv)>5:
    # Optional local inspection in a fresh file. There is no runtime consumer.
    path=Path(sys.argv[5])
    with path.open('xb'):pass
    db.commit()
    with sqlite3.connect(path) as disk:db.backup(disk)
