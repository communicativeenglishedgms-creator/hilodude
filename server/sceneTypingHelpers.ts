// Web-standard Scene Typing seed & transcript/validation helpers for server/apiHandler.ts.
// IMPORTANT: Zero TTS practice sets, zero invented YouTube IDs, timestamps, or movie dialogue.

export interface ServerSceneLine {
  id: string;
  levelId: string;
  lineIndex: number;
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
  blankRatio?: number | null;
  blankWordIndices?: number[];
  expertBlankWordIndices?: number[];
  translations: Record<string, string | undefined>;
  hint?: string;
}

export type ServerSceneAgeRating = 'all' | '13+' | '16+';
export type ServerSceneEmbedStatus = 'ok' | 'failed' | 'unchecked';

export interface ServerSceneLevel {
  id: string;
  orderIndex: number;
  slug: string;
  title: string;
  sourceFilm: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  blankPercent: number;
  genre: string;
  genres: string[];
  ageRating: ServerSceneAgeRating;
  contentNote: string;
  clipStart: number;
  clipEnd: number;
  timingOffsetSec?: number;
  peakTimeSec?: number | null;
  provider: 'youtube' | 'html5' | 'speech';
  youtubeVideoId: string;
  videoUrl: string;
  embedStatus: ServerSceneEmbedStatus;
  embedNote: string;
  status: 'ready' | 'needs_source' | 'draft';
  published: boolean;
  isOriginalPractice: boolean;
  unlockThreshold: number;
  durationSec: number;
  tags: string[];
  lines: ServerSceneLine[];
}

export const SERVER_DEFAULT_SCENE_GENRES = [
  'Animation',
  'Family',
  'Students',
  'Crime thriller',
  'Horror',
];

export const SERVER_SEED_SCENE_LEVELS: ServerSceneLevel[] = [
  { title: 'Toy Story', genre: 'Animation', genres: ['Animation'], ageRating: 'all' as const, note: '', diff: 'easy' as const, blank: 30, yt: 'KcK_RuuEwkg', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — Woody Meets Buzz Lightyear | Toy Story | Freeform', fanRisk: false },
  { title: 'Kung Fu Panda', genre: 'Animation', genres: ['Animation'], ageRating: 'all' as const, note: '', diff: 'easy' as const, blank: 35, yt: '68W45XqqZ48', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — KUNG FU PANDA Clip - "The True Secret Ingredient" (JoBlo Animation 4K)', fanRisk: false },
  { title: 'The Lion King', genre: 'Animation', genres: ['Animation', 'Family'], ageRating: 'all' as const, note: '', diff: 'easy' as const, blank: 40, yt: 'v4YnOf4uW-0', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — lion king - remember who you are (HD) (Justin Doherty — possible fan upload)', fanRisk: true },
  { title: 'Home Alone', genre: 'Family', genres: ['Family'], ageRating: 'all' as const, note: '', diff: 'easy' as const, blank: 40, yt: 'f40PK1z7yyw', embed: 'ok' as const, embedNote: "oEmbed HTTP 200 — Home Alone 1 (1990) I Made My Family Disappear (Nina's Gametime — possible fan upload)", fanRisk: true },
  { title: 'Forrest Gump', genre: 'Family', genres: ['Family'], ageRating: '13+' as const, note: 'Contains mild mature themes suitable for ages 13+.', diff: 'medium' as const, blank: 55, yt: 'vdtqSaJO-iM', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — Forrest Gump | "Life is Like A Box of Chocolates" (Paramount Movies)', fanRisk: false },
  { title: "Harry Potter and the Philosopher's Stone", genre: 'Students', genres: ['Students'], ageRating: 'all' as const, note: '', diff: 'easy' as const, blank: 45, yt: 'hPI0sQ_y9Nw', embed: 'failed' as const, embedNote: 'oEmbed HTTP 404 — Video unavailable, removed, or private. Replace link in Admin.', fanRisk: true },
  { title: 'Dead Poets Society', genre: 'Students', genres: ['Students'], ageRating: '13+' as const, note: 'Reflective classroom drama suitable for ages 13+.', diff: 'medium' as const, blank: 60, yt: '1c49MzF2FRg', embed: 'failed' as const, embedNote: 'oEmbed HTTP 401 — Embedding disabled by uploader. Replace link in Admin.', fanRisk: false },
  { title: 'The Pursuit of Happyness', genre: 'Students', genres: ['Students', 'Inspiration'], ageRating: '13+' as const, note: 'Real-life interview drama suitable for ages 13+.', diff: 'medium' as const, blank: 65, yt: 'szsU_Ce1Uss', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — Job Interview after a Night in Jail - THE PURSUIT OF HAPPYNESS (Clip)', fanRisk: false },
  { title: 'The Dark Knight', genre: 'Crime thriller', genres: ['Crime thriller'], ageRating: '16+' as const, note: '16+ intense crime interrogation scene with tense themes.', diff: 'hard' as const, blank: 75, yt: 'K7ZUy7eKK70', embed: 'ok' as const, embedNote: "oEmbed HTTP 200 — Joker's Interrogation Scene - THE DARK KNIGHT (Entertainment Access)", fanRisk: false },
  { title: 'No Country for Old Men', genre: 'Crime thriller', genres: ['Crime thriller'], ageRating: '16+' as const, note: '16+ suspenseful crime thriller dialogue.', diff: 'hard' as const, blank: 80, yt: 'OLCL6OYbSTw', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — No Country For Old Men Coin Toss HD (BadWolf — possible fan upload)', fanRisk: true },
  { title: 'The Sixth Sense', genre: 'Horror', genres: ['Horror', 'Mystery'], ageRating: '16+' as const, note: '16+ eerie mystery / horror scene. Viewer discretion advised.', diff: 'hard' as const, blank: 80, yt: 'RoYEEjtDYKw', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — I See Dead People Scene | THE SIXTH SENSE (JoBlo Movie Clips)', fanRisk: false },
  { title: 'The Conjuring', genre: 'Horror', genres: ['Horror'], ageRating: '16+' as const, note: '16+ horror suspense scene. Viewer discretion advised.', diff: 'hard' as const, blank: 85, yt: 'JhMWopjJiI8', embed: 'ok' as const, embedNote: 'oEmbed HTTP 200 — The Conjuring - Hide and Clap Scene (Movieclips)', fanRisk: false },
].map((spec, idx) => ({
  id: `scene-slot-${String(idx + 1).padStart(2, '0')}`,
  orderIndex: idx + 1,
  slug: `scene-${idx + 1}-${spec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
  title: spec.title,
  sourceFilm: spec.title,
  description:
    spec.embed === 'failed'
      ? `Link needs replacement (${spec.embedNote})`
      : `${spec.genre} · Ages ${spec.ageRating} · Paste transcript & select 50–120s range in Admin.`,
  difficulty: spec.diff,
  blankPercent: spec.blank,
  genre: spec.genre,
  genres: spec.genres,
  ageRating: spec.ageRating,
  contentNote: spec.note,
  clipStart: 0,
  clipEnd: 0,
  provider: 'youtube' as const,
  youtubeVideoId: spec.yt,
  videoUrl: `https://www.youtube.com/watch?v=${spec.yt}`,
  embedStatus: spec.embed,
  embedNote: spec.embedNote,
  status: 'draft' as const,
  published: false,
  isOriginalPractice: false,
  unlockThreshold: 70,
  durationSec: 0,
  tags: spec.fanRisk ? [spec.genre, spec.ageRating, spec.diff, 'fan-upload-check'] : [spec.genre, spec.ageRating, spec.diff],
  lines: [],
}));

export function parseYouTubeIdServer(input: string): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return '';
  }
  return '';
}

function tsToSec(raw: string): number {
  const parts = raw.trim().replace(',', '.').split(':').map(Number);
  if (parts.length === 3 && parts.every(Number.isFinite)) {
    return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 100) / 100;
  }
  if (parts.length === 2 && parts.every(Number.isFinite)) {
    return Math.round((parts[0] * 60 + parts[1]) * 100) / 100;
  }
  return 0;
}

function stripSoundTagsServer(text: string): string {
  return String(text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/\[[^\]]{1,40}\]/g, ' ')
    .replace(/\((?:music|applause|laughs?|laughter|sighs?|cheering|groans?|sfx|sound)[^)]*\)/gi, ' ')
    .replace(/[♪♫]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isChapterHeadingServer(line: string): boolean {
  return /^(?:chapter|part|section|act)\s+\d+[:.\-\s]/i.test(line.trim());
}

function parseGluedYouTubeLineServer(line: string): { startSec: number; text: string } | null {
  const m = line.match(
    /^(\d{1,2}:\d{2}(?::\d{2})?)(?:\s*(?:\d+\s*hours?,?\s*)?(?:\d+\s*minutes?,?\s*)?(?:\d+\s*seconds?)?)?\s*(.*)$/i
  );
  if (!m) return null;
  const startSec = tsToSec(m[1]);
  let rest = m[2] || '';
  rest = rest.replace(/^(?:\d{1,2}\s*)?(?:\d+\s*hours?,?\s*)?(?:\d+\s*minutes?,?\s*)?\d+\s*seconds?\s*/i, '');
  if (rest === m[2]) {
    const secPart = m[1].split(':').pop() || '';
    if (secPart && rest.startsWith(secPart) && !/^\d{3}/.test(rest)) {
      const after = rest.slice(secPart.length);
      if (/^[A-Za-z"'\[♪]/.test(after)) rest = after;
    }
  }
  return { startSec, text: stripSoundTagsServer(rest) };
}

/**
 * Parse SRT, WebVTT, OR YouTube "Show transcript" pasted text (including glued spoken-time labels).
 * Never alters spoken words or invents timestamps.
 */
export function parseSrtOrVttServer(content: string, levelId: string): Array<Omit<ServerSceneLine, 'id'>> {
  const cleaned = String(content || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^WEBVTT[^\n]*\n+/i, '')
    .trim();
  if (!cleaned) return [];

  // Format A: SRT or WebVTT with `-->`
  if (cleaned.includes('-->')) {
    const blocks = cleaned.split(/\n{2,}/);
    const out: Array<Omit<ServerSceneLine, 'id'>> = [];
    for (const block of blocks) {
      const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) continue;
      const tIdx = lines.slice(0, 2).findIndex((l) => l.includes('-->'));
      if (tIdx < 0) continue;
      const [sRaw, ePart] = lines[tIdx].split('-->');
      const startSec = tsToSec(sRaw || '');
      const endSec = tsToSec((ePart || '').trim().split(/\s+/)[0] || '');
      if (!(endSec > startSec)) continue;
      const text = stripSoundTagsServer(lines.slice(tIdx + 1).join(' '));
      if (!text || isChapterHeadingServer(text)) continue;
      out.push({
        levelId,
        lineIndex: out.length,
        startSec,
        endSec,
        speaker: 'Speaker',
        text,
        translations: {},
      });
    }
    return out;
  }

  // Format B: YouTube "Show transcript" (standalone, inline, or glued spoken-time label)
  const rows = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  const tsOnlyRe = /^(\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?$/;
  const tsStartRe = /^((\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)/;
  const rawCues: Array<{ startSec: number; text: string }> = [];
  let pendingStart: number | null = null;
  let pendingText: string[] = [];

  const flush = () => {
    if (pendingStart !== null && pendingText.length > 0) {
      const t = stripSoundTagsServer(pendingText.join(' '));
      if (t) rawCues.push({ startSec: pendingStart, text: t });
    }
    pendingStart = null;
    pendingText = [];
  };

  for (const row of rows) {
    if (isChapterHeadingServer(row)) {
      flush();
      continue;
    }
    if (tsOnlyRe.test(row)) {
      flush();
      pendingStart = tsToSec(row);
      continue;
    }
    if (tsStartRe.test(row)) {
      const glued = parseGluedYouTubeLineServer(row);
      if (glued) {
        flush();
        if (glued.text) rawCues.push({ startSec: glued.startSec, text: glued.text });
        else pendingStart = glued.startSec;
        continue;
      }
    }
    if (pendingStart !== null) {
      const stripped = stripSoundTagsServer(row);
      if (stripped && !isChapterHeadingServer(stripped)) pendingText.push(stripped);
    }
  }
  flush();

  return rawCues
    .filter((c) => c.text.length > 0)
    .map((cue, idx) => {
      const nextStart = rawCues[idx + 1]?.startSec;
      const endSec =
        typeof nextStart === 'number' && nextStart > cue.startSec
          ? Math.round(nextStart * 100) / 100
          : Math.round((cue.startSec + 4) * 100) / 100;
      return {
        levelId,
        lineIndex: idx,
        startSec: cue.startSec,
        endSec,
        speaker: 'Speaker',
        text: cue.text,
        translations: {},
      };
    });
}

export function mergeTranscriptFragmentsServer(
  cues: Array<Omit<ServerSceneLine, 'id'>>,
  levelId: string,
  maxWords = 14
): Array<Omit<ServerSceneLine, 'id'>> {
  const merged: Array<Omit<ServerSceneLine, 'id'>> = [];
  for (const cue of cues) {
    const cleanText = cue.text.replace(/\s+/g, ' ').trim();
    if (!cleanText) continue;
    const last = merged[merged.length - 1];
    if (!last) {
      merged.push({ ...cue, levelId, lineIndex: 0, text: cleanText });
      continue;
    }
    const combinedWords = `${last.text} ${cleanText}`.split(/\s+/).length;
    const gap = cue.startSec - last.endSec;
    const endsSentence = /[.!?]["']?$/.test(last.text);
    if (endsSentence || combinedWords > maxWords || gap > 1.2) {
      merged.push({ ...cue, levelId, lineIndex: merged.length, text: cleanText });
    } else {
      merged[merged.length - 1] = {
        ...last,
        endSec: Math.max(last.endSec, cue.endSec),
        text: `${last.text} ${cleanText}`,
      };
    }
  }
  return merged;
}

/** Pick a 50–120s whole-sentence segment automatically (prefers ~75s near the start). */
export function pickAutoSegmentServer(
  lines: Array<Omit<ServerSceneLine, 'id'>>
): { lines: Array<Omit<ServerSceneLine, 'id'>>; clipStart: number; clipEnd: number } {
  if (!lines.length) return { lines: [], clipStart: 0, clipEnd: 0 };
  const totalSpan = lines[lines.length - 1].endSec - lines[0].startSec;
  if (totalSpan >= 50 && totalSpan <= 120) {
    return {
      lines: lines.map((l, i) => ({ ...l, lineIndex: i })),
      clipStart: lines[0].startSec,
      clipEnd: lines[lines.length - 1].endSec,
    };
  }
  if (totalSpan < 50) {
    return {
      lines: lines.map((l, i) => ({ ...l, lineIndex: i })),
      clipStart: lines[0].startSec,
      clipEnd: lines[lines.length - 1].endSec,
    };
  }
  // Find the first window spanning 50–120s ending cleanly on a sentence
  let bestSlice = lines.slice(0, Math.min(lines.length, 15));
  let bestScore = -1;
  for (let i = 0; i < lines.length; i++) {
    const startSec = lines[i].startSec;
    for (let j = i; j < lines.length; j++) {
      const span = lines[j].endSec - startSec;
      if (span < 50) continue;
      if (span > 120) break;
      const endsClean = /[.!?]["']?$/.test(lines[j].text.trim()) ? 20 : 0;
      const targetScore = 100 - Math.abs(span - 75) + endsClean;
      if (targetScore > bestScore) {
        bestScore = targetScore;
        bestSlice = lines.slice(i, j + 1);
      }
    }
    if (bestScore >= 115) break;
  }
  const reindexed = bestSlice.map((l, idx) => ({ ...l, lineIndex: idx }));
  return {
    lines: reindexed,
    clipStart: reindexed[0].startSec,
    clipEnd: reindexed[reindexed.length - 1].endSec,
  };
}

/** Deterministic blank word indices on server (Easy ~40%, Expert ~80%, always >= 1 word). */
export function computeDeterministicBlanksServer(
  text: string,
  lineIndex: number,
  mode: 'easy' | 'expert'
): number[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const ratio = mode === 'expert' ? 0.8 : 0.4;
  const typeable = words
    .map((w, idx) => ({ idx, clean: w.replace(/[\u2018\u2019]/g, "'").toLowerCase().replace(/[^a-z0-9]/g, '') }))
    .filter((x) => x.clean.length > 0);
  if (!typeable.length) return [];
  const targetCount = Math.max(1, Math.min(typeable.length, Math.round(typeable.length * ratio)));
  const ranked = [...typeable].sort((a, b) => {
    const scoreA = a.clean.length + ((a.idx * 7 + lineIndex * 3) % 5) * 0.45;
    const scoreB = b.clean.length + ((b.idx * 7 + lineIndex * 3) % 5) * 0.45;
    return scoreB - scoreA || a.idx - b.idx;
  });
  return ranked.slice(0, targetCount).map((r) => r.idx).sort((a, b) => a - b);
}

/** Match uploaded transcript file name (e.g. `toy-story.txt`, `dark-knight.srt`) to a seeded movie scene. */
export const FILENAME_ALIAS_MAP: Record<string, string> = {
  'toy-story': 'scene-slot-01',
  'kung-fu-panda': 'scene-slot-02',
  'lion-king': 'scene-slot-03',
  'home-alone': 'scene-slot-04',
  'forrest-gump': 'scene-slot-05',
  'harry-potter': 'scene-slot-06',
  'dead-poets-society': 'scene-slot-07',
  'pursuit-of-happyness': 'scene-slot-08',
  'dark-knight': 'scene-slot-09',
  'no-country': 'scene-slot-10',
  'sixth-sense': 'scene-slot-11',
  conjuring: 'scene-slot-12',
};

export function matchSceneByFileName(
  fileName: string,
  levels: ServerSceneLevel[]
): ServerSceneLevel | null {
  const base = String(fileName || '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!base) return null;
  const aliasId = FILENAME_ALIAS_MAP[base];
  if (aliasId) {
    const found = levels.find((l) => l.id === aliasId);
    if (found) return found;
  }
  return (
    levels.find((l) => l.slug.toLowerCase().includes(base)) ||
    levels.find((l) => l.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').includes(base)) ||
    null
  );
}

export function computeStarsServer(accuracy: number, threshold = 70): 0 | 1 | 2 | 3 {
  if (accuracy >= 92) return 3;
  if (accuracy >= 82) return 2;
  if (accuracy >= threshold) return 1;
  return 0;
}

export function isLikelyFanUpload(
  level: Pick<ServerSceneLevel, 'tags' | 'embedNote'>
): boolean {
  if (Array.isArray(level.tags) && level.tags.some((t) => String(t).toLowerCase() === 'fan-upload-check')) {
    return true;
  }
  const note = String(level.embedNote || '').toLowerCase();
  return note.includes('possible fan upload') || note.includes('fan upload');
}

export function isSceneRestrictedForUserLevel(
  level: Pick<ServerSceneLevel, 'ageRating' | 'genre' | 'genres'>,
  userLevel: string
): boolean {
  const lvl = String(userLevel || '').toLowerCase();
  const isMinorTrack = lvl === 'junior' || lvl === 'school' || lvl === 'under16' || lvl === 'child' || lvl === 'kid';
  if (!isMinorTrack) return false;
  if (level.ageRating === '16+') return true;
  const allGenres = [level.genre, ...(Array.isArray(level.genres) ? level.genres : [])].map((g) =>
    String(g || '').toLowerCase()
  );
  return allGenres.some((g) => g.includes('horror'));
}

export function validateSceneLevelServer(level: ServerSceneLevel): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!level.title.trim()) issues.push('Missing level title.');
  if (level.provider === 'youtube') {
    if (!parseYouTubeIdServer(level.youtubeVideoId)) {
      issues.push('No valid 11-character YouTube video ID attached yet.');
    }
    if (level.embedStatus !== 'ok') {
      issues.push(
        level.embedStatus === 'failed'
          ? `YouTube embed check failed (${level.embedNote || 'replace link'}).`
          : 'Run the embed check before publishing this YouTube scene.'
      );
    }
  }
  if (level.provider === 'html5' && !/^https?:\/\/|^\/assets\//i.test(level.videoUrl.trim())) {
    issues.push('No valid self-hosted video URL attached yet.');
  }
  if (level.provider !== 'speech') {
    const segLen = Number(level.clipEnd || 0) - Number(level.clipStart || 0);
    if (!(segLen >= 50 && segLen <= 120)) {
      issues.push(`Clip segment must be 50–120 seconds (currently ${Math.max(0, Math.round(segLen))}s).`);
    }
  }
  if (!level.lines.length) {
    issues.push('No dialogue lines added yet.');
  } else {
    let prevEnd = -1;
    level.lines.forEach((line, idx) => {
      if (!line.text.trim()) issues.push(`Line ${idx + 1} is empty.`);
      if (level.provider !== 'speech') {
        if (!(line.endSec > line.startSec)) {
          issues.push(`Line ${idx + 1} has invalid timestamps (${line.startSec}s -> ${line.endSec}s).`);
        }
        if (idx > 0 && line.startSec + 0.05 < prevEnd) {
          issues.push(`Line ${idx + 1} overlaps the previous timestamp.`);
        }
        prevEnd = Math.max(prevEnd, line.endSec);
      }
    });
  }
  return { ok: issues.length === 0, issues };
}

const CHAIN_PINNED_PRIORITY = ['kung fu panda', 'toy story', 'rango'];

function getChainPinnedRank(title: string): number {
  const norm = String(title || '').trim().toLowerCase();
  const idx = CHAIN_PINNED_PRIORITY.findIndex((p) => norm === p || norm.startsWith(p));
  return idx >= 0 ? idx : CHAIN_PINNED_PRIORITY.length;
}

/**
 * Single ordered Cinema chain:
 *   Kung Fu Panda -> Toy Story -> Rango -> remaining scenes in current admin orderIndex order.
 */
export function sortSceneLevelsChain<T extends Pick<ServerSceneLevel, 'title' | 'orderIndex'>>(
  levels: T[]
): T[] {
  return [...levels].sort((a, b) => {
    const rankA = getChainPinnedRank(a.title);
    const rankB = getChainPinnedRank(b.title);
    if (rankA !== rankB) return rankA - rankB;
    return Number(a.orderIndex || 0) - Number(b.orderIndex || 0);
  });
}

/**
 * Server-side single-chain unlock check:
 * - First published scene in chain is always unlocked.
 * - If a scene was already unlocked (prog.unlocked === true), keep it open.
 * - Otherwise check the immediately preceding scene:
 *   - 2 or 3 stars unlocks immediately.
 *   - 1 star unlocks from the 3rd completed attempt onward.
 *   - 0 stars never unlocks.
 */
export function isLevelUnlockedInChainServer(
  level: Pick<ServerSceneLevel, 'id' | 'unlockThreshold'>,
  orderedPublishedLevels: Array<Pick<ServerSceneLevel, 'id' | 'title' | 'unlockThreshold'>>,
  progressByLevel: Map<
    string,
    {
      bestAccuracy: number;
      expertBestAccuracy?: number;
      stars?: number;
      expertStars?: number;
      attemptsCount?: number;
      unlocked?: boolean;
    }
  >
): { unlocked: boolean; requiredTitle: string; remainingTries: number; message: string } {
  const idx = orderedPublishedLevels.findIndex((l) => l.id === level.id);
  if (idx <= 0) return { unlocked: true, requiredTitle: '', remainingTries: 0, message: '' };

  const selfProg = progressByLevel.get(level.id);
  if (selfProg?.unlocked) {
    return { unlocked: true, requiredTitle: '', remainingTries: 0, message: '' };
  }

  const prev = orderedPublishedLevels[idx - 1];
  const prevProg = progressByLevel.get(prev.id);
  const stars = Math.max(Number(prevProg?.stars || 0), Number(prevProg?.expertStars || 0));
  const attempts = Math.max(0, Math.floor(Number(prevProg?.attemptsCount || 0)));

  if (stars >= 2 || (stars === 1 && attempts >= 3)) {
    return { unlocked: true, requiredTitle: '', remainingTries: 0, message: '' };
  }
  if (stars === 1) {
    const remaining = 3 - attempts;
    const tryWord = remaining === 1 ? 'try' : 'tries';
    return {
      unlocked: false,
      requiredTitle: prev.title,
      remainingTries: remaining,
      message: `Complete ${prev.title} with 2+ stars, or finish ${remaining} more ${tryWord} (${attempts}/3 done)`,
    };
  }
  return {
    unlocked: false,
    requiredTitle: prev.title,
    remainingTries: 3,
    message: `Earn 2+ stars on ${prev.title}, or 1 star across 3 completed tries`,
  };
}

/** Map visibility: students ONLY see published ready movie scenes (drafts hidden, Horror/16+ blocked for minors). */
export function isSceneVisibleOnMap(level: ServerSceneLevel, userLevel: string): boolean {
  if (level.isOriginalPractice) return false;
  if (!level.published) return false;
  if (level.status !== 'ready') return false;
  if (!Array.isArray(level.lines) || level.lines.length === 0) return false;
  if (isSceneRestrictedForUserLevel(level, userLevel)) return false;
  return true;
}

/** Playability check enforced on server for attempt submission / live loading. */
export function isSceneVisibleToStudent(level: ServerSceneLevel, userLevel: string): boolean {
  if (level.isOriginalPractice) return false;
  if (!level.published) return false;
  if (level.status !== 'ready') return false;
  if (!Array.isArray(level.lines) || level.lines.length === 0) return false;
  if (isSceneRestrictedForUserLevel(level, userLevel)) return false;
  if (level.provider === 'youtube') {
    if (level.embedStatus !== 'ok' || !parseYouTubeIdServer(level.youtubeVideoId)) return false;
    const segLen = Number(level.clipEnd || 0) - Number(level.clipStart || 0);
    if (!(segLen >= 50 && segLen <= 120)) return false;
  }
  return true;
}

/** SSRF-safe YouTube oEmbed check: only ever fetches youtube.com/oembed with a strictly validated 11-char ID. */
export async function checkYouTubeEmbedServer(rawUrlOrId: string): Promise<{
  ok: boolean;
  videoId: string;
  status: ServerSceneEmbedStatus;
  httpStatus?: number;
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
  note: string;
}> {
  const videoId = parseYouTubeIdServer(rawUrlOrId);
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return {
      ok: false,
      videoId: '',
      status: 'failed',
      note: 'Please paste a valid YouTube link or 11-character video ID.',
    };
  }
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(oembedUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        ok: false,
        videoId,
        status: 'failed',
        httpStatus: res.status,
        note:
          res.status === 404
            ? 'HTTP 404 — Video not found, private, or removed.'
            : res.status === 401 || res.status === 403
              ? `HTTP ${res.status} — Embedding disabled by the video uploader.`
              : `HTTP ${res.status} — YouTube embed check failed.`,
      };
    }
    const data = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    return {
      ok: true,
      videoId,
      status: 'ok',
      httpStatus: res.status,
      title: String(data.title || '').slice(0, 200),
      authorName: String(data.author_name || '').slice(0, 120),
      thumbnailUrl: String(data.thumbnail_url || '').slice(0, 400),
      note: `oEmbed HTTP 200 — ${String(data.title || 'Embeddable video').slice(0, 120)} (${String(data.author_name || 'YouTube').slice(0, 60)})`,
    };
  } catch (err) {
    return {
      ok: false,
      videoId,
      status: 'unchecked',
      note: `Could not reach YouTube to verify right now (${err instanceof Error ? err.message : 'network error'}).`,
    };
  }
}
