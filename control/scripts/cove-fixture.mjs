export const base = { kind: 'geocube', cube: 'limestone-crags', domain: 'cove-dusk' };
export const edits = {
  original: {}, dawn: { hour: 'dawn' }, noon: { hour: 'noon' },
  rain: { weather: 'rain' }, snow: { weather: 'snow' },
  wetSky: { weather: 'rain', clouds: 'weather' },
  storm: { weather: 'thunderstorm', clouds: 'weather' },
  palette: { cube: { from: base.cube, colour: { stone: '#816599', grass: '#459585', sand: '#d69a77' } } },
  smooth: { cube: { from: base.cube, grit: 0 } },
  crags: { domain: 'crag-path' }, restored: {},
};
edits.combined = { ...edits.palette, ...edits.dawn, ...edits.wetSky };
