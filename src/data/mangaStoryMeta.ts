import type { MangaGenreId, MangaLessonData, MangaLessonMeta, MangaPalette } from './mangaStoryTypes';

const SHARED_PALETTE: MangaPalette = {
  paper: '#FFFFFF',
  panel: '#F4F7F9',
  ink: '#16243E',
  muted: '#475569',
  accent: '#0F766E',
  accentText: '#FFFFFF',
  rule: '#CBD5E1',
};

export const GENRE_PALETTES: Record<MangaGenreId, { label: string; palette: MangaPalette }> = {
  adventure: { label: 'Promises & Direction', palette: SHARED_PALETTE },
  battle: { label: 'Comparisons & Modals', palette: SHARED_PALETTE },
  'coming-of-age': { label: 'Habits & Time', palette: SHARED_PALETTE },
  'winter-journey': { label: 'Past Actions', palette: SHARED_PALETTE },
  satire: { label: 'Tone & Irony', palette: SHARED_PALETTE },
  'slice-of-life': { label: 'Everyday Tenses', palette: SHARED_PALETTE },
  mystery: { label: 'Conditionals', palette: SHARED_PALETTE },
  supernatural: { label: 'Cause & Effect', palette: SHARED_PALETTE },
};

/**
 * Generated panel URLs stored in public/manga/<lesson-id>/.
 * Lessons without generated images are hidden from the shelf until their panels exist.
 */
export const LESSON_PANEL_IMAGES: Record<string, Record<string, string>> = {
  'one-piece': {
    p1: '/manga/one-piece/panel-1.webp',
    p2: '/manga/one-piece/panel-2.webp',
    p3: '/manga/one-piece/panel-3.webp',
    p4: '/manga/one-piece/panel-4.webp',
  },
  'dragon-ball-z': {
    p1: '/manga/dragon-ball-z/panel-1.webp',
    p2: '/manga/dragon-ball-z/panel-2.webp',
    p3: '/manga/dragon-ball-z/panel-3.webp',
    p4: '/manga/dragon-ball-z/panel-4.webp',
  },
};

export const MANGA_LESSON_META: ReadonlyArray<MangaLessonMeta> = [
  {
    id: 'one-piece',
    series: 'Grammar Story',
    title: 'Promises with will',
    scene: 'Leo hands Zara a straw hat at the harbour before setting sail',
    skill: 'Promises with will',
    genre: 'adventure',
    genreLabel: GENRE_PALETTES.adventure.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'dragon-ball-z',
    series: 'Grammar Story',
    title: 'Comparatives and superlatives',
    scene: 'Bruno, Hoot and Tara face a rising valley storm',
    skill: 'Comparatives and superlatives',
    genre: 'battle',
    genreLabel: GENRE_PALETTES.battle.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'naruto',
    series: 'Grammar Story',
    title: 'Used to and now',
    scene: 'Describing past habits and how things have changed today',
    skill: 'Used to and now',
    genre: 'coming-of-age',
    genreLabel: GENRE_PALETTES['coming-of-age'].label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'demon-slayer',
    series: 'Grammar Story',
    title: 'Past continuous',
    scene: 'Talking about actions in progress during a past journey',
    skill: 'Past continuous',
    genre: 'winter-journey',
    genreLabel: GENRE_PALETTES['winter-journey'].label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'one-punch-man',
    series: 'Grammar Story',
    title: 'Irony',
    scene: 'Noticing when words mean the opposite of what happens',
    skill: 'Irony',
    genre: 'satire',
    genreLabel: GENRE_PALETTES.satire.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'attack-on-titan',
    series: 'Grammar Story',
    title: 'Prepositions of place',
    scene: 'Describing where people and objects stand around a town wall',
    skill: 'Prepositions of place',
    genre: 'adventure',
    genreLabel: GENRE_PALETTES.adventure.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'chainsaw-man',
    series: 'Grammar Story',
    title: 'Want and would like',
    scene: 'Asking for everyday things politely and naturally',
    skill: 'Want and would like',
    genre: 'slice-of-life',
    genreLabel: GENRE_PALETTES['slice-of-life'].label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'death-note',
    series: 'Grammar Story',
    title: 'First conditional',
    scene: 'Connecting a real action now to a likely future result',
    skill: 'First conditional',
    genre: 'mystery',
    genreLabel: GENRE_PALETTES.mystery.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'bleach',
    series: 'Grammar Story',
    title: 'Modals can, must and should',
    scene: 'Choosing between ability, obligation and friendly advice',
    skill: 'Modals can, must and should',
    genre: 'battle',
    genreLabel: GENRE_PALETTES.battle.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'boruto',
    series: 'Grammar Story',
    title: 'Adverbs of frequency',
    scene: 'Talking about how often events happen in a busy week',
    skill: 'Adverbs of frequency',
    genre: 'coming-of-age',
    genreLabel: GENRE_PALETTES['coming-of-age'].label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'sakamoto-days',
    series: 'Grammar Story',
    title: 'Present vs past simple',
    scene: 'Contrasting daily routines today with past events',
    skill: 'Present vs past simple',
    genre: 'slice-of-life',
    genreLabel: GENRE_PALETTES['slice-of-life'].label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
  {
    id: 'jujutsu-kaisen',
    series: 'Grammar Story',
    title: 'Cause and effect',
    scene: 'Linking clear reasons to outcomes with natural connectors',
    skill: 'Cause and effect',
    genre: 'supernatural',
    genreLabel: GENRE_PALETTES.supernatural.label,
    palette: SHARED_PALETTE,
    panelCount: 4,
  },
];

/**
 * Only lessons that have generated panel images available in public/manga/ are shown.
 */
export const VISIBLE_MANGA_LESSON_META: ReadonlyArray<MangaLessonMeta> = MANGA_LESSON_META.filter(
  (meta) => Boolean(LESSON_PANEL_IMAGES[meta.id] && Object.keys(LESSON_PANEL_IMAGES[meta.id]).length > 0)
);

/**
 * Code-splits lessons so a student on a slow phone loads ONLY the single lesson they open.
 */
export async function loadMangaLessonById(id: string): Promise<MangaLessonData | null> {
  const loaders: Record<string, () => Promise<{ default: MangaLessonData }>> = {
    'one-piece': () => import('./mangaLessons/onePiece'),
    'dragon-ball-z': () => import('./mangaLessons/dragonBallZ'),
    'naruto': () => import('./mangaLessons/naruto'),
    'demon-slayer': () => import('./mangaLessons/demonSlayer'),
    'one-punch-man': () => import('./mangaLessons/onePunchMan'),
    'attack-on-titan': () => import('./mangaLessons/attackOnTitan'),
    'chainsaw-man': () => import('./mangaLessons/chainsawMan'),
    'death-note': () => import('./mangaLessons/deathNote'),
    'bleach': () => import('./mangaLessons/bleach'),
    'boruto': () => import('./mangaLessons/boruto'),
    'sakamoto-days': () => import('./mangaLessons/sakamotoDays'),
    'jujutsu-kaisen': () => import('./mangaLessons/jujutsuKaisen'),
  };
  const loader = loaders[id];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}
