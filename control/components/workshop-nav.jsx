// Shared Workshop navigation model — the single source of truth for the four
// modes (Make / Media / Play / Ideate) and their destinations. Rendered two ways:
// the home directory (WorkshopHome.jsx) and the global slide-out (WorkshopDrawer.jsx).
// Each tile carries an i18n `key` (resolved as home.groups.<key> / home.tiles.<key>),
// an href, and the NAME of its icon in DOOR_ICONS (see that registry for why a
// name and not the component).
//
// MAKE LEADS, by rail type: what the agent builds, named by what it is (worlds,
// places, characters, objects), never by the tool that builds it. Listed first,
// never gated — an empty shelf is an invitation, not clutter.
//
// A tile may declare a `presence` key and appear only once that key has records
// (counts from /api/workshop/presence); a group whose every tile is gated away
// disappears with them. No tile is gated today: the operational doors (Connected
// Services, Apps) left the dashboard with the office wing, as they left the tool
// surface in 3.1.0.

// --- Tile icons ---

export function LibraryIcon({ className = 'h-10 w-10' }) {
  // Asset shelf: a cube and a sphere standing on a rule — models on a shelf,
  // which is what the Library now is (scenes, models, characters, materials,
  // images, diagrams behind one door).
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 19h18" />
      <path d="M7 9 L10.5 7 L14 9 L10.5 11 Z" />
      <path d="M7 9 V14 L10.5 16 V11 Z" />
      <path d="M14 9 V14 L10.5 16 V11 Z" />
      <circle cx="17.5" cy="13.5" r="3" strokeWidth="0.9" />
    </svg>
  );
}

export function MakerIcon({ className = 'h-10 w-10' }) {
  // Illustrations = a framed landscape (low sun + a range of hills).
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.6" strokeWidth="0.9" />
      <path d="M3.5 16.5 L8 11.5 L11.5 14.5 L15.5 9.5 L20.5 16.5" strokeWidth="0.9" />
    </svg>
  );
}

export function PlanIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 3h6v3H9z" />
      <path d="M8.5 11h7" />
      <path d="M8.5 14.5h7" />
      <path d="M8.5 18h4" />
    </svg>
  );
}

export function NotebookIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 6c-1.8-1.2-4-1.8-6.5-1.8-.8 0-1.5.6-1.5 1.4v11c0 .8.7 1.3 1.5 1.3 2.5 0 4.7.6 6.5 1.8" />
      <path d="M12 6c1.8-1.2 4-1.8 6.5-1.8.8 0 1.5.6 1.5 1.4v11c0 .8-.7 1.3-1.5 1.3-2.5 0-4.7.6-6.5 1.8" />
      <path d="M12 6v13.7" />
      <path d="M6.5 9h3" />
      <path d="M6.5 12h3" />
      <path d="M14.5 9h3" />
      <path d="M14.5 12h3" />
    </svg>
  );
}

export function StashIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 14h4l1.5 2h5L16 14h4v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
      <path d="M7 10h10" strokeWidth="0.9" />
      <path d="M6 6h12" strokeWidth="0.9" />
    </svg>
  );
}

export function CookIcon({ className = 'h-10 w-10' }) {
  // Outputs = a materialized publication (page with a folded corner).
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M15 3v4h4" strokeWidth="0.9" />
      <path d="M8 12h8" strokeWidth="0.9" />
      <path d="M8 15h8" strokeWidth="0.9" />
      <path d="M8 18h5" strokeWidth="0.9" />
    </svg>
  );
}

export function RenderBayIcon({ className = 'h-10 w-10' }) {
  // Render Bay = a queue moving through a gate: three stacked jobs feeding one
  // output, with the gate drawn as the notch they pass through.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 6h7" />
      <path d="M3 12h7" />
      <path d="M3 18h7" />
      <path d="M13 4v16" strokeWidth="0.9" />
      <path d="M10 6h3M10 12h3M10 18h3" strokeWidth="0.9" />
      <path d="M13 12h3" />
      <path d="M16 8h5v8h-5z" />
    </svg>
  );
}

export function WorldIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.6 2.5 2.6 15 0 18" />
      <path d="M12 3c-2.6 2.5-2.6 15 0 18" />
    </svg>
  );
}

export function ObjectsIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 2.5 21 7.5v9l-9 5-9-5v-9l9-5z" />
      <path d="M3 7.5l9 5 9-5" />
      <path d="M12 12.5v9" />
    </svg>
  );
}

export function MotionIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 17c5 0 6-10 11-10 3 0 4 2 7 2" />
      <circle cx="4" cy="17" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="20" cy="9" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function BeatsIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 9v6" />
      <path d="M10 6v12" />
      <path d="M14 8v8" />
      <path d="M18 10v4" />
    </svg>
  );
}

export function VoiceIcon({ className = 'h-10 w-10' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}

export function GameDevIcon({ className = 'h-10 w-10' }) {
  // A gamepad under construction: d-pad + buttons over a workbench line.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="7" width="18" height="10" rx="4" />
      <path d="M8 10v4M6 12h4" />
      <circle cx="16" cy="11" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="18" cy="13" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ArcadeIcon({ className = 'h-10 w-10' }) {
  // A cabinet joystick: ball on a stick over the button deck.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="9" cy="5" r="2" />
      <path d="M9 7v7" />
      <rect x="3" y="14" width="18" height="6" rx="2" />
      <circle cx="15" cy="17" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="18" cy="17" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PlacesIcon({ className = 'h-10 w-10' }) {
  // A skyline on its ground: a city and the buildings in it.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 21h18" />
      <path d="M5 21V10l4-3v14" />
      <path d="M9 21V4h6v17" />
      <path d="M15 21v-9h4v9" />
    </svg>
  );
}

export function CharacterIcon({ className = 'h-10 w-10' }) {
  // A figure: a head over shoulders.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="7" r="3" />
      <path d="M6 21v-4a6 6 0 0 1 12 0v4" />
    </svg>
  );
}

export function ImagesIcon({ className = 'h-10 w-10' }) {
  // A framed picture: a sun over hills.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 16l5-5 4 4 3-3 6 6" />
      <circle cx="16" cy="9" r="1.5" />
    </svg>
  );
}

export function PixelsIcon({ className = 'h-10 w-10' }) {
  // A pixel heart, its edge stepped cell by cell, and a one-cell glint: art painted by the number.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 6H11V9H13V6H21V13H18V16H15V19H13V21H11V19H9V16H6V13H3Z" />
      <rect x="6" y="8" width="2" height="2" />
    </svg>
  );
}

export function ElementsIcon({ className = 'h-10 w-10' }) {
  // A swatch card: three colour chips and a dot, the styles a world is drawn in.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="1.5" />
      <rect x="13" y="3" width="8" height="8" rx="1.5" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" />
      <circle cx="17" cy="17" r="4" />
    </svg>
  );
}

export function FloorIcon({ className = 'h-10 w-10' }) {
  // The splayed floor: shelf strips receding on a floor plane — the dashboard's
  // own shape, so the row that opens it is drawn as the thing it opens.
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M3 5h18" />
      <path d="M4 9.5h16" />
      <path d="M5 14h14" />
      <path d="M6 18.5h12" />
    </svg>
  );
}

// --- Mode (group) icons ---

export function IdeateIcon({ className = 'h-12 w-12' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3z" />
    </svg>
  );
}

export function StudioIcon({ className = 'h-12 w-12' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.6-.9 1.6-1.7 0-.9-.7-1.4-.7-2.1 0-.7.6-1.2 1.4-1.2H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8z" />
      <circle cx="7.5" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="11" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Brand mark (three-card stack). idPrefix keeps the gradient ids unique when the
// mark is rendered more than once on a page (e.g. launcher + open drawer).
export function BrandMark({ className = 'w-8 h-8', idPrefix = 'wsnav' }) {
  const back = `${idPrefix}-back`;
  const mid = `${idPrefix}-mid`;
  const front = `${idPrefix}-front`;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="160 115 70 70" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={back} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d6f68" />
          <stop offset="0.55" stopColor="#134e4a" />
          <stop offset="1" stopColor="#0a2a28" />
        </linearGradient>
        <linearGradient id={mid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7af0dc" />
          <stop offset="0.5" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#138a78" />
        </linearGradient>
        <linearGradient id={front} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9f5e8" />
          <stop offset="0.5" stopColor="#5eead4" />
          <stop offset="1" stopColor="#26b8a0" />
        </linearGradient>
      </defs>
      <rect x="-9.25" y="-19.55" width="11" height="40" rx="7.75" fill={`url(#${back})`} transform="translate(183.8, 150) rotate(17)" />
      <rect x="-6.45" y="-21.55" width="11" height="40" rx="7.75" fill={`url(#${mid})`} transform="translate(191, 150) rotate(340)" />
      <rect x="-6.00" y="-21.55" width="11" height="40" rx="7.75" fill={`url(#${front})`} transform="translate(206.3, 150) rotate(340)" />
    </svg>
  );
}

/**
 * The door icons by name. A tile NAMES its icon rather than holding the
 * component, because a door is drawn two ways: as a dot-relief lattice on the
 * home grid (baked per name by scripts/build-brand-icons.mjs) and as a line
 * icon in dense chrome. A name is the only thing both readings can share — and
 * carrying the name AND the component would be two fields free to drift.
 *
 * Group icons are NOT here: a mode header is drawn one way only, so it holds
 * its component directly.
 */
export const DOOR_ICONS = {
  ArcadeIcon,
  BeatsIcon,
  CharacterIcon,
  CookIcon,
  ElementsIcon,
  FloorIcon,
  ImagesIcon,
  LibraryIcon,
  MotionIcon,
  NotebookIcon,
  ObjectsIcon,
  PlacesIcon,
  PixelsIcon,
  PlanIcon,
  RenderBayIcon,
  StashIcon,
  VoiceIcon,
  WorldIcon,
};

// The three modes. Settings is not here — it lives in the top nav (AuthNav) as
// host chrome. See docs: Studio deep-links to the /maker/* routes (the "Maker"
// wordmark is retired).
// Each mode's signature hue, as CSS var references (defined in globals.css).
// Components spread hueVars(group.hue) into an element's style so the shared
// .ws-* classes resolve --h / --h-strong / --h-idle to the mode color.
export function hueVars(hue) {
  return { '--h': hue.base, '--h-strong': hue.strong, '--h-idle': hue.idle };
}

export const WORKSHOP_GROUPS = [
  {
    // What the agent makes, by what it is: a game's world, a place (a city, a building), a character, an object.
    // Worlds and places are projects on a rail (their own shelves, each card showing how far it has come); the
    // others are the Library's shelves, and the Library is every artifact at once.
    key: 'make',
    Icon: StudioIcon,
    hue: { base: 'var(--mode-studio)', strong: 'var(--mode-studio-strong)', idle: 'var(--mode-studio-idle)' },
    tiles: [
      { key: 'worlds', href: '/worlds', icon: 'WorldIcon' },
      { key: 'places', href: '/places', icon: 'PlacesIcon' },
      { key: 'characters', href: '/library?shelf=characters', icon: 'CharacterIcon' },
      { key: 'objects', href: '/library?shelf=models', icon: 'ObjectsIcon' },
      // what all of it is styled from: the repertoire of sheets, the geocubes, kits and city grammars
      { key: 'elements', href: '/elements', icon: 'ElementsIcon' },
      { key: 'library', href: '/library', icon: 'LibraryIcon' },
    ],
  },
  {
    // What is watched, heard or looked at flat.
    key: 'media',
    Icon: MotionIcon,
    hue: { base: 'var(--think)', strong: 'var(--think-strong)', idle: 'var(--think-idle)' },
    tiles: [
      { key: 'motion', href: '/maker/motion', icon: 'MotionIcon' },
      { key: 'beats', href: '/maker/beats', icon: 'BeatsIcon' },
      { key: 'voice', href: '/maker/voice', icon: 'VoiceIcon' },
      { key: 'images', href: '/library?shelf=images', icon: 'ImagesIcon' },
      { key: 'pixels', href: '/pixelizer-asset-painter', icon: 'PixelsIcon' },
    ],
  },
  {
    // What comes out: the games to play, what is being produced, and what was published.
    key: 'play',
    Icon: ArcadeIcon,
    hue: { base: 'var(--live)', strong: 'var(--live-strong)', idle: 'var(--live-idle)' },
    tiles: [
      { key: 'play', href: '/play', icon: 'ArcadeIcon' },
      { key: 'renderBay', href: '/render-bay', icon: 'RenderBayIcon' },
      { key: 'outputs', href: '/outputs', icon: 'CookIcon' },
    ],
  },
  {
    key: 'ideate',
    Icon: IdeateIcon,
    hue: { base: 'var(--mode-ideate)', strong: 'var(--mode-ideate-strong)', idle: 'var(--mode-ideate-idle)' },
    tiles: [
      { key: 'research', href: '/research', icon: 'NotebookIcon' },
      { key: 'plan', href: '/plan', icon: 'PlanIcon' },
      { key: 'stash', href: '/stashes', icon: 'StashIcon' },
    ],
  },
];

/**
 * The nav for a given presence snapshot. A tile with no `presence` key is
 * unconditional; a gated tile needs a positive count. `presence` undefined means
 * "not loaded yet" and hides every gated tile — the bias is deliberate, so a host
 * with no operational records never flashes tiles it will not keep.
 */
export function visibleWorkshopGroups(presence) {
  return WORKSHOP_GROUPS
    .map((group) => ({
      ...group,
      tiles: group.tiles.filter((tile) => !tile.presence || (presence?.[tile.presence] || 0) > 0),
    }))
    .filter((group) => group.tiles.length > 0);
}
