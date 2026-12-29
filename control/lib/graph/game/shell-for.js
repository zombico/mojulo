/**
 * shell-for — the one place a resolved game picks its shell: the play shell (play-shell.js) when its manifest says
 * `shell: 'play'`, the arena shell (game-shell.js) otherwise, called exactly as before. The /game route and
 * export_game both come through here.
 */
import { emitGameShell } from './game-shell.js';
import { emitPlayShell } from './play-shell.js';

/**
 * `manifest`, `menu` and `frontArt` default to the resolved ones; export_game passes its copies with folder-relative art,
 * and the start screen's stage it baked (`frontStage`: { plates }, front-plates.js), which only an export has: the play
 * shell's `front.stage`, the arena shell's `menu.stage`; and the turns' option pictures it baked (`pickArt`: ref → file);
 * and, a play shell's with no stage, the first level's files its screens warm (`warm`: folder-relative paths), and
 * whether that level is opened ahead behind its title (`preload`: play-shell.js cfg.preload).
 */
export function emitShellFor(resolved, { manifest = resolved.manifest, menu = resolved.menu, frontArt = resolved.frontArt || null, frontStage = null, pickArt = null, uiArt = null, warm = null, preload = false } = {}) {
  if (manifest.shell === 'play') return emitPlayShell(manifest, resolved.levels, { receipt: resolved.receipt, stingers: resolved.music, ...(frontArt ? { frontArt } : {}), ...(frontStage ? { frontStage } : {}), ...(pickArt ? { pickArt } : {}), ...(uiArt ? { uiArt } : {}), ...(warm ? { warm, ...(preload ? { preload: true } : {}) } : {}) });
  return emitGameShell(manifest, resolved.levels, menu, resolved.music, resolved.setup, { receipt: resolved.receipt, frontStage });
}
