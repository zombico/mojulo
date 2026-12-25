import json
def results(key,mode):
 short=json.load(open('new.json'))
 long=json.load(open('old.json'))
 shared=sum(x['tide']!=3 for x in short)
 assert short[:shared]==long[:shared]
 with open('batch-'+key+'.jsonl') as f:
  data=list(map(json.loads,f))
 assert len(data)==len(short)+len(long)-shared
 return data[:len(short)] if mode=='new' else data[:shared]+data[len(short):]
