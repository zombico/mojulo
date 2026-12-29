import {cleave} from '../../../control/lib/graph/playscape/destruct/cleave.js'
export function fracture(){
 const b={c:[0,0,2.71],h:[.38,.48,1.79],A:[1,0,0],B:[0,1,0],C:[0,0,1],part:'pier',value:.78}
 const {chunks}=cleave({blocks:[b],frame:{U:[1,0,0]}},{pattern:'voronoi',count:38,minSize:.21,seed:1228})
 return chunks.map(c=>({p:c.centroid,v:c.volume,faces:c.faces.map(f=>[f.cut?1:0,...f.corners])}))
}
