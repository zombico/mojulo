// This function travels to the browser. Decode before establishing the
// bar clock so preparation cannot push the first downbeat late.
export function prepareScoreLoops(ctx, audio, tracks) {
  const buffers = new Map();
  for (const [key, encoded] of Object.entries(tracks)) {
    try {
      const raw = atob(encoded);
      if (!raw.length || raw.length % 4 || !audio[key]) continue;
      const buf = ctx.createBuffer(2, raw.length / 4, 44100);
      for (let c = 0; c < 2; c++) {
        const data = buf.getChannelData(c);
        for (let j = 0, i = c * 2; j < data.length; j++, i += 4) {
          const sample = raw.charCodeAt(i) | (raw.charCodeAt(i + 1) << 8);
          data[j] = ((sample << 16) >> 16) / 32768;
        }
      }
      buffers.set(audio[key], buf);
    } catch { /* The original score remains playable. */ }
  }
  return function play(eng, recipe) {
    const buffer = buffers.get(recipe);
    if (!buffer) return false;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(eng.channelGain('scoreMix'));
    source.start(ctx.currentTime + 0.08);
    const stop = eng.stop;
    eng.stop = function () {
      source.stop();
      source.disconnect();
      eng.stop = stop;
      stop.call(eng);
    };
    return true;
  };
}
