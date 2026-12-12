// Closed treatments shared by the stage title and the menu. The host supplies
// selectors so a preview and an exported game can use the same rules.
import { FACE_STACKS, STAGES, THEMES } from './theme.js';

const LOOKS = {
  adventure: { face: 'serif', tracking: '.035em', marker: '◆', weight: 700 },
  arcade: { face: 'display', tracking: '-.045em', marker: '❯', weight: 900 },
  terminal: { face: 'mono', tracking: '.06em', marker: '>', weight: 700 },
};
export const TITLE_LOOKS = Object.freeze(Object.keys(LOOKS));

export function titleLookCss(style, title, menu) {
  if (!TITLE_LOOKS.includes(style)) throw new Error('Unknown title look');
  const { face, tracking, marker, weight } = LOOKS[style];
  const type = `font-family:${FACE_STACKS[face]};font-weight:${weight};font-style:${style === 'arcade' ? 'italic' : 'normal'}`;
  const rules = [`${title}{${type};letter-spacing:${tracking};line-height:1;text-shadow:0 .035em .09em var(--bg)}`];
  if (menu) {
    const row = `${menu} .mana-list[data-variant=menu]>.mana-row`, focus = `${row}[data-st=focus]`;
    const fill = style === 'arcade' ? 'linear-gradient(105deg,var(--mana-accent) 0 92%,transparent 92%)'
      : 'linear-gradient(90deg,color-mix(in srgb,var(--mana-accent) 25%,transparent),transparent)';
    rules.push(
      `${row}{${type};padding-inline:1.55em 1.2em;letter-spacing:.045em;position:relative}`,
      `${focus}{background:${fill};box-shadow:none;outline:none;border-color:transparent;border-radius:0;${style === 'arcade' ? 'color:var(--mana-panel);text-shadow:none' : ''}}`,
      `${focus}::before{content:"${marker}";position:absolute;inset:auto auto auto .35em;top:50%;transform:translateY(-50%);font:inherit;font-size:.8em;color:currentColor}`,
    );
  }
  return rules.join('\n');
}

// Use the same motifs as the in-game screens, behind the subject plates.
export function titleGround(style) {
  const patterns = STAGES(THEMES[style].tokens);
  if (style === 'arcade') return [patterns.streaks, patterns.shards].join(',');
  if (style === 'terminal') return [patterns.rings, patterns.starfield].join(',');
  return patterns.starfield;
}
