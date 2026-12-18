import { stampAuthoredMotion } from '../../lib/graph/polygonizer/motion-stamp.js';

// A new inline actor gets the same version and joint defaults as a world
// mint. Leave the cut to the heroine style's fitted guides.
export function modernAnime(){
  return stampAuthoredMotion({figures:{anime:{hero:{
    cast:'female', head:'anime', animeStyle:'modern-anime', painterly:true,
    look:'heroine', proportions:'anime', outfit:['fittedShirt','trousers'],
  }}}}).figures.anime.hero;
}
