// Art controls in sample space. Stock affects both visible grain and pickup.
export const STOCKS = Object.freeze({
  parchment: { name: 'Parchment', base: [249,239,211], sizing: .25, fibre: 1, length: 1, tooth: .56, pores: 1, grain: 1, age: 1 },
  laid: { name: 'Laid rag', base: [252,248,229], sizing: .68, fibre: .45, length: .6, tooth: .42, pores: .75, grain: .48, age: .43 },
  mulberry: { name: 'Mulberry', base: [250,246,224], sizing: .06, fibre: 1.6, length: 3, tooth: .7, pores: 1.45, grain: .83, age: .36 },
  coldpress: { name: 'Cold press', base: [244,245,240], sizing: .42, fibre: .55, length: .8, tooth: 1, pores: 1.25, grain: 1.1, age: .14 },
  kraft: { name: 'Kraft', base: [203,157,103], sizing: .19, fibre: 1.5, length: 1.5, tooth: .86, pores: 1.12, grain: 1.25, age: .72 },
  blue: { name: 'Midnight board', base: [42,60,80], sizing: .83, fibre: .7, length: .66, tooth: .78, pores: .5, grain: .8, age: .23 },
});

export const MEDIA = Object.freeze({
  gall: { name: 'Iron gall', kind: 'liquid', color: '#302015', load: .85, binder: .18, wetness: .8, fade: 1 },
  carbon: { name: 'Carbon ink', kind: 'liquid', color: '#151619', load: .94, binder: .65, wetness: .48, fade: .2 },
  indigo: { name: 'Indigo wash', kind: 'liquid', color: '#123580', load: .62, binder: .12, wetness: .97, fade: .85 },
  vermilion: { name: 'Vermilion gouache', kind: 'paint', color: '#b72d12', load: .91, binder: .82, wetness: .25, fade: .36 },
  graphite: { name: 'Graphite', kind: 'dry', color: '#42454b', load: .68, binder: .4, wetness: 0, fade: .22 },
  charcoal: { name: 'Charcoal', kind: 'dry', color: '#211d21', load: .85, binder: .05, wetness: 0, fade: .5 },
  chalk: { name: 'White chalk', kind: 'dry', color: '#fff8dd', load: .91, binder: .12, wetness: 0, fade: .42 },
  gold: { name: 'Shell gold', kind: 'metal', color: '#f8cd61', load: .96, binder: .86, wetness: .12, fade: .08 },
});
