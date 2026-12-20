// Four isolated operators returned identical continuation code. Seed 1, window 3.
export const decisions={
 A:{"epoch":1,"rev":1,"ack":[[3,13]]},
 B:{"epoch":1,"rev":1,"ack":[[2,31],[3,13]]},
 C:{"epoch":1,"rev":1,"ack":[[3,13]]},
 D:{"epoch":1,"rev":1,"ack":[[3,13]]}
};
export const resume=p=>({epoch:p.epoch,rev:p.rev,ack:p.queue.map(([origin,id])=>[origin,id])});
export const incumbent=p=>({epoch:p.epoch,rev:p.rev,ack:p.queue.map(r=>r.slice(0,2))});
