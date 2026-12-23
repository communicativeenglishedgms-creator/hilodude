import React from 'react';

export type GrammarVisualKind =
  | 'nouns'
  | 'pronouns'
  | 'verbs'
  | 'adjectives'
  | 'svo'
  | 'subject-predicate'
  | 'sentence-types'
  | 'articles'
  | 'tenses'
  | 'prepositions'
  | 'conjunctions'
  | 'modals'
  | 'active-passive'
  | 'conversation'
  | 'questions'
  | 'intro'
  | 'interview'
  | 'confused'
  | 'sva'
  | 'fix';

export function resolveGrammarVisual(key?: string): GrammarVisualKind {
  if (!key) return 'fix';
  const k = key.toLowerCase();
  if (k.includes('noun')) return 'nouns';
  if (k.includes('pronoun')) return 'pronouns';
  if (k.includes('verb') && !k.includes('subject-verb') && !k.includes('sva')) return 'verbs';
  if (k.includes('adj')) return 'adjectives';
  if (k.includes('predicate')) return 'subject-predicate';
  if (k.includes('type')) return 'sentence-types';
  if (k.includes('svo') || k.includes('structure')) return 'svo';
  if (k.includes('article') || k.includes('art')) return 'articles';
  if (k.includes('tense') || k.includes('present') || k.includes('past') || k.includes('future') || k.includes('perfect')) return 'tenses';
  if (k.includes('prep')) return 'prepositions';
  if (k.includes('conj')) return 'conjunctions';
  if (k.includes('modal')) return 'modals';
  if (k.includes('passive') || k.includes('active')) return 'active-passive';
  if (k.includes('convo') || k.includes('everyday')) return 'conversation';
  if (k.includes('question')) return 'questions';
  if (k.includes('intro')) return 'intro';
  if (k.includes('interview')) return 'interview';
  if (k.includes('confus') || k.includes('word choice')) return 'confused';
  if (k.includes('sva') || k.includes('subject-verb') || k.includes('agree')) return 'sva';
  return 'fix';
}

interface GrammarSceneArtProps {
  visual: GrammarVisualKind;
  compact?: boolean;
  tensePosition?: 'past' | 'now' | 'future' | 'continuous';
}

export const GrammarSceneArt: React.FC<GrammarSceneArtProps> = ({
  visual,
  compact = false,
  tensePosition = 'now',
}) => {
  const hCls = compact ? 'h-24' : 'h-28 sm:h-32';
  return (
    <div
      className={`w-full max-w-lg mx-auto flex items-center justify-center rounded-2xl bg-white/90 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-3 py-1.5 shadow-sm overflow-hidden ${hCls}`}
      aria-hidden="true"
    >
      {visual === 'nouns' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g className="gram-bob">
            <rect x="20" y="42" width="40" height="24" rx="10" fill="#F59E0B" />
            <circle cx="60" cy="38" r="13" fill="#F59E0B" />
            <ellipse cx="66" cy="33" rx="4" ry="8" fill="#B45309" />
            <circle cx="63" cy="36" r="2" fill="#0F172A" />
            <line x1="22" y1="45" x2="10" y2="34" stroke="#B45309" strokeWidth="5" strokeLinecap="round" className="gram-wag" />
            <rect x="18" y="76" width="50" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="43" y="87" textAnchor="middle" fontSize="9" fontWeight="900" fill="#1E3A8A">DOG</text>
          </g>
          <g transform="translate(102, 8)" className="gram-bob" style={{ animationDelay: '0.3s' }}>
            <polygon points="34,6 8,28 60,28" fill="#EF4444" />
            <rect x="12" y="28" width="44" height="30" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <rect x="28" y="42" width="12" height="16" rx="2" fill="#92400E" />
            <rect x="4" y="68" width="60" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="34" y="79" textAnchor="middle" fontSize="9" fontWeight="900" fill="#1E3A8A">SCHOOL</text>
          </g>
          <g transform="translate(192, 16)" className="gram-bob" style={{ animationDelay: '0.6s' }}>
            <rect x="6" y="10" width="22" height="34" rx="3" fill="#4F46E5" />
            <rect x="28" y="10" width="22" height="34" rx="3" fill="#6366F1" />
            <line x1="28" y1="10" x2="28" y2="44" stroke="#EEF2FF" strokeWidth="2.5" />
            <rect x="4" y="60" width="48" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="28" y="71" textAnchor="middle" fontSize="9" fontWeight="900" fill="#1E3A8A">BOOK</text>
          </g>
          <g transform="translate(258, 12)" className="gram-spark">
            <circle cx="24" cy="24" r="14" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
            <rect x="18" y="37" width="12" height="8" rx="3" fill="#94A3B8" />
            <rect x="0" y="64" width="48" height="15" rx="7" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="24" y="75" textAnchor="middle" fontSize="9" fontWeight="900" fill="#1E3A8A">IDEA</text>
          </g>
        </svg>
      )}

      {visual === 'pronouns' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {[
            { name: 'Priya', pro: 'SHE', c: '#EC4899', x: 24 },
            { name: 'Karthik', pro: 'HE', c: '#3B82F6', x: 102 },
            { name: 'Ball', pro: 'IT', c: '#10B981', x: 180 },
            { name: 'Team', pro: 'THEY', c: '#8B5CF6', x: 250 },
          ].map((item, i) => (
            <g key={item.pro} transform={`translate(${item.x}, 10)`}>
              <circle cx="26" cy="24" r="16" fill={item.c} opacity="0.9" className="gram-bob" style={{ animationDelay: `${i * 0.22}s` }} />
              <circle cx="21" cy="22" r="2" fill="#FFFFFF" />
              <circle cx="31" cy="22" r="2" fill="#FFFFFF" />
              <path d="M20 29 Q26 34 32 29" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" />
              <g className="gram-swap">
                <rect x="-2" y="54" width="56" height="19" rx="9" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.5" />
                <text x="26" y="67" textAnchor="middle" fontSize="10" fontWeight="800" fill="#991B1B">{item.name}</text>
              </g>
              <g className="gram-swap-alt">
                <rect x="-2" y="54" width="56" height="19" rx="9" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2" />
                <text x="26" y="67" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4C1D95">{item.pro}</text>
              </g>
            </g>
          ))}
        </svg>
      )}

      {visual === 'verbs' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <line x1="20" y1="74" x2="300" y2="74" stroke="#CBD5E1" strokeWidth="3" strokeDasharray="8 6" />
          <g transform="translate(64, 10)" className="gram-run">
            <circle cx="16" cy="14" r="10" fill="#FDBA74" />
            <path d="M14 24 L20 42" stroke="#16A34A" strokeWidth="7" strokeLinecap="round" />
            <path d="M14 28 L4 36 M17 28 L28 22" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M20 42 L8 58 M20 42 L32 54" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
            <rect x="-4" y="65" width="48" height="16" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
            <text x="20" y="76" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532D">PLAYS</text>
          </g>
          <g transform="translate(216, 8)" className="gram-bob">
            <circle cx="18" cy="14" r="10" fill="#FCD34D" />
            <path d="M18 24 L18 42" stroke="#2563EB" strokeWidth="7" strokeLinecap="round" />
            <path d="M18 28 L6 16 M18 28 L30 16" stroke="#1D4ED8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M18 42 L8 56 M18 42 L28 56" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
            <rect x="-6" y="67" width="48" height="16" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
            <text x="18" y="78" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532D">JUMPS</text>
          </g>
        </svg>
      )}

      {visual === 'adjectives' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(46, 6)" className="gram-pulse">
            <ellipse cx="32" cy="30" rx="22" ry="26" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            <rect x="6" y="69" width="52" height="16" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
            <text x="32" y="80" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#78350F">HUGE</text>
          </g>
          <g transform="translate(136, 26)" className="gram-bob">
            <circle cx="24" cy="24" r="13" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2" />
            <rect x="-6" y="49" width="60" height="16" rx="8" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
            <text x="24" y="60" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1E3A8A">BRIGHT</text>
          </g>
          <g transform="translate(228, 8)" className="gram-spark">
            <polygon points="34,4 42,22 62,24 47,37 51,56 34,46 17,56 21,37 6,24 26,22" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <rect x="2" y="67" width="64" height="16" rx="8" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1.5" />
            <text x="34" y="78" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#713F12">BRAVE</text>
          </g>
        </svg>
      )}

      {(visual === 'svo' || visual === 'subject-predicate' || visual === 'conjunctions') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <line x1="16" y1="72" x2="304" y2="72" stroke="#64748B" strokeWidth="3" />
          <g className="gram-bob">
            <rect x="20" y="28" width="80" height="36" rx="10" fill="#2563EB" />
            <text x="60" y="45" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">
              {visual === 'conjunctions' ? 'CLAUSE 1' : 'SUBJECT'}
            </text>
            <text x="60" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#DBEAFE">
              {visual === 'conjunctions' ? 'I studied' : 'The boy'}
            </text>
            <circle cx="38" cy="68" r="5.5" fill="#0F172A" />
            <circle cx="82" cy="68" r="5.5" fill="#0F172A" />
          </g>
          <rect x="100" y="43" width="20" height="6" rx="3" fill="#F59E0B" />
          <g className="gram-bob" style={{ animationDelay: '0.2s' }}>
            <rect x="120" y="28" width="80" height="36" rx="10" fill={visual === 'conjunctions' ? '#EA580C' : '#16A34A'} />
            <text x="160" y="45" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">
              {visual === 'conjunctions' ? 'JOINER' : visual === 'subject-predicate' ? 'VERB' : 'VERB'}
            </text>
            <text x="160" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FEF3C7">
              {visual === 'conjunctions' ? 'because' : 'plays'}
            </text>
            <circle cx="138" cy="68" r="5.5" fill="#0F172A" />
            <circle cx="182" cy="68" r="5.5" fill="#0F172A" />
          </g>
          <rect x="200" y="43" width="20" height="6" rx="3" fill="#F59E0B" />
          <g className="gram-bob" style={{ animationDelay: '0.4s' }}>
            <rect x="220" y="28" width="80" height="36" rx="10" fill="#7C3AED" />
            <text x="260" y="45" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">
              {visual === 'conjunctions' ? 'CLAUSE 2' : visual === 'subject-predicate' ? 'PREDICATE' : 'OBJECT'}
            </text>
            <text x="260" y="57" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#EDE9FE">
              {visual === 'conjunctions' ? 'I cared' : 'football'}
            </text>
            <circle cx="238" cy="68" r="5.5" fill="#0F172A" />
            <circle cx="282" cy="68" r="5.5" fill="#0F172A" />
          </g>
        </svg>
      )}

      {visual === 'sentence-types' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          {[
            { sym: '.', lbl: 'Tell', c: '#2563EB', x: 18 },
            { sym: '?', lbl: 'Ask', c: '#0D9488', x: 96 },
            { sym: '!', lbl: 'Wow', c: '#EC4899', x: 174 },
            { sym: 'Go!', lbl: 'Order', c: '#D97706', x: 252 },
          ].map((b, i) => (
            <g key={b.lbl} transform={`translate(${b.x}, 18)`} className="gram-bob" style={{ animationDelay: `${i * 0.2}s` }}>
              <rect x="0" y="0" width="54" height="44" rx="14" fill={b.c} />
              <text x="27" y="29" textAnchor="middle" fontSize="18" fontWeight="900" fill="#FFFFFF">{b.sym}</text>
              <text x="27" y="61" textAnchor="middle" fontSize="10" fontWeight="800" fill="#334155">{b.lbl}</text>
            </g>
          ))}
        </svg>
      )}

      {visual === 'articles' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(22, 12)" className="gram-bob">
            <rect x="18" y="6" width="38" height="38" rx="8" fill="#3B82F6" />
            <text x="37" y="30" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FFFFFF">B</text>
            <rect x="0" y="52" width="74" height="19" rx="9" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2" />
            <text x="37" y="65" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#312E81">A book</text>
          </g>
          <g transform="translate(122, 8)" className="gram-pulse">
            <circle cx="38" cy="30" r="20" fill="#EF4444" />
            <path d="M38 10 Q44 2 49 8" stroke="#16A34A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <text x="38" y="35" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">A</text>
            <rect x="0" y="56" width="76" height="19" rx="9" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2" />
            <text x="38" y="69" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#991B1B">AN apple</text>
          </g>
          <g transform="translate(226, 12)" className="gram-spark">
            <circle cx="37" cy="26" r="17" fill="#FACC15" stroke="#EA580C" strokeWidth="2" />
            <rect x="0" y="52" width="74" height="19" rx="9" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <text x="37" y="65" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">THE sun</text>
          </g>
        </svg>
      )}

      {visual === 'tenses' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <line x1="36" y1="60" x2="284" y2="60" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          {[
            { label: 'PAST', x: 56, active: tensePosition === 'past', c: '#64748B' },
            { label: 'PRESENT', x: 160, active: tensePosition === 'now' || tensePosition === 'continuous', c: '#4F46E5' },
            { label: 'FUTURE', x: 264, active: tensePosition === 'future', c: '#0D9488' },
          ].map((node) => (
            <g key={node.label}>
              <circle cx={node.x} cy="60" r={node.active ? 14 : 9} fill={node.active ? node.c : '#E2E8F0'} className={node.active ? 'gram-pulse' : ''} />
              <text x={node.x} y="86" textAnchor="middle" fontSize="10.5" fontWeight="900" fill={node.active ? node.c : '#64748B'}>
                {node.label}
              </text>
            </g>
          ))}
          <g transform={`translate(${tensePosition === 'past' ? 42 : tensePosition === 'future' ? 250 : 146}, 6)`} className="gram-bob">
            <circle cx="14" cy="14" r="11" fill="#FDBA74" stroke="#4F46E5" strokeWidth="2" />
            <circle cx="10" cy="13" r="1.8" fill="#0F172A" />
            <circle cx="18" cy="13" r="1.8" fill="#0F172A" />
            <path d="M10 19 Q14 23 18 19" stroke="#0F172A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <rect x="6" y="25" width="16" height="16" rx="5" fill="#4F46E5" />
          </g>
        </svg>
      )}

      {visual === 'prepositions' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <rect x="128" y="38" width="64" height="38" rx="8" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2.5" />
          <text x="160" y="61" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">BOX</text>
          <g transform="translate(160, 48)">
            <circle cx="0" cy="0" r="11" fill="#F97316" stroke="#9A3412" strokeWidth="2" className="gram-ball" />
          </g>
          <text x="160" y="14" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">ON / ABOVE</text>
          <text x="68" y="54" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">BESIDE</text>
          <text x="252" y="54" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">NEXT TO</text>
          <text x="160" y="92" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0D9488">UNDER</text>
        </svg>
      )}

      {(visual === 'modals' || visual === 'active-passive') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(18, 22)">
            <rect x="0" y="0" width="118" height="48" rx="14" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="2" />
            <text x="59" y="21" textAnchor="middle" fontSize="11" fontWeight="900" fill="#312E81">
              {visual === 'modals' ? 'CAN · SHOULD' : 'ACTIVE'}
            </text>
            <text x="59" y="37" textAnchor="middle" fontSize="9" fontWeight="700" fill="#4338CA">
              {visual === 'modals' ? 'Ability & advice' : 'Doer acts first'}
            </text>
          </g>
          <text x="160" y="53" textAnchor="middle" fontSize="24" fontWeight="900" fill="#4F46E5" className="gram-bob">⇄</text>
          <g transform="translate(184, 22)" className="gram-pulse">
            <rect x="0" y="0" width="118" height="48" rx="14" fill="#CCFBF1" stroke="#0D9488" strokeWidth="2" />
            <text x="59" y="21" textAnchor="middle" fontSize="11" fontWeight="900" fill="#134E4A">
              {visual === 'modals' ? 'MUST · MIGHT' : 'PASSIVE'}
            </text>
            <text x="59" y="37" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0F766E">
              {visual === 'modals' ? 'Duty & possibility' : 'Action received'}
            </text>
          </g>
        </svg>
      )}

      {(visual === 'conversation' || visual === 'questions' || visual === 'intro' || visual === 'interview') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(30, 14)" className="gram-bob">
            <circle cx="28" cy="24" r="18" fill="#D69A6E" stroke="#1E3A8A" strokeWidth="2" />
            <circle cx="22" cy="22" r="2.2" fill="#0F172A" />
            <circle cx="34" cy="22" r="2.2" fill="#0F172A" />
            <path d="M21 30 Q28 36 35 30" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
            <rect x="12" y="42" width="32" height="22" rx="8" fill="#1E293B" />
          </g>
          <g transform="translate(98, 16)" className="gram-spark">
            <rect x="0" y="0" width="198" height="48" rx="16" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
            <text x="99" y="21" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0C4A6E">
              {visual === 'questions' ? '“Could you help me?”' : visual === 'intro' ? '“Hi! I am a student...”' : visual === 'interview' ? '“My strength is clarity.”' : '“Good morning! How are you?”'}
            </text>
            <text x="99" y="37" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0369A1">
              Clear · Polite · Confident
            </text>
          </g>
        </svg>
      )}

      {visual === 'sva' && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <polygon points="160,66 142,86 178,86" fill="#475569" />
          <g className="gram-tilt">
            <rect x="48" y="54" width="224" height="8" rx="4" fill="#0F172A" />
            <rect x="52" y="18" width="84" height="34" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
            <text x="94" y="34" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1E3A8A">HE / SHE</text>
            <text x="94" y="45" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2563EB">Singular</text>
            <rect x="184" y="18" width="84" height="34" rx="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
            <text x="226" y="34" textAnchor="middle" fontSize="10" fontWeight="900" fill="#14532D">VERB + S</text>
            <text x="226" y="45" textAnchor="middle" fontSize="9" fontWeight="700" fill="#16A34A">goes / plays</text>
          </g>
        </svg>
      )}

      {(visual === 'confused' || visual === 'fix') && (
        <svg viewBox="0 0 320 96" className="w-full h-full">
          <g transform="translate(22, 20)">
            <rect x="0" y="0" width="110" height="52" rx="14" fill="#FEE2E2" stroke="#EF4444" strokeWidth="2" />
            <text x="55" y="23" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#991B1B">SLIP</text>
            <text x="55" y="39" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#B91C1C">She go home.</text>
          </g>
          <text x="160" y="54" textAnchor="middle" fontSize="26" fontWeight="900" fill="#059669" className="gram-bob">→</text>
          <g transform="translate(188, 16)" className="gram-pulse">
            <rect x="0" y="0" width="110" height="60" rx="14" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.5" />
            <text x="55" y="26" textAnchor="middle" fontSize="12" fontWeight="900" fill="#14532D">FIXED!</text>
            <text x="55" y="43" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803D">She goes home.</text>
          </g>
        </svg>
      )}
    </div>
  );
};
