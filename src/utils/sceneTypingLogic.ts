import type {
  SceneAttemptRecord,
  SceneLevel,
  SceneLine,
  SceneProgressCardSummary,
  SceneProgressRecord,
} from '@/src/types/sceneTyping';

export const UNLOCK_ACCURACY_THRESHOLD = 70;

export const PRAISE_WORDS = [
  'Sharp ear!',
  'Spot on!',
  'Clean catch!',
  'Smooth typing!',
  'Right on cue!',
  'Crisp listening!',
  'Nailed it!',
  'Cinema ears!',
  'Brilliant!',
  'Zero hesitation!',
] as const;

export function pickPraiseWord(combo: number, seed = 0): string {
  const idx = Math.abs(combo * 3 + seed) % PRAISE_WORDS.length;
  return PRAISE_WORDS[idx];
}

/**
 * Normalize text for fair dictation comparison:
 * - Convert curly/smart apostrophes & quotes to straight ASCII
 * - Ignore case and punctuation
 * - Collapse whitespace
 */
export function normalizeDictationText(input: string): string {
  return String(input || '')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Normalize a single word token into its typeable alphanumeric letters (keeping apostrophes optional). */
export function normalizeWordLetters(word: string): string {
  return String(word || '')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Extract a real 11-char YouTube video ID from a URL or raw ID — returns '' if invalid. */
export function parseYouTubeVideoId(input: string): string {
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

export interface BlankToken {
  wordIndex: number;
  raw: string;
  clean: string;
  isBlank: boolean;
  prefixPunct: string;
  suffixPunct: string;
}

/** Split a dialogue line into letter-box tokens with blankPercent (25% -> 100%) applied deterministically. */
export function tokenizeLineForBlanks(
  line: Pick<SceneLine, 'text' | 'blankRatio' | 'blankWordIndices' | 'lineIndex'>,
  levelBlankPercent: number
): BlankToken[] {
  const words = String(line.text || '').trim().split(/\s+/).filter(Boolean);
  const ratio = Math.min(
    1,
    Math.max(0.25, typeof line.blankRatio === 'number' ? line.blankRatio : levelBlankPercent / 100)
  );

  const blankSet = new Set<number>();
  if (Array.isArray(line.blankWordIndices) && line.blankWordIndices.length > 0) {
    for (const idx of line.blankWordIndices) {
      if (idx >= 0 && idx < words.length) blankSet.add(idx);
    }
  } else if (ratio >= 0.99) {
    words.forEach((_, idx) => blankSet.add(idx));
  } else {
    const typeableIndices = words
      .map((w, idx) => ({ idx, clean: normalizeWordLetters(w) }))
      .filter((x) => x.clean.length > 0);
    const targetCount = Math.max(1, Math.round(typeableIndices.length * ratio));
    // Prefer content words slightly (longer words first, spread deterministically)
    const ranked = [...typeableIndices].sort((a, b) => {
      const scoreA = a.clean.length + ((a.idx + line.lineIndex) % 3) * 0.4;
      const scoreB = b.clean.length + ((b.idx + line.lineIndex) % 3) * 0.4;
      return scoreB - scoreA;
    });
    for (let i = 0; i < Math.min(targetCount, ranked.length); i++) {
      blankSet.add(ranked[i].idx);
    }
  }

  return words.map((raw, wordIndex) => {
    const prefixMatch = raw.match(/^[^a-zA-Z0-9]+/);
    const suffixMatch = raw.match(/[^a-zA-Z0-9]+$/);
    const prefixPunct = prefixMatch ? prefixMatch[0] : '';
    const suffixPunct = suffixMatch && suffixMatch[0].length < raw.length ? suffixMatch[0] : '';
    const clean = normalizeWordLetters(raw);
    return {
      wordIndex,
      raw,
      clean,
      isBlank: clean.length > 0 && blankSet.has(wordIndex),
      prefixPunct,
      suffixPunct,
    };
  });
}

export function computeStars(accuracy: number, unlockThreshold = UNLOCK_ACCURACY_THRESHOLD): 0 | 1 | 2 | 3 {
  if (accuracy >= 92) return 3;
  if (accuracy >= 82) return 2;
  if (accuracy >= unlockThreshold) return 1;
  return 0;
}

export function computeCharAccuracy(totalChars: number, wrongChars: number, hintsUsed: number, skippedChars: number): number {
  const denom = Math.max(1, totalChars + skippedChars);
  const penalties = wrongChars * 0.75 + hintsUsed * 1.2 + skippedChars;
  return Math.max(0, Math.min(100, Math.round(((denom - penalties) / denom) * 100)));
}

export function getBlankPercentForDensity(
  density: 'easy' | 'normal' | 'hard' | undefined,
  fallbackPercent: number
): number {
  if (density === 'easy') return 30;
  if (density === 'normal') return 60;
  if (density === 'hard') return 90;
  return fallbackPercent;
}

/** Unlocking runs within each genre: the first level in each genre is always open. */
export function isLevelUnlocked(
  level: SceneLevel,
  allLevels: SceneLevel[],
  progressByLevel: Record<string, SceneProgressRecord | undefined>
): boolean {
  if (level.isOriginalPractice) return true;
  const genreKey = String(level.genre || '').toLowerCase();
  const sameGenre = allLevels
    .filter((l) => !l.isOriginalPractice && String(l.genre || '').toLowerCase() === genreKey)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const pos = sameGenre.findIndex((l) => l.id === level.id);
  if (pos <= 0) return true;
  const prev = sameGenre[pos - 1];
  const prevProg = progressByLevel[prev.id];
  if (!prevProg) return false;
  return prevProg.bestAccuracy >= (prev.unlockThreshold || UNLOCK_ACCURACY_THRESHOLD);
}

/** Check a typed key against the expected target letter (case-insensitive, straight/curly safe). */
export function isLetterMatch(typedChar: string, expectedChar: string): boolean {
  const a = normalizeWordLetters(typedChar);
  const b = normalizeWordLetters(expectedChar);
  return a.length === 1 && a === b;
}

function parseTimestampToSec(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 100) / 100;
  }
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
    return Math.round((parts[0] * 60 + parts[1]) * 100) / 100;
  }
  return 0;
}

/**
 * Parse SRT, WebVTT, OR YouTube "Show transcript" pasted text into timestamped SceneLine rows.
 * Never invents lines or timestamps; skips malformed cues cleanly.
 */
export function parseSrtOrVtt(content: string, levelId: string): Array<Omit<SceneLine, 'id'>> {
  const text = String(content || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^WEBVTT[^\n]*\n+/i, '')
    .trim();
  if (!text) return [];

  if (text.includes('-->')) {
    const blocks = text.split(/\n{2,}/);
    const out: Array<Omit<SceneLine, 'id'>> = [];

    for (const block of blocks) {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) continue;

      let timeLineIdx = -1;
      for (let i = 0; i < Math.min(2, lines.length); i++) {
        if (lines[i].includes('-->')) {
          timeLineIdx = i;
          break;
        }
      }
      if (timeLineIdx === -1) continue;

      const [startRaw, endRawPart] = lines[timeLineIdx].split('-->');
      const endRaw = (endRawPart || '').trim().split(/\s+/)[0];
      const startSec = parseTimestampToSec(startRaw || '');
      const endSec = parseTimestampToSec(endRaw || '');
      if (!(endSec > startSec)) continue;

      const dialogue = lines
        .slice(timeLineIdx + 1)
        .join(' ')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!dialogue) continue;

      out.push({
        levelId,
        lineIndex: out.length,
        startSec,
        endSec,
        speaker: 'Speaker',
        text: dialogue,
        translations: {},
      });
    }
    return out;
  }

  // YouTube "Show transcript" pasted text (`0:12\nHello there` or `0:12 Hello there`)
  const rows = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const tsOnlyRe = /^(\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?$/;
  const tsInlineRe = /^((\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\s+(.+)$/;
  const rawCues: Array<{ startSec: number; text: string }> = [];
  let pendingStart: number | null = null;
  let pendingText: string[] = [];

  const flush = () => {
    if (pendingStart !== null && pendingText.length > 0) {
      rawCues.push({
        startSec: pendingStart,
        text: pendingText.join(' ').replace(/\s+/g, ' ').trim(),
      });
    }
    pendingStart = null;
    pendingText = [];
  };

  for (const row of rows) {
    if (tsOnlyRe.test(row)) {
      flush();
      pendingStart = parseTimestampToSec(row);
      continue;
    }
    const inline = row.match(tsInlineRe);
    if (inline) {
      flush();
      rawCues.push({
        startSec: parseTimestampToSec(inline[1]),
        text: inline[3].replace(/\s+/g, ' ').trim(),
      });
      continue;
    }
    if (pendingStart !== null) {
      pendingText.push(row);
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
          : Math.round((cue.startSec + 3.5) * 100) / 100;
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

/** Merge short transcript fragments into crisp playable sentences (respecting sentence punctuation & max length). */
export function mergeTranscriptFragments(
  cues: Array<Omit<SceneLine, 'id'>>,
  levelId: string,
  maxWords = 14
): Array<Omit<SceneLine, 'id'>> {
  const merged: Array<Omit<SceneLine, 'id'>> = [];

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

export function extractTopMissedWords(missedWords: string[], limit = 10): string[] {
  const counts = new Map<string, number>();
  for (const w of missedWords) {
    const clean = normalizeWordLetters(w);
    if (clean.length < 2) continue;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([w]) => w);
}

/** Rule-based progress card wording built strictly from real numbers (zero fake claims). */
export function buildRuleBasedProgressCard(
  attempt: Pick<
    SceneAttemptRecord,
    'accuracy' | 'maxCombo' | 'hintsUsed' | 'skippedCount' | 'wrongChars' | 'totalChars' | 'missedWords'
  >,
  lastFive: SceneAttemptRecord[]
): SceneProgressCardSummary {
  const prevAvg =
    lastFive.length > 0
      ? Math.round(lastFive.reduce((s, a) => s + a.accuracy, 0) / lastFive.length)
      : null;
  const delta = prevAvg !== null ? attempt.accuracy - prevAvg : null;
  const topMissed = extractTopMissedWords(attempt.missedWords, 3);

  const headline =
    attempt.accuracy >= 92
      ? 'Top-tier listening round'
      : attempt.accuracy >= 82
        ? 'Strong rhythm and recall'
        : attempt.accuracy >= UNLOCK_ACCURACY_THRESHOLD
          ? 'Level cleared — next ticket unlocked'
          : 'Solid warm-up — run it once more';

  const compliment =
    delta !== null && delta > 0
      ? `You scored ${attempt.accuracy}% (+${delta} points above your last ${lastFive.length} average of ${prevAvg}%) with a best combo of ${attempt.maxCombo}.`
      : `You reached ${attempt.accuracy}% accuracy across ${attempt.totalChars} letters with a best combo of ${attempt.maxCombo}.`;

  const weakness =
    topMissed.length > 0
      ? `Tricky words this round: ${topMissed.join(', ')} (${attempt.wrongChars} wrong key${attempt.wrongChars === 1 ? '' : 's'}, ${attempt.hintsUsed} hint${attempt.hintsUsed === 1 ? '' : 's'}).`
      : attempt.skippedCount > 0
        ? `You skipped ${attempt.skippedCount} line${attempt.skippedCount === 1 ? '' : 's'}, which held back your score.`
        : `You made ${attempt.wrongChars} wrong key${attempt.wrongChars === 1 ? '' : 's'} and used ${attempt.hintsUsed} hint${attempt.hintsUsed === 1 ? '' : 's'}.`;

  const tip =
    topMissed.length > 0
      ? `Use Shift+Tab to replay lines at 0.75× speed, then launch the 30-second drill on: ${topMissed.join(', ')}.`
      : attempt.hintsUsed >= 2
        ? 'Try tapping Tab to replay the phrase twice before pressing Ctrl+H for a letter hint.'
        : 'Step up to the next blank percentage to train full-sentence listening under real speed.';

  return {
    headline,
    compliment,
    weakness,
    tip,
    source: 'rule-based',
  };
}

export function validateSceneLevel(level: SceneLevel): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (!level.title.trim()) issues.push('Missing level title.');
  if (level.provider === 'youtube') {
    if (!parseYouTubeVideoId(level.youtubeVideoId)) {
      issues.push('No valid 11-character YouTube video ID attached yet.');
    }
    if (level.embedStatus !== 'ok') {
      issues.push(
        level.embedStatus === 'failed'
          ? `YouTube embed check failed (${level.embedNote || 'replace link'}).`
          : 'Run the embed check before publishing this scene.'
      );
    }
  }
  if (level.provider === 'html5' && !/^https?:\/\/|^\/assets\//i.test(level.videoUrl.trim())) {
    issues.push('No valid self-hosted video URL attached yet.');
  }
  if (!level.isOriginalPractice && level.provider !== 'speech') {
    const segLen = Number(level.clipEnd || 0) - Number(level.clipStart || 0);
    if (!(segLen >= 50 && segLen <= 120)) {
      issues.push(`Clip segment must be 50–120 seconds (currently ${Math.max(0, Math.round(segLen))}s).`);
    }
  }
  if (!Array.isArray(level.lines) || level.lines.length === 0) {
    issues.push('No dialogue lines added yet. Import an SRT/VTT file or add lines manually.');
  } else {
    let prevEnd = -1;
    level.lines.forEach((line, idx) => {
      if (!line.text.trim()) issues.push(`Line ${idx + 1} is empty.`);
      if (level.provider !== 'speech') {
        if (!(line.endSec > line.startSec)) {
          issues.push(`Line ${idx + 1} has invalid timestamps (${line.startSec}s → ${line.endSec}s).`);
        }
        if (idx > 0 && line.startSec + 0.05 < prevEnd) {
          issues.push(`Line ${idx + 1} overlaps the previous line timestamp.`);
        }
        prevEnd = Math.max(prevEnd, line.endSec);
      }
    });
  }
  return { ok: issues.length === 0, issues };
}
