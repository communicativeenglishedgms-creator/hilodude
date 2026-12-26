import { useMemo } from 'react';

export type CinemaMode = 'watch' | 'type_along' | 'fill_gap' | 'speak' | 'challenge';

export const CINEMA_MODE_OPTIONS: Array<{
  id: CinemaMode;
  label: string;
  shortDesc: string;
  apiMode: 'easy' | 'expert';
}> = [
  { id: 'watch', label: 'Watch first', shortDesc: 'Full clip with subtitles', apiMode: 'easy' },
  { id: 'type_along', label: 'Type along', shortDesc: 'Full line lights up', apiMode: 'easy' },
  { id: 'fill_gap', label: 'Fill the gap', shortDesc: 'Type missing words', apiMode: 'easy' },
  { id: 'speak', label: 'Speak the line', shortDesc: 'Read aloud with mic', apiMode: 'easy' },
  { id: 'challenge', label: 'Challenge', shortDesc: 'No hints · +40% XP', apiMode: 'expert' },
];

export function cinemaModeToApiMode(m: CinemaMode): 'easy' | 'expert' {
  return m === 'challenge' ? 'expert' : 'easy';
}

const SAVED_WORDS_KEY = 'hilodude_saved_cinema_words_v1';

export interface SavedCinemaWord {
  word: string;
  meaning: string;
  tamil: string;
  sceneTitle: string;
  savedAt: string;
}

export function loadSavedCinemaWords(): SavedCinemaWord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_WORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCinemaWord(entry: SavedCinemaWord): SavedCinemaWord[] {
  const existing = loadSavedCinemaWords();
  const key = entry.word.trim().toLowerCase();
  if (!key) return existing;
  const next = [entry, ...existing.filter((w) => w.word.toLowerCase() !== key)].slice(0, 120);
  try {
    window.localStorage.setItem(SAVED_WORDS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

/** Compact built-in everyday vocabulary help (zero AI calls). */
const COMMON_WORD_HELP: Record<string, { meaning: string; ta: string }> = {
  hello: { meaning: 'A friendly greeting.', ta: 'வணக்கம்' },
  friend: { meaning: 'Someone you like and trust.', ta: 'நண்பர்' },
  friends: { meaning: 'People you like and trust.', ta: 'நண்பர்கள்' },
  sorry: { meaning: 'Said to apologize or show care.', ta: 'மன்னிக்கவும்' },
  please: { meaning: 'Used to ask politely.', ta: 'தயவுசெய்து' },
  thank: { meaning: 'Show gratitude to someone.', ta: 'நன்றி சொல்' },
  thanks: { meaning: 'Kind words for gratitude.', ta: 'நன்றி' },
  always: { meaning: 'At all times; forever.', ta: 'எப்போதும்' },
  never: { meaning: 'At no time; not ever.', ta: 'ஒருபோதும் இல்லை' },
  brave: { meaning: 'Not afraid to face hard things.', ta: 'தைரியமான' },
  believe: { meaning: 'Feel sure something is true.', ta: 'நம்பு' },
  dream: { meaning: 'A hope or goal for the future.', ta: 'கனவு' },
  home: { meaning: 'The place where you live safely.', ta: 'வீடு' },
  family: { meaning: 'The people who love and raise you.', ta: 'குடும்பம்' },
  promise: { meaning: 'Saying you will truly do something.', ta: 'வாக்குறுதி' },
  remember: { meaning: 'Keep something in your mind.', ta: 'நினைவில் கொள்' },
  forget: { meaning: 'Stop remembering something.', ta: 'மறந்துவிடு' },
  listen: { meaning: 'Pay attention with your ears.', ta: 'கவனித்து கேள்' },
  look: { meaning: 'Turn your eyes to see something.', ta: 'பார்' },
  wait: { meaning: 'Stay until something happens.', ta: 'காத்திரு' },
  come: { meaning: 'Move closer to this place.', ta: 'வா' },
  leave: { meaning: 'Go away from a place.', ta: 'புறப்படு' },
  stay: { meaning: 'Remain in the same place.', ta: 'தங்கு' },
  help: { meaning: 'Make something easier for someone.', ta: 'உதவி' },
  together: { meaning: 'With each other; as a team.', ta: 'சேர்ந்து' },
  alone: { meaning: 'Without anyone else nearby.', ta: 'தனியாக' },
  afraid: { meaning: 'Feeling fear or worry.', ta: 'பயமாக' },
  scared: { meaning: 'Feeling sudden fear.', ta: 'பயந்த' },
  happy: { meaning: 'Feeling joy and gladness.', ta: 'மகிழ்ச்சி' },
  proud: { meaning: 'Feeling good about something done well.', ta: 'பெருமை' },
  strong: { meaning: 'Having great power or courage.', ta: 'வலிமையான' },
  ready: { meaning: 'Prepared to start now.', ta: 'தயார்' },
  secret: { meaning: 'Something kept hidden from others.', ta: 'ரகசியம்' },
  truth: { meaning: 'What really happened; real facts.', ta: 'உண்மை' },
  world: { meaning: 'The Earth and everyone in it.', ta: 'உலகம்' },
  story: { meaning: 'An account of events or adventure.', ta: 'கதை' },
  magic: { meaning: 'Wonderful power beyond normal life.', ta: 'மாயாஜாலம்' },
  smile: { meaning: 'A happy curve on your face.', ta: 'புன்னகை' },
  voice: { meaning: 'The sound when you speak or sing.', ta: 'குரல்' },
  heart: { meaning: 'The center of feelings and love.', ta: 'இதயம்' },
  time: { meaning: 'Moments, hours, and days passing.', ta: 'நேரம்' },
  today: { meaning: 'This present day.', ta: 'இன்று' },
  tomorrow: { meaning: 'The day after today.', ta: 'நாளை' },
  morning: { meaning: 'Early part of the day.', ta: 'காலை' },
  night: { meaning: 'Dark time after sunset.', ta: 'இரவு' },
  school: { meaning: 'A place where students learn.', ta: 'பள்ளி' },
  teacher: { meaning: 'A person who helps you learn.', ta: 'ஆசிரியர்' },
  student: { meaning: 'A person who is studying.', ta: 'மாணவர்' },
  question: { meaning: 'Something you ask to know more.', ta: 'கேள்வி' },
  answer: { meaning: 'A reply to a question.', ta: 'பதில்' },
  chance: { meaning: 'An opportunity to try.', ta: 'வாய்ப்பு' },
  plan: { meaning: 'A clear idea of what to do.', ta: 'திட்டம்' },
  careful: { meaning: 'Paying close attention to stay safe.', ta: 'கவனமாக' },
  quiet: { meaning: 'Making very little sound.', ta: 'அமைதியான' },
  quick: { meaning: 'Moving or happening fast.', ta: 'வேகமான' },
  fast: { meaning: 'With great speed.', ta: 'வேகம்' },
  slow: { meaning: 'Taking more time; not fast.', ta: 'மெதுவாக' },
  find: { meaning: 'Discover something that was lost.', ta: 'கண்டுபிடி' },
  know: { meaning: 'Have information in your mind.', ta: 'தெரியும்' },
  think: { meaning: 'Use your mind to form ideas.', ta: 'யோசி' },
  want: { meaning: 'Wish to have or do something.', ta: 'வேண்டும்' },
  need: { meaning: 'Must have because it is important.', ta: 'தேவை' },
  love: { meaning: 'Deep warmth and care for someone.', ta: 'அன்பு' },
  like: { meaning: 'Enjoy or feel happy about.', ta: 'பிடிக்கும்' },
  change: { meaning: 'Become or make different.', ta: 'மாற்றம்' },
  start: { meaning: 'Begin doing something.', ta: 'தொடங்கு' },
  finish: { meaning: 'Reach the end of something.', ta: 'முடி' },
  open: { meaning: 'Not closed; allow inside.', ta: 'திற' },
  close: { meaning: 'Shut something or come near.', ta: 'மூடு' },
  walk: { meaning: 'Move forward step by step.', ta: 'நட' },
  stop: { meaning: 'End moving or speaking.', ta: 'நிறுத்து' },
  watch: { meaning: 'Look closely at something moving.', ta: 'பார்' },
  play: { meaning: 'Have fun or act in a game/scene.', ta: 'விளையாடு' },
  work: { meaning: 'Do a job or put in effort.', ta: 'வேலை' },
  learn: { meaning: 'Gain new skill or knowledge.', ta: 'கற்றுக்கொள்' },
  speak: { meaning: 'Say words with your voice.', ta: 'பேசு' },
  write: { meaning: 'Put words onto paper or screen.', ta: 'எழுது' },
  read: { meaning: 'Look at words and understand them.', ta: 'படி' },
};

export function lookupCinemaWord(
  rawWord: string,
  lineTamil?: string
): { word: string; meaning: string; tamil: string } {
  const clean = rawWord.replace(/[^a-zA-Z0-9'-]/g, '').trim();
  const key = clean.toLowerCase().replace(/^'+|'+$/g, '');
  const found = COMMON_WORD_HELP[key];
  if (found) {
    return { word: clean, meaning: found.meaning, tamil: found.ta };
  }
  const fallbackMeaning =
    clean.length <= 3
      ? 'A short linking word used in this line.'
      : 'Listen to how the actor says this word in the sentence.';
  return {
    word: clean,
    meaning: fallbackMeaning,
    tamil: lineTamil ? `வரி: ${lineTamil}` : 'அந்த வரியைக் கேட்டுப் புரிந்து கொள்ளுங்கள்',
  };
}

function getWorldKeyFromGenre(genre: string): string {
  const g = String(genre || '').trim().toLowerCase();
  if (g.includes('horror')) return 'horror';
  if (g.includes('crime') || g.includes('thriller') || g.includes('mystery')) return 'crime thriller';
  if (g.includes('student') || g.includes('inspir')) return 'students';
  if (g.includes('family')) return 'family';
  return 'animation';
}

interface CinemaTicketPosterProps {
  title: string;
  genre: string;
  seed?: number;
  className?: string;
}

/** Pure layered-SVG movie ticket poster — zero external artwork files required. */
export function CinemaTicketPoster({ title, genre, seed = 1, className = '' }: CinemaTicketPosterProps) {
  const worldKey = useMemo(() => getWorldKeyFromGenre(genre), [genre]);
  const gradId = useMemo(
    () => `poster-grad-${worldKey.replace(/\s+/g, '-')}-${Math.abs(seed)}`,
    [worldKey, seed]
  );

  const initials = useMemo(
    () =>
      title
        .replace(/[^a-zA-Z0-9 ]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join(''),
    [title]
  );

  if (worldKey === 'animation') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="65%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <circle cx="188" cy="40" r="24" fill="#FEF08A" opacity="0.92" />
        <ellipse cx="64" cy="42" rx="34" ry="12" fill="#FFFFFF" opacity="0.9" />
        <ellipse cx="86" cy="36" rx="20" ry="13" fill="#FFFFFF" opacity="0.92" />
        <ellipse cx="144" cy="60" rx="28" ry="10" fill="#FFFFFF" opacity="0.7" />
        <path d="M0 120 Q60 88 122 114 Q182 90 240 116 L240 150 L0 150 Z" fill="#0284C7" />
        <path d="M0 132 Q76 112 152 134 Q202 122 240 132 L240 150 L0 150 Z" fill="#0369A1" />
        <polygon points="48,118 60,92 72,118" fill="#F59E0B" />
        <polygon points="168,116 178,94 188,116" fill="#2DD4BF" />
        <text x="16" y="138" fontSize="14" fontWeight="800" fill="#F8FAFC" opacity="0.9" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  if (worldKey === 'family') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <circle cx="176" cy="50" r="30" fill="#FFF7ED" opacity="0.72" />
        <path d="M0 120 Q90 96 168 118 Q210 112 240 122 L240 150 L0 150 Z" fill="#B45309" />
        <path d="M78 106 L120 74 L162 106 Z" fill="#9A3412" />
        <rect x="92" y="104" width="56" height="36" rx="4" fill="#FED7AA" />
        <rect x="112" y="116" width="16" height="24" rx="2" fill="#7C2D12" />
        <rect x="98" y="112" width="10" height="10" rx="1" fill="#FEF08A" />
        <rect x="132" y="112" width="10" height="10" rx="1" fill="#FEF08A" />
        <circle cx="48" cy="108" r="18" fill="#65A30D" />
        <rect x="44" y="122" width="8" height="20" rx="2" fill="#78350F" />
        <text x="16" y="30" fontSize="14" fontWeight="800" fill="#7C2D12" opacity="0.75" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  if (worldKey === 'students') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#D9F99D" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <circle cx="190" cy="36" r="22" fill="#FEF9C3" opacity="0.8" />
        <rect x="28" y="96" width="66" height="14" rx="3" fill="#065F46" transform="rotate(-7 28 96)" />
        <rect x="34" y="110" width="66" height="14" rx="3" fill="#047857" transform="rotate(3 34 110)" />
        <rect x="140" y="64" width="68" height="58" rx="6" fill="#064E3B" opacity="0.88" />
        <line x1="152" y1="80" x2="196" y2="80" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        <line x1="152" y1="94" x2="188" y2="94" stroke="#6EE7B7" strokeWidth="3" strokeLinecap="round" />
        <line x1="152" y1="108" x2="178" y2="108" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
        <text x="16" y="30" fontSize="14" fontWeight="800" fill="#ECFDF5" opacity="0.9" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  if (worldKey === 'crime thriller') {
    return (
      <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="60%" stopColor="#312E81" />
            <stop offset="100%" stopColor="#4338CA" />
          </linearGradient>
        </defs>
        <rect width="240" height="150" fill={`url(#${gradId})`} />
        <polygon points="185,0 240,0 165,150 96,150" fill="#6366F1" opacity="0.18" />
        <rect x="18" y="62" width="32" height="88" fill="#0F172A" />
        <rect x="54" y="42" width="28" height="108" fill="#1E293B" />
        <rect x="158" y="48" width="36" height="102" fill="#0F172A" />
        <rect x="198" y="72" width="30" height="78" fill="#1E293B" />
        <rect x="62" y="56" width="5" height="6" fill="#FDE047" />
        <rect x="72" y="72" width="5" height="6" fill="#FDE047" />
        <rect x="168" y="66" width="6" height="6" fill="#FDE047" />
        <rect x="180" y="90" width="6" height="6" fill="#FDE047" />
        <circle cx="116" cy="64" r="18" fill="none" stroke="#A5B4FC" strokeWidth="3.5" opacity="0.7" />
        <text x="16" y="30" fontSize="14" fontWeight="800" fill="#E0E7FF" opacity="0.85" fontFamily="system-ui, sans-serif">
          {initials}
        </text>
      </svg>
    );
  }

  // Horror
  return (
    <svg viewBox="0 0 240 150" className={className} role="img" aria-label={`${title} poster`}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F1230" />
          <stop offset="60%" stopColor="#4C0519" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <rect width="240" height="150" fill={`url(#${gradId})`} />
      <circle cx="176" cy="46" r="24" fill="#FECDD3" opacity="0.85" />
      <circle cx="186" cy="40" r="22" fill="#320922" />
      <path d="M16 150 L36 86 L56 150 Z" fill="#180714" />
      <path d="M46 150 L74 68 L102 150 Z" fill="#0F040C" />
      <path d="M162 150 L188 84 L214 150 Z" fill="#180714" />
      <ellipse cx="120" cy="138" rx="130" ry="20" fill="#FDA4AF" opacity="0.16" />
      <text x="16" y="30" fontSize="14" fontWeight="800" fill="#FFE4E6" opacity="0.85" fontFamily="system-ui, sans-serif">
        {initials}
      </text>
    </svg>
  );
}
