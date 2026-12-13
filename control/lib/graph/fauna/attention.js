// Phase offsets are fractions of one alert loop. Leave a neutral interval
// across the seam so short GLB clips interpolate back to the first key.
export function attentionFor(family) {
  const quick = family === 'rodent' || family === 'leporid';
  const heavy = family === 'pachyderm';
  const lag = quick ? .055 : heavy ? .12 : .085;
  const span = quick ? .075 : heavy ? .19 : .13;
  function direction(t, width) {
    function ease(start) {
      const x = Math.max(0,Math.min(1,(t-start)/width));
      return x*x*(3-2*x);
    }
    return ease(.015)-1.8*ease(quick ? .31 : .36)+.8*ease(.68);
  }
  return t => {
    const aim = direction(t,.06), follow = direction(t-lag,span);
    return {
      turn: follow*(quick ? .32 : heavy ? .36 : .23),
      gaze: .19*aim-.12*follow,
      listen: direction(t-lag*.45,span*.8),
    };
  };
}
