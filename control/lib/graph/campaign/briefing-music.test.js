// A BRIEFING'S MUSIC (briefing-page.js, scene/channels/audio.js): a frame level with a briefing carries the holo table's
// piece (gameworld/frame-score.js frameScore `briefing`); its briefing asks the level's music for it as the table comes up
// and gives the place's score back at the launch; the page's music says what it can play and plays it by name.
import { describe, expect, it } from 'vitest';
import { briefingChannelSource } from './briefing-page.js';
import { operationBriefingData } from './operation-brief.js';
import { warlordsOperationsStart, OPERATIONS } from '../gameworld/warlords-of-mars.js';
import { readGameworld } from '../gameworld/world.js';
import { audioChannelScript } from '../scene/channels/audio.js';
import { frameScore, FRAME_TRACKS } from '../gameworld/frame-score.js';
import { resolveWorldAudio } from '../beats/beats-world.js';

describe('a briefing\'s music', () => {
  it('the briefing asks for its piece as the table comes up, and gives the place\'s score back at the launch', () => {
    const G = readGameworld({ id: 'wom', name: 'Warlords of Mars', ...warlordsOperationsStart({}).world });
    const src = briefingChannelSource({ data: operationBriefingData(G, OPERATIONS.find((o) => o.briefing).id) });
    expect(src).toContain("__bfMusic('briefing')");
    expect(src).toMatch(/launched = true; __bfMusic\('place'\);/);
    // (it asks only while the table is up: a launch before the music came is never followed by the briefing's piece)
    expect(src).toContain('if (window.__mojBriefing && !window.__mojBriefing.up) return;');
  });

  it('the page\'s music plays a piece by name and says which it has', () => {
    const S = frameScore({ briefing: true });
    expect(S.pieces.briefing).toBe(FRAME_TRACKS.briefing);
    const page = audioChannelScript({ ...S });
    expect(page).toContain('has: (w) => !!(__AUDIO.pieces && __AUDIO.pieces[w]), to: (w) => __musicTo(w)');
  });

  it('a level\'s own piece, written whole, reaches the page beside its score; a bad name is said', () => {
    const A = resolveWorldAudio(frameScore({ briefing: true }));
    expect(A.pieces.briefing.title).toBe('Holo Table');
    expect(A.soundtrack.title).toBe('Regolith');
    expect(() => resolveWorldAudio({ ...frameScore(), pieces: { place: FRAME_TRACKS.briefing } })).toThrow(/short lower-case word/);
  });
});
