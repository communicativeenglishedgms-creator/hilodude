import React from 'react';

export type GrammarVisualKind =
  | 'nouns'
  | 'pronouns'
  | 'verbs'
  | 'adjectives'
  | 'adverbs'
  | 'svo'
  | 'beverbs'
  | 'articles'
  | 'questions'
  | 'tenses'
  | 'sva'
  | 'prepositions'
  | 'since-for'
  | 'much-many'
  | 'speaking-intro'
  | 'polite'
  | 'linkers'
  | 'pauses'
  | 'fix'
  | 'generic';

export function resolveGrammarVisual(key?: string): GrammarVisualKind {
  if (!key) return 'generic';
  const k = key.toLowerCase();
  if (k.includes('noun')) return 'nouns';
  if (k.includes('pronoun')) return 'pronouns';
  if (k.includes('beverb') || k.includes('be-verb')) return 'beverbs';
  if (k.includes('adverb')) return 'adverbs';
  if (k.includes('verb')) return 'verbs';
  if (k.includes('adj')) return 'adjectives';
  if (k.includes('svo') || k.includes('order')) return 'svo';
  if (k.includes('article') || k.includes('art')) return 'articles';
  if (k.includes('question')) return 'questions';
  if (k.includes('tense') || k.includes('present') || k.includes('past') || k.includes('future')) return 'tenses';
  if (k.includes('sva') || k.includes('subject-verb') || k.includes('subject')) return 'sva';
  if (k.includes('prep')) return 'prepositions';
  if (k.includes('since') || k.includes('for')) return 'since-for';
  if (k.includes('much') || k.includes('many')) return 'much-many';
  if (k.includes('intro')) return 'speaking-intro';
  if (k.includes('polite')) return 'polite';
  if (k.includes('link') || k.includes('conj')) return 'linkers';
  if (k.includes('pause') || k.includes('filler')) return 'pauses';
  if (k.includes('revert') || k.includes('passout') || k.includes('years') || k.includes('word choice') || k.includes('ind-')) return 'fix';
  return 'generic';
}

interface GrammarSceneArtProps {
  visual: GrammarVisualKind;
  compact?: boolean;
  tensePosition?: 'past' | 'now' | 'future' | 'past-to-now' | 'continuous';
}

export const GrammarSceneArt: React.FC<GrammarSceneArtProps> = ({
  visual,
  compact = false,
  tensePosition = 'now',
}) => {
  const heightCls = compact ? 'h-24' : 'h-28 sm:h-32';

  return (
    <div
      className={`w-full max-w-md mx-auto flex items-center justify-center rounded-2xl bg-white/80 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/70 px-3 py-1.5 shadow-sm overflow-hidden ${heightCls}`}
      aria-hidden="true"
    >
      {visual === 'nouns' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Dog (Animal) */}
          <g className="gram-bob">
            <rect x="24" y="42" width="40" height="24" rx="10" fill="#F59E0B" />
            <circle cx="64" cy="38" r="13" fill="#F59E0B" />
            <ellipse cx="70" cy="33" rx="4" ry="8" fill="#B45309" />
            <circle cx="67" cy="36" r="2" fill="#0F172A" />
            <circle cx="75" cy="40" r="2.2" fill="#0F172A" />
            <line x1="25" y1="45" x2="12" y2="34" stroke="#B45309" strokeWidth="5" strokeLinecap="round" className="gram-wag" />
            <rect x="28" y="64" width="6" height="10" rx="3" fill="#B45309" />
            <rect x="52" y="64" width="6" height="10" rx="3" fill="#B45309" />
            <rect x="22" y="77" width="48" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="46" y="88" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E3A8A">DOG</text>
          </g>
          {/* School (Place) */}
          <g transform="translate(112, 6)" className="gram-bob" style={{ animationDelay: '0.4s' }}>
            <polygon points="34,8 8,28 60,28" fill="#EF4444" />
            <rect x="12" y="28" width="44" height="32" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <rect x="28" y="42" width="12" height="18" rx="2" fill="#92400E" />
            <rect x="17" y="34" width="8" height="8" rx="1" fill="#60A5FA" />
            <rect x="43" y="34" width="8" height="8" rx="1" fill="#60A5FA" />
            <line x1="34" y1="8" x2="34" y2="0" stroke="#475569" strokeWidth="2" />
            <polygon points="34,0 48,4 34,8" fill="#2563EB" />
            <rect x="4" y="71" width="60" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="34" y="82" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E3A8A">SCHOOL</text>
          </g>
          {/* Book (Thing) */}
          <g transform="translate(198, 16)" className="gram-bob" style={{ animationDelay: '0.8s' }}>
            <rect x="6" y="10" width="22" height="34" rx="3" fill="#6366F1" />
            <rect x="28" y="10" width="22" height="34" rx="3" fill="#818CF8" />
            <line x1="28" y1="10" x2="28" y2="44" stroke="#EEF2FF" strokeWidth="2.5" />
            <line x1="12" y1="20" x2="23" y2="20" stroke="#EEF2FF" strokeWidth="2" />
            <line x1="12" y1="28" x2="23" y2="28" stroke="#EEF2FF" strokeWidth="2" />
            <line x1="33" y1="20" x2="44" y2="20" stroke="#EEF2FF" strokeWidth="2" />
            <rect x="4" y="61" width="48" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="28" y="72" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E3A8A">BOOK</text>
          </g>
          {/* Idea (Lightbulb) */}
          <g transform="translate(262, 10)" className="gram-spark">
            <circle cx="24" cy="24" r="14" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
            <rect x="18" y="37" width="12" height="9" rx="3" fill="#94A3B8" />
            <rect x="0" y="67" width="48" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="24" y="78" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E3A8A">IDEA</text>
          </g>
        </svg>
      )}

      {visual === 'pronouns' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Girl -> SHE */}
          <g transform="translate(26, 8)">
            <circle cx="28" cy="22" r="14" fill="#FDBA74" />
            <path d="M14 20 Q28 2 42 20" fill="#1E293B" />
            <circle cx="23" cy="21" r="2" fill="#0F172A" />
            <circle cx="33" cy="21" r="2" fill="#0F172A" />
            <path d="M23 27 Q28 31 33 27" stroke="#0F172A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <polygon points="14,56 28,36 42,56" fill="#EC4899" />
            <g className="gram-swap">
              <rect x="2" y="64" width="52" height="18" rx="9" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.5" />
              <text x="28" y="76" textAnchor="middle" fontSize="10" fontWeight="800" fill="#991B1B">Meera</text>
            </g>
            <g className="gram-swap-alt">
              <rect x="2" y="64" width="52" height="18" rx="9" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
              <text x="28" y="76" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4C1D95">SHE</text>
            </g>
          </g>
          {/* Boy -> HE */}
          <g transform="translate(106, 8)">
            <circle cx="28" cy="22" r="14" fill="#FCD34D" />
            <path d="M14 18 Q28 4 42 18" fill="#334155" />
            <circle cx="23" cy="21" r="2" fill="#0F172A" />
            <circle cx="33" cy="21" r="2" fill="#0F172A" />
            <path d="M23 27 Q28 31 33 27" stroke="#0F172A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <rect x="16" y="36" width="24" height="20" rx="6" fill="#3B82F6" />
            <g className="gram-swap">
              <rect x="2" y="64" width="52" height="18" rx="9" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.5" />
              <text x="28" y="76" textAnchor="middle" fontSize="10" fontWeight="800" fill="#991B1B">Arun</text>
            </g>
            <g className="gram-swap-alt">
              <rect x="2" y="64" width="52" height="18" rx="9" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
              <text x="28" y="76" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4C1D95">HE</text>
            </g>
          </g>
          {/* Ball -> IT */}
          <g transform="translate(182, 8)">
            <circle cx="28" cy="34" r="16" fill="#10B981" className="gram-pulse" />
            <path d="M12 34 Q28 24 44 34" stroke="#ECFDF5" strokeWidth="2.5" fill="none" />
            <g className="gram-swap">
              <rect x="2" y="64" width="52" height="18" rx="9" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.5" />
              <text x="28" y="76" textAnchor="middle" fontSize="10" fontWeight="800" fill="#991B1B">Ball</text>
            </g>
            <g className="gram-swap-alt">
              <rect x="2" y="64" width="52" height="18" rx="9" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
              <text x="28" y="76" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4C1D95">IT</text>
            </g>
          </g>
          {/* Group -> THEY */}
          <g transform="translate(248, 8)">
            <circle cx="18" cy="24" r="10" fill="#FDBA74" />
            <circle cx="38" cy="24" r="10" fill="#FDE68A" />
            <rect x="10" y="34" width="16" height="20" rx="5" fill="#0EA5E9" />
            <rect x="30" y="34" width="16" height="20" rx="5" fill="#8B5CF6" />
            <g className="gram-swap">
              <rect x="-2" y="64" width="60" height="18" rx="9" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.5" />
              <text x="28" y="76" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#991B1B">Friends</text>
            </g>
            <g className="gram-swap-alt">
              <rect x="-2" y="64" width="60" height="18" rx="9" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
              <text x="28" y="76" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4C1D95">THEY</text>
            </g>
          </g>
        </svg>
      )}

      {visual === 'verbs' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Track */}
          <line x1="20" y1="74" x2="300" y2="74" stroke="#CBD5E1" strokeWidth="3" strokeDasharray="8 6" />
          {/* Running action kid */}
          <g transform="translate(80, 12)" className="gram-run">
            <line x1="-18" y1="26" x2="-4" y2="26" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-22" y1="36" x2="-6" y2="36" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
            <circle cx="14" cy="14" r="10" fill="#FDBA74" />
            <circle cx="17" cy="13" r="1.8" fill="#0F172A" />
            <path d="M12 24 L20 42" stroke="#16A34A" strokeWidth="7" strokeLinecap="round" />
            <path d="M12 28 L2 36 M15 28 L27 24" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M20 42 L8 58 M20 42 L32 54" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
            <rect x="-4" y="64" width="46" height="15" rx="7" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
            <text x="19" y="75" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532D">RUN!</text>
          </g>
          {/* Jumping action kid */}
          <g transform="translate(220, 8)" className="gram-bob">
            <circle cx="18" cy="14" r="10" fill="#FCD34D" />
            <circle cx="21" cy="13" r="1.8" fill="#0F172A" />
            <path d="M18 24 L18 42" stroke="#7C3AED" strokeWidth="7" strokeLinecap="round" />
            <path d="M18 28 L6 16 M18 28 L30 16" stroke="#6D28D9" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M18 42 L8 55 M18 42 L28 55" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
            <rect x="-8" y="66" width="52" height="15" rx="7" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
            <text x="18" y="77" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532D">JUMP!</text>
          </g>
        </svg>
      )}

      {visual === 'adjectives' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Big bright balloon */}
          <g transform="translate(52, 6)" className="gram-pulse">
            <ellipse cx="32" cy="30" rx="22" ry="26" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            <ellipse cx="24" cy="20" rx="5" ry="9" fill="#FEF3C7" opacity="0.6" />
            <line x1="32" y1="56" x2="32" y2="70" stroke="#94A3B8" strokeWidth="2" />
            <rect x="6" y="69" width="52" height="16" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
            <text x="32" y="80" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#78350F">BIG</text>
          </g>
          {/* Small blue marble */}
          <g transform="translate(140, 26)" className="gram-bob">
            <circle cx="24" cy="24" r="12" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2" />
            <circle cx="20" cy="20" r="3.5" fill="#DBEAFE" opacity="0.7" />
            <rect x="-6" y="49" width="60" height="16" rx="8" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="24" y="60" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1E3A8A">TINY</text>
          </g>
          {/* Shiny star */}
          <g transform="translate(226, 8)" className="gram-spark">
            <polygon points="34,4 42,22 62,24 47,37 51,56 34,46 17,56 21,37 6,24 26,22" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <rect x="2" y="67" width="64" height="16" rx="8" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1.5" />
            <text x="34" y="78" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#713F12">BRIGHT</text>
          </g>
        </svg>
      )}

      {visual === 'adverbs' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Fast rocket -> QUICKLY */}
          <line x1="20" y1="30" x2="300" y2="30" stroke="#F9A8D4" strokeWidth="2" strokeDasharray="6 5" />
          <g transform="translate(130, 14)" className="gram-fast">
            <polygon points="0,8 28,16 0,24 6,16" fill="#EC4899" />
            <rect x="-12" y="12" width="12" height="8" rx="4" fill="#FDE047" />
          </g>
          <rect x="18" y="8" width="68" height="16" rx="8" fill="#FCE7F3" stroke="#DB2777" strokeWidth="1.5" />
          <text x="52" y="19" textAnchor="middle" fontSize="9" fontWeight="900" fill="#831843">QUICKLY</text>

          {/* Slow turtle -> SLOWLY */}
          <line x1="20" y1="74" x2="300" y2="74" stroke="#86EFAC" strokeWidth="2" strokeDasharray="6 5" />
          <g transform="translate(128, 52)" className="gram-slow">
            <path d="M0 18 A18 14 0 0 1 36 18 Z" fill="#16A34A" />
            <circle cx="40" cy="14" r="6" fill="#4ADE80" />
            <circle cx="42" cy="12" r="1.3" fill="#0F172A" />
            <rect x="6" y="18" width="7" height="6" rx="3" fill="#4ADE80" />
            <rect x="24" y="18" width="7" height="6" rx="3" fill="#4ADE80" />
          </g>
          <rect x="18" y="52" width="68" height="16" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
          <text x="52" y="63" textAnchor="middle" fontSize="9" fontWeight="900" fill="#14532D">SLOWLY</text>
        </svg>
      )}

      {(visual === 'svo' || visual === 'linkers') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Train track */}
          <line x1="16" y1="72" x2="304" y2="72" stroke="#64748B" strokeWidth="3" />
          <g className="gram-bob">
            <rect x="22" y="28" width="76" height="36" rx="10" fill="#2563EB" />
            <text x="60" y="45" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">
              {visual === 'svo' ? 'SUBJECT' : 'IDEA 1'}
            </text>
            <text x="60" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#DBEAFE">
              {visual === 'svo' ? 'Ravi' : 'I studied'}
            </text>
            <circle cx="38" cy="68" r="6" fill="#0F172A" />
            <circle cx="82" cy="68" r="6" fill="#0F172A" />
          </g>
          {/* Connector */}
          <rect x="98" y="43" width="22" height="6" rx="3" fill="#EA580C" />
          <g className="gram-bob" style={{ animationDelay: '0.25s' }}>
            <rect x="120" y="28" width="80" height="36" rx="10" fill={visual === 'svo' ? '#16A34A' : '#EA580C'} />
            <text x="160" y="45" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">
              {visual === 'svo' ? 'VERB' : 'AND / BUT'}
            </text>
            <text x="160" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FEF3C7">
              {visual === 'svo' ? 'reads' : 'BECAUSE'}
            </text>
            <circle cx="136" cy="68" r="6" fill="#0F172A" />
            <circle cx="184" cy="68" r="6" fill="#0F172A" />
          </g>
          <rect x="200" y="43" width="22" height="6" rx="3" fill="#EA580C" />
          <g className="gram-bob" style={{ animationDelay: '0.5s' }}>
            <rect x="222" y="28" width="76" height="36" rx="10" fill="#7C3AED" />
            <text x="260" y="45" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">
              {visual === 'svo' ? 'OBJECT' : 'IDEA 2'}
            </text>
            <text x="260" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#EDE9FE">
              {visual === 'svo' ? 'books' : 'I smiled'}
            </text>
            <circle cx="238" cy="68" r="6" fill="#0F172A" />
            <circle cx="282" cy="68" r="6" fill="#0F172A" />
          </g>
        </svg>
      )}

      {visual === 'beverbs' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {[
            { left: 'I', right: 'AM', color: '#4F46E5', x: 18 },
            { left: 'HE / SHE / IT', right: 'IS', color: '#0D9488', x: 112 },
            { left: 'YOU / WE / THEY', right: 'ARE', color: '#D97706', x: 206 },
          ].map((b, i) => (
            <g key={b.right} transform={`translate(${b.x}, 16)`} className="gram-bob" style={{ animationDelay: `${i * 0.28}s` }}>
              <rect x="0" y="0" width="96" height="28" rx="10" fill="#F1F5F9" stroke={b.color} strokeWidth="2" />
              <text x="48" y="18" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F172A">{b.left}</text>
              <line x1="48" y1="28" x2="48" y2="39" stroke={b.color} strokeWidth="3" />
              <rect x="20" y="38" width="56" height="24" rx="12" fill={b.color} />
              <text x="48" y="54" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">{b.right}</text>
            </g>
          ))}
        </svg>
      )}

      {visual === 'articles' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* A book */}
          <g transform="translate(20, 12)" className="gram-bob">
            <rect x="18" y="6" width="38" height="38" rx="6" fill="#60A5FA" />
            <text x="37" y="30" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">B</text>
            <rect x="0" y="52" width="74" height="19" rx="9" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2" />
            <text x="37" y="65" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#312E81">A book</text>
          </g>
          {/* AN apple (glow vowel) */}
          <g transform="translate(122, 8)" className="gram-pulse">
            <circle cx="38" cy="30" r="21" fill="#EF4444" />
            <path d="M38 9 Q44 2 48 8" stroke="#16A34A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <text x="38" y="35" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">A</text>
            <rect x="0" y="56" width="76" height="19" rx="9" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2" />
            <text x="38" y="69" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#991B1B">AN apple</text>
          </g>
          {/* THE sun */}
          <g transform="translate(226, 12)" className="gram-spark">
            <circle cx="37" cy="26" r="17" fill="#FACC15" stroke="#EA580C" strokeWidth="2" />
            <rect x="0" y="52" width="74" height="19" rx="9" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <text x="37" y="65" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">THE sun</text>
          </g>
        </svg>
      )}

      {visual === 'questions' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(24, 18)" className="gram-bob">
            <rect x="0" y="10" width="72" height="38" rx="12" fill="#0D9488" />
            <text x="36" y="34" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FFFFFF">DO / DID</text>
          </g>
          <text x="114" y="52" textAnchor="middle" fontSize="22" fontWeight="900" fill="#0D9488">→</text>
          <g transform="translate(132, 24)">
            <rect x="0" y="8" width="112" height="32" rx="10" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2" />
            <text x="56" y="29" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F172A">you like tea</text>
          </g>
          <g transform="translate(256, 8)" className="gram-pulse">
            <circle cx="26" cy="36" r="24" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
            <text x="26" y="45" textAnchor="middle" fontSize="30" fontWeight="900" fill="#B45309">?</text>
          </g>
        </svg>
      )}

      {visual === 'tenses' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <line x1="36" y1="60" x2="284" y2="60" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          {[
            { label: 'PAST', x: 56, active: tensePosition === 'past' || tensePosition === 'past-to-now', c: '#64748B' },
            { label: 'PRESENT', x: 160, active: tensePosition === 'now' || tensePosition === 'continuous' || tensePosition === 'past-to-now', c: '#7C3AED' },
            { label: 'FUTURE', x: 264, active: tensePosition === 'future', c: '#0D9488' },
          ].map((node) => (
            <g key={node.label}>
              <circle
                cx={node.x}
                cy="60"
                r={node.active ? 14 : 9}
                fill={node.active ? node.c : '#E2E8F0'}
                className={node.active ? 'gram-pulse' : ''}
              />
              <text
                x={node.x}
                y="86"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="900"
                fill={node.active ? node.c : '#64748B'}
              >
                {node.label}
              </text>
            </g>
          ))}
          {/* Happy traveler character */}
          <g
            transform={`translate(${
              tensePosition === 'past' ? 42 : tensePosition === 'future' ? 250 : 146
            }, 6)`}
            className="gram-bob"
          >
            <circle cx="14" cy="14" r="11" fill="#FDBA74" stroke="#7C3AED" strokeWidth="2" />
            <circle cx="10" cy="13" r="1.8" fill="#0F172A" />
            <circle cx="18" cy="13" r="1.8" fill="#0F172A" />
            <path d="M10 19 Q14 23 18 19" stroke="#0F172A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <rect x="6" y="25" width="16" height="16" rx="5" fill="#7C3AED" />
          </g>
        </svg>
      )}

      {visual === 'sva' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Fulcrum */}
          <polygon points="160,64 142,84 178,84" fill="#475569" />
          {/* Tilting balanced beam */}
          <g className="gram-tilt">
            <rect x="48" y="54" width="224" height="8" rx="4" fill="#0F172A" />
            <rect x="52" y="18" width="84" height="34" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
            <text x="94" y="34" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1E3A8A">ONE (He/She)</text>
            <text x="94" y="45" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2563EB">Singular</text>

            <rect x="184" y="18" width="84" height="34" rx="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
            <text x="226" y="34" textAnchor="middle" fontSize="10" fontWeight="900" fill="#14532D">VERB + S</text>
            <text x="226" y="45" textAnchor="middle" fontSize="9" fontWeight="700" fill="#16A34A">walks / plays</text>
          </g>
        </svg>
      )}

      {visual === 'prepositions' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Cozy blue box */}
          <rect x="128" y="40" width="64" height="38" rx="8" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2.5" />
          <text x="160" y="63" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">BOX</text>
          {/* Orbiting ball */}
          <g transform="translate(160, 48)">
            <circle cx="0" cy="0" r="11" fill="#F97316" stroke="#9A3412" strokeWidth="2" className="gram-ball" />
          </g>
          {/* Labels around box */}
          <text x="160" y="14" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">ON / ABOVE</text>
          <text x="72" y="54" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">BESIDE</text>
          <text x="248" y="54" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">NEXT TO</text>
          <text x="160" y="92" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">UNDER / BELOW</text>
        </svg>
      )}

      {visual === 'since-for' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* SINCE pin */}
          <g transform="translate(18, 12)" className="gram-bob">
            <rect x="0" y="0" width="128" height="70" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <circle cx="24" cy="24" r="10" fill="#D97706" />
            <text x="24" y="28" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">1</text>
            <text x="76" y="28" textAnchor="middle" fontSize="13" fontWeight="900" fill="#78350F">SINCE</text>
            <text x="64" y="48" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400E">Start Point</text>
            <text x="64" y="61" textAnchor="middle" fontSize="9" fontWeight="800" fill="#B45309">2022 · Monday</text>
          </g>
          {/* FOR duration bar */}
          <g transform="translate(174, 12)" className="gram-bob" style={{ animationDelay: '0.35s' }}>
            <rect x="0" y="0" width="128" height="70" rx="14" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
            <rect x="14" y="18" width="100" height="12" rx="6" fill="#0D9488" className="gram-pulse" />
            <text x="64" y="46" textAnchor="middle" fontSize="13" fontWeight="900" fill="#134E4A">FOR</text>
            <text x="64" y="60" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0F766E">3 years · 2 hours</text>
          </g>
        </svg>
      )}

      {visual === 'much-many' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {/* Jar of countable marbles */}
          <g transform="translate(26, 8)">
            <rect x="16" y="10" width="76" height="58" rx="12" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2.5" />
            <circle cx="34" cy="52" r="7" fill="#3B82F6" className="gram-bob" />
            <circle cx="54" cy="52" r="7" fill="#6366F1" className="gram-bob" style={{ animationDelay: '0.2s' }} />
            <circle cx="74" cy="52" r="7" fill="#0EA5E9" className="gram-bob" style={{ animationDelay: '0.4s' }} />
            <circle cx="44" cy="36" r="7" fill="#F59E0B" className="gram-bob" style={{ animationDelay: '0.3s' }} />
            <circle cx="64" cy="36" r="7" fill="#10B981" className="gram-bob" style={{ animationDelay: '0.5s' }} />
            <text x="54" y="83" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E3A8A">MANY (Count)</text>
          </g>
          {/* Jar of water */}
          <g transform="translate(186, 8)">
            <rect x="16" y="10" width="76" height="58" rx="12" fill="#ECFEFF" stroke="#0891B2" strokeWidth="2.5" />
            <rect x="19" y="34" width="70" height="31" rx="8" fill="#22D3EE" opacity="0.8" className="gram-pulse" />
            <text x="54" y="83" textAnchor="middle" fontSize="11" fontWeight="900" fill="#155E75">MUCH (Measure)</text>
          </g>
        </svg>
      )}

      {(visual === 'speaking-intro' || visual === 'polite') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(36, 12)" className="gram-bob">
            <circle cx="28" cy="24" r="18" fill="#FDBA74" stroke="#DB2777" strokeWidth="2" />
            <circle cx="22" cy="22" r="2.2" fill="#0F172A" />
            <circle cx="34" cy="22" r="2.2" fill="#0F172A" />
            <path d="M21 30 Q28 36 35 30" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
            <rect x="12" y="42" width="32" height="24" rx="8" fill="#DB2777" />
          </g>
          <g transform="translate(106, 16)" className="gram-spark">
            <rect x="0" y="0" width="188" height="46" rx="18" fill="#FCE7F3" stroke="#DB2777" strokeWidth="2" />
            <polygon points="0,26 -14,32 0,38" fill="#FCE7F3" stroke="#DB2777" strokeWidth="2" />
            <text x="94" y="21" textAnchor="middle" fontSize="11" fontWeight="900" fill="#831843">
              {visual === 'polite' ? '“Could you please help me?”' : '“Hi! My name is...”'}
            </text>
            <text x="94" y="36" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#9D174D">
              {visual === 'polite' ? 'Warm, kind & respectful' : 'Clear, smiling & confident'}
            </text>
          </g>
        </svg>
      )}

      {visual === 'pauses' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <circle cx="88" cy="48" r="26" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2.5" className="gram-pulse" />
          <text x="88" y="46" textAnchor="middle" fontSize="10" fontWeight="900" fill="#312E81">BREATHE</text>
          <text x="88" y="59" textAnchor="middle" fontSize="9" fontWeight="700" fill="#4338CA">1 calm sec</text>
          <text x="150" y="53" textAnchor="middle" fontSize="22" fontWeight="900" fill="#10B981">→</text>
          <rect x="180" y="26" width="116" height="44" rx="14" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" className="gram-bob" />
          <text x="238" y="46" textAnchor="middle" fontSize="11" fontWeight="900" fill="#14532D">NO “UM / LIKE”</text>
          <text x="238" y="60" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803D">Clear, strong voice!</text>
        </svg>
      )}

      {(visual === 'fix' || visual === 'generic') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(22, 22)">
            <rect x="0" y="0" width="110" height="50" rx="14" fill="#FEE2E2" stroke="#EF4444" strokeWidth="2" />
            <text x="55" y="23" textAnchor="middle" fontSize="12" fontWeight="900" fill="#991B1B">SLIP</text>
            <text x="55" y="38" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">Spot the clue</text>
          </g>
          <text x="160" y="55" textAnchor="middle" fontSize="26" fontWeight="900" fill="#059669" className="gram-bob">→</text>
          <g transform="translate(188, 18)" className="gram-pulse">
            <rect x="0" y="0" width="110" height="58" rx="14" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.5" />
            <text x="55" y="26" textAnchor="middle" fontSize="13" fontWeight="900" fill="#14532D">POLISHED!</text>
            <text x="55" y="43" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803D">Clean English</text>
          </g>
        </svg>
      )}
    </div>
  );
};
