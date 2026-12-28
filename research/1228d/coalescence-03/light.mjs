// Hold the source response, never the illuminated scene. The painter still
// applies the current transform, color, occlusion order and brightness.
export function lightAtlas() {
  const tiles=new Map()
  let hits=0,misses=0
  function draw(c,x,y,a,b,col,power) {
    if(!power)return
    const size=maxSize(a,b)
    const key=col+'/'+size
    let tile=tiles.get(key)
    if(!tile){
      tile=document.createElement('canvas')
      tile.width=tile.height=size
      const ctx=tile.getContext('2d'), r=size/2
      const glow=ctx.createRadialGradient(r,r,0,r,r,r)
      for(const [i,alpha] of ['e0','6a','22','08','00'].entries())glow.addColorStop(i/4,col+alpha)
      ctx.fillStyle=glow
      ctx.fillRect(0,0,size,size)
      tiles.set(key,tile)
      misses++
    }else hits++
    c.save()
    c.globalAlpha*=power
    c.globalCompositeOperation='lighter'
    c.drawImage(tile,x-a,y-b,2*a,2*b)
    c.restore()
  }
  const flowers=new Map()
  function flower(c,key,drawLocal) {
    let saved=flowers.get(key)
    if(!saved){
      const tile=document.createElement('canvas')
      tile.width=240;tile.height=192
      const ctx=tile.getContext('2d')
      ctx.scale(1.5,1.5);ctx.translate(80,84)
      saved={tile,seed:drawLocal(ctx)}
      if(flowers.size>=64)flowers.delete(flowers.keys().next().value)
      flowers.set(key,saved)
      misses++
    }else hits++
    c.drawImage(saved.tile,-80,-84,160,128)
    return saved.seed
  }
  return {draw,flower,stats:()=>({hits,misses,bytes:flowers.size*240*192*4+[...tiles.values()].reduce((n,t)=>n+t.width*t.height*4,0)})}
}
function maxSize(a,b){return Math.max(a,b)<=24?32:192}
