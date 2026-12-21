// No images or future samples are available to this decision.
export function sense(view, board){
 const festival=view.visible.filter(id=>board[id][2]==='F')
 return {fringe:view.fringe?.filter(id=>board[id][2]==='F').join(''),beat:view.beat,heading:view.heading,festival:festival.join(''),
   passage:view.visible.filter(id=>board[id][1]==='required').join('')}
}

export function wake(now,prev,edges=false){
 if(!prev)return 'Arrival'
 if(now.beat!==prev.beat)return 'New beat'
 if(Math.cos(now.heading-prev.heading)<Math.cos(Math.PI/6))return 'Turn'
 if(now.festival!==prev.festival)return 'Festival in view changed'
 if(now.passage!==prev.passage)return 'Passage in view changed'
 if(edges&&now.fringe)return 'Nearby lantern at edge'
 return null
}
