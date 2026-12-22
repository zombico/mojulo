from addresses import *
cases=read('cases');future=read('unseen');archive=read('archive')
for m in methods:
 a=[x for x in cases if x['m']==m]
 print(m,'selected with warning',sum(danger(future[x['j']][codes.index(x['best'])])for x in a))
print('distinct outputs',len({tuple(x) for w in archive for x in w}))
print('weak spots',sum(danger(x)for w in future for x in w))
print('nearest cell without precedent',sum(any(map(danger,o)) and not any(map(danger,archive[min(range(len(train)),key=lambda i:distance(w,train[i]))]))for w,o in zip(test,future)))
