// Read the small, shipped subject/goal pairs only for otherwise unresolved requests.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {moduleDir} from '../module-dir.js';

let cards;
export function starts() {
  if (!cards) {
    const dir = moduleDir(import.meta.url,'lib/mcp');
    const raw = readFileSync(join(dir,'starts.md'),'utf8');
    cards = JSON.parse(raw.split(/^---\s*$/m)[1]);
  }
  return cards;
}

export function plainStart(text) {
  const phrase = text.trim().replace(/^(?:please |can you |could you |i want |i need )/,'')
    .replace(/[.!?]+$/,'').trim();
  if (/^(?:make|turn|change) (?:it|this|the season) (?:to |into )?(?:winter|summer|spring|autumn|fall)(?:[.,]? (?:keep|preserve|retain) (?:my progress|our progress|what i have already accomplished|the checkpoint|everything|the same recording))?$/.test(phrase))
    return {path:'game',mode:'season'};
  // Decline compound briefs, revisions and prohibitions even if one term matches.
  if (!/^(?:a|an|the|make|build|create|design|draw|plan|print|3d[ -]print|printable|kart|go-kart|phone|raspberry)\b/.test(phrase) ||
      /[.!?,;:]|\b(?:no|not|or|and|then|but|instead|only|existing|saved|revise|edit|delete|copy|except|inspect|review|check|avoid|never|without|don't)\b/.test(phrase))
    return;
  const line = ' '+phrase+' ';
  const has = word => line.includes(' '+word+' ');
  const hits = starts().filter(card => card.subject.some(s => has(s) && card.goal.some(g => g!==s && has(g))));
  if (hits.length === 1) return {path:hits[0].path,mode:'start'};
}
