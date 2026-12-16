import { readFileSync, writeFileSync } from 'node:fs';
import { audioMode, sampleSlice, soundStatus } from './library.js';

export async function sounds(args) {
  if (args[0] === 'prepare' && args.length === 3) return (await import('./prepare-instruments.js')).prepareInstruments(args[1],args[2]);
  if (args.length === 1 && args[0] === 'coverage') return (await import('./coverage.js')).coverage();
  if (args.length === 1 && args[0] === 'status') return soundStatus();
  if (args[0] === 'cast' && args.length === 4 && /\.json$/i.test(args[3])) {
    const [, input, intent, output] = args;
    const { castScore } = await import('./score-cast.js');
    const { validateBeatsManifest } = await import('../beats/beats-manifest.js');
    const source = JSON.parse(readFileSync(input, 'utf8'));
    const before = validateBeatsManifest(source);
    if (!before.ok) throw new Error(before.errors.join('\n'));
    const { score, choices } = castScore(source, intent);
    const check = validateBeatsManifest(score);
    if (!check.ok) throw new Error(check.errors.join('\n'));
    writeFileSync(output, JSON.stringify(score, null, 2) + '\n', { flag: 'wx' });
    return { output, intent, choices, warnings: check.warnings || [] };
  }
  if (args[0] === 'develop' && args.length === 3 && /\.json$/i.test(args[2])) {
    const [, theme, output] = args;
    const { developTheme } = await import('../beats/develop-theme.js');
    const { validateBeatsManifest } = await import('../beats/beats-manifest.js');
    const score = developTheme(JSON.parse(readFileSync(theme, 'utf8')));
    const check = validateBeatsManifest(score);
    if (!check.ok) throw new Error(check.errors.join('\n'));
    writeFileSync(output, JSON.stringify(score, null, 2) + '\n', { flag: 'wx' });
    return { output, bars: 24, bpm: score.bpm, warnings: check.warnings || [] };
  }
  if (args[0] === 'arrange' && args.length === 4 && /\.json$/i.test(args[3])) {
    const [, theme, setting, output] = args;
    const { arrangeTheme } = await import('../beats/theme-arranger.js');
    const { validateBeatsManifest } = await import('../beats/beats-manifest.js');
    const score = arrangeTheme(JSON.parse(readFileSync(theme, 'utf8')), setting);
    const check = validateBeatsManifest(score);
    if (!check.ok) throw new Error(check.errors.join('\n'));
    writeFileSync(output, JSON.stringify(score, null, 2) + '\n', { flag: 'wx' });
    return { output, setting, bpm: score.bpm, warnings: check.warnings || [] };
  }
  const [action, input, output] = args;
  if (args.length !== 3 || action !== 'render' || !/\.wav$/i.test(output)) {
    throw new Error('use mojulo sounds status, mojulo sounds coverage, mojulo sounds cast <score.json> <natural|hybrid|electronic> <output.json>, mojulo sounds develop <theme.json> <score.json>, mojulo sounds arrange <theme.json> <setting> <score.json> or mojulo sounds render <score.json> <mix.wav>');
  }
  const score = JSON.parse(readFileSync(input, 'utf8'));
  if (!['beats-composition', 'beats-pattern', 'beats-ambient'].includes(score?.kind)) {
    throw new Error('expected a beats-composition, beats-pattern or beats-ambient music recipe');
  }
  const { validateBeatsManifest, normalizeBeatsManifest } = await import('../beats/beats-manifest.js');
  const { renderBeatsOffline, renderBeatsPlan, renderScoreNotes } = await import('../beats/beats-render.js');
  const { sampleCards } = await import('../beats/beats-features.js');
  const { expandBeatsManifest } = await import('../beats/beats-authoring.js');
  const recipe = { recorded: true, ...score };
  const check = validateBeatsManifest(recipe);
  if (!check.ok) throw new Error(check.errors.join('\n'));
  const music = normalizeBeatsManifest(expandBeatsManifest(recipe));
  const cards = sampleCards(music);
  const notesByInstrument = renderScoreNotes(music, renderBeatsPlan(music));
  const samples = cards.length ? sampleSlice(cards, { notesByInstrument }) : null;
  const { wav, durationSeconds, meta } = await renderBeatsOffline(music, { samples, reportPlayback: true });
  writeFileSync(output, wav, { flag: 'wx' });
  return { output, durationSeconds, playback: meta.playback, mode: audioMode(), loadedTakes: Object.keys(samples?.bytes ?? {}).length,
    unavailable: cards.filter((name) => !samples?.cards[name]), warnings: check.warnings || [] };
}
