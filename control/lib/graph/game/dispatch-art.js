import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';

// Original AI-generated art. Only read when exporting Dispatch. A stripped
// installation keeps the live title and route diagram.
function picture(file) {
  try {
    const bytes = readFileSync(join(moduleDir(import.meta.url, 'lib/graph/game'), 'dispatch', file));
    return 'data:image/webp;base64,' + bytes.toString('base64');
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    return null;
  }
}

export function dispatchArt(supplied, ownTitle) {
  const art = { ...supplied };
  const add = (key, file, focus) => {
    if (art[key]) return;
    const image = picture(file);
    if (image) art[key] = { image, focus };
  };
  if (!ownTitle) add('screen.title', 'field.webp', [.85, .42]);
  if (!art['screen.loading']) add('loading', 'transit.webp', [.82, .53]);
  return Object.keys(art).length ? art : null;
}

// Keep the accessible name and the live menu. A renamed or art-directed
// game owns its lettering even when it shares the Dispatch palette.
export function dispatchLogo(title) {
  if (title !== 'Hijack City') return '';
  const mark = picture('logo.webp');
  if (!mark) return '';
  return `
#mana .mana-screen:is([data-key=title],[data-key=attract]) {
  --dispatch-mark:url("${mark}");
}
#mana .mana-screen:is([data-key=title],[data-key=attract]) .mana-text[data-role=display] {
  width:min(35cqw,52cqh);height:auto;aspect-ratio:3/2;
  background:var(--dispatch-mark) center/contain no-repeat;
  overflow:hidden;white-space:nowrap;text-indent:-200vw;
  color:transparent;text-shadow:none;
}
#mana .mana-screen:is([data-key=title],[data-key=attract]) .mana-text[data-role=display]::before,
#mana .mana-screen:is([data-key=title],[data-key=attract]) .mana-text[data-role=display]::after {content:none}
@media(max-aspect-ratio:1/1) {
  #mana .mana-screen:is([data-key=title],[data-key=attract]) .mana-text[data-role=display] {
    position:absolute;width:1px;height:1px;background:none;
  }
  #mana .mana-screen:is([data-key=title],[data-key=attract])::before {
    content:"";position:absolute;inset:5cqh auto auto 5cqw;
    width:min(64cqw,34cqh);aspect-ratio:3/2;
    background:var(--dispatch-mark) center/contain no-repeat;
  }
}`;
}

// One generated sheet shared by the phone and report desk. Each quadrant
// carries only an illustration so headings and counts stay live.
export function workSheet(civic = false) {
  const image = picture(civic ? 'civic.webp' : 'apps.webp');
  return image ? 'url("' + image + '")' : 'none';
}
