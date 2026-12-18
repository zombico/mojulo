import { withFigureDefaults } from '@/lib/graph/polygonizer/figure-defaults.js';

export const rack = {
  shirt: ['male', 'casual', {top:{fit:'fitted',sleeve:'short',cloth:'cotton'},bottom:{fit:'fitted',leg:'long'}}],
  skirt: ['female','blouse',{}],
  jacket: ['male','suit',{outer:{family:'woven',sleeve:'long',hem:'hip',open:true,fit:'fitted',collar:true}}],
  dress: ['female','sundress',{}],
};

export function rackSpec(name) {
  const [cast,style,language]=rack[name];
  return withFigureDefaults({cast,form:'realistic',outfit:{type:'outfit',style,language:{head:false,...language}}});
}
