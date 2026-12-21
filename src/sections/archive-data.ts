import { GITHUB_USER, PROJECTS, type Project } from '../data';

// The projects as VHS tapes on the archive shelf (see Archive.tsx). Every tape is dressed like a
// cloth-bound book: a dark cloth, foil type and an engraved emblem drawn for that project (see
// Emblem.tsx), so the shelf sits in the portfolio's dark palette with one consistent look.

export type Tape = {
  id: string;
  /** Title on the cover, one entry per line. */
  cover: string[];
  /** "A LUCAS MARTINEZ …" line at the top of the cover. */
  kind: 'GAME' | 'APP' | 'WEBSITE';
  /** One line on the cover's foot. */
  blurb: string;
  /** Caption subtitle, e.g. platform / main tool. */
  sub: string;
  genre: string;
  /** Month shown on the caption and timeline. */
  month: string;
  /** Where the timeline dot sits, as a day of 2026 (approximate within the month). */
  day: number;
  /** Book colours: the cloth, the foil for type and line work, and one accent ink. */
  colors: { cloth: string; foil: string; accent: string };
  project: Project;
};

const byId = (id: string) => {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown project ${id}`);
  return p;
};

const PORTFOLIO: Project = {
  id: 'portfolio',
  name: 'This portfolio',
  tagline:
    'The site you are on. Pixel type, sections that build themselves, a terrier in three.js who keeps you company, a live GitHub grid, a terminal with secrets and this tape archive.',
  stat: 'React · TypeScript · three.js',
  stack: ['React', 'TypeScript', 'Tailwind', 'three.js', 'Vite', 'GitHub Actions'],
  live: `https://${GITHUB_USER}.github.io/`,
  liveLabel: 'You are here',
  code: `https://github.com/${GITHUB_USER}/${GITHUB_USER}.github.io`,
  shots: [{ src: '/og-image.png', alt: 'Lucas Martinez portfolio preview card in pixel type' }],
};

// Day of year 2026 for the timeline (1 Aug = 213, 1 Sep = 244, 1 Oct = 274, 1 Nov = 305, 1 Dec = 335).
export const TIMELINE = { from: 213, to: 365, months: ['AUG', 'SEP', 'OCT', 'NOV', 'DEC'], starts: [213, 244, 274, 305, 335] };

export const TAPES: Tape[] = [
  {
    id: 'pawmatch',
    cover: ['PAW', 'MATCH'],
    kind: 'APP',
    blurb: 'Playdates, walks and matches for dogs.',
    sub: 'CROSS-PLATFORM / FLUTTER',
    genre: 'APP',
    month: 'AUG 2026',
    day: 228,
    colors: { cloth: '#1d3b33', foil: '#ead29a', accent: '#d9773f' },
    project: byId('pawmatch'),
  },
  {
    id: 'retrogames',
    cover: ['RETRO', 'GAMES'],
    kind: 'GAME',
    blurb: 'Six arcade classics behind one portal.',
    sub: 'BROWSER / CANVAS',
    genre: 'ARCADE',
    month: 'SEP 2026',
    day: 250,
    colors: { cloth: '#2c1f42', foil: '#f0d468', accent: '#d9457a' },
    project: byId('retrogames'),
  },
  {
    id: 'oneday',
    cover: ['ONE', 'DAY'],
    kind: 'GAME',
    blurb: 'Live one day in history, one choice at a time.',
    sub: 'BROWSER / THREE.JS',
    genre: 'HISTORY GAME',
    month: 'SEP 2026',
    day: 263,
    colors: { cloth: '#1a2650', foil: '#e8bd8a', accent: '#c95a36' },
    project: byId('oneday'),
  },
  {
    id: 'portfolio',
    cover: ['THIS', 'SITE'],
    kind: 'WEBSITE',
    blurb: 'Built block by block, with a terrier.',
    sub: 'BROWSER / REACT',
    genre: 'WEBSITE',
    month: 'OCT 2026',
    day: 285,
    colors: { cloth: '#1f241d', foil: '#ecebe3', accent: '#4ade80' },
    project: PORTFOLIO,
  },
  {
    id: 'mastercinema',
    cover: ['MASTER', 'CINEMA'],
    kind: 'GAME',
    blurb: 'Movie trivia for iPhone. Now on the App Store.',
    sub: 'IPHONE / FLUTTER',
    genre: 'TRIVIA GAME',
    month: 'NOV 2026',
    day: 320,
    colors: { cloth: '#5b151b', foil: '#efd7a6', accent: '#d9a441' },
    project: byId('mastercinema'),
  },
];

/** The shelf opens on this tape. */
export const START_TAPE = TAPES.findIndex((t) => t.id === 'mastercinema');
