// Rebuild only the mapped instruments from a trusted, unpacked v24 source.
// Verify each decoded master against its catalog ID before installing it.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PATCHES } from '../beats/audio-patches.js';

const hash = data => createHash('sha256').update(data).digest('hex');
function ff(...args) {
  return execFileSync('ffmpeg', ['-nostdin', '-hide_banner', '-nostats', '-y', '-filter_threads', '1',
    '-threads', '1', ...args], { stdio: ['ignore','ignore','pipe'] });
}

export function prepareInstruments(source, output) {
  const index = JSON.parse(readFileSync(join(source,'library.json'), 'utf8'));
  if (index.version !== 1 || !index.cards || !existsSync(join(source,'takes'))) throw new Error('expected unpacked v24 library.json and takes');
  ff('-version');
  const mapped = new Set(Object.values(PATCHES).map(p => p.library).filter(Boolean));
  const masters = join(output,'masters'), temp = join(output,'work.wav'), result = join(output,'master.wav');
  const failures = [], cards = {};
  let verified = 0;
  mkdirSync(output);
  try {
    mkdirSync(masters);
    for (const [name,c] of Object.entries(index.cards)) {
      if (c.role !== 'instrument' || !mapped.has(c.instrument || name)) continue;
      if (!/^[a-zA-Z0-9_#-]+$/.test(name)) throw new Error('invalid instrument name');
      const variants = [];
      for (const v of c.variants) {
        if (!Number.isSafeInteger(v.take) || !/^[a-f0-9]{16}$/.test(v.id)) throw new Error('invalid take or ID');
        const src = join(source,'takes',name,String(v.take)+'.mp3');
        try {
          if (v.source?.sha256 && hash(readFileSync(src)) !== v.source.sha256) throw new Error('source hash');
          ff('-protocol_whitelist','file','-f','mp3','-i',src,'-af','silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.002,aresample=44100','-c:a','pcm_s16le',temp);
          // volumedetect prints to stderr. Capture it without exposing sample paths in the report.
          const probe = spawnSync('ffmpeg',['-nostdin','-hide_banner','-nostats','-i',temp,'-af','volumedetect,ebur128','-f','null','-'],
            {stdio:['ignore','ignore','pipe']});
          const match = /max_volume: (-?[\d.]+) dB/.exec(String(probe.stderr));
          const gain = match ? -1 - Number(match[1]) : NaN;
          if (!Number.isFinite(gain)) throw new Error('missing level');
          ff('-i',temp,'-af','volume='+gain.toFixed(2)+'dB','-c:a','pcm_s16le','-map_metadata','-1','-fflags','+bitexact','-flags:a','+bitexact',result);
          if (hash(readFileSync(result)).slice(0,16) !== v.id) throw new Error('master hash');
          renameSync(result,join(masters,v.id+'.wav'));
          variants.push(v);
          verified++;
        } catch (e) {
          failures.push({name,take:v.take,reason:e.code || e.status ? 'missing or unreadable source' : e.message});
        }
      }
      if (variants.length) cards[name] = {...c, variants};
    }
    writeFileSync(join(output,'library.json'),JSON.stringify({ version:1, rate:44100, delivery:'render-only', cards }));
  } finally {
    rmSync(temp,{force:true});
    rmSync(result,{force:true});
  }
  return {output, verified, failures};
}
