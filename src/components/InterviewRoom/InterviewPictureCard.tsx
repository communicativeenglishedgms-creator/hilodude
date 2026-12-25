import type { PictureSceneId } from '@/src/constants/interviewBanks';

interface InterviewPictureCardProps {
  scene: PictureSceneId;
  className?: string;
}

/**
 * Crisp original SVG scenes for the Interview "Picture Question" round.
 * Works fully offline with zero external image calls.
 */
export function InterviewPictureCard({ scene, className = '' }: InterviewPictureCardProps) {
  return (
    <div
      className={`rounded-2xl overflow-hidden border-2 border-amber-300/60 bg-slate-900 shadow-lg ${className}`}
      role="img"
      aria-label={`Interview picture prompt: ${scene.replace(/_/g, ' ')}`}
    >
      <svg viewBox="0 0 420 180" className="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
        {scene === 'classroom_help' && (
          <>
            <rect width="420" height="180" fill="#fef3c7" />
            <rect x="0" y="130" width="420" height="50" fill="#d97706" opacity="0.22" />
            {/* Chalkboard */}
            <rect x="35" y="20" width="210" height="82" rx="6" fill="#14532d" stroke="#78350f" strokeWidth="6" />
            <text x="58" y="54" fill="#ecfdf5" fontSize="14" fontFamily="sans-serif" fontWeight="700">2 + 3 = 5</text>
            <line x1="58" y1="68" x2="210" y2="68" stroke="#bbf7d0" strokeWidth="2" opacity="0.6" />
            <line x1="58" y1="80" x2="170" y2="80" stroke="#bbf7d0" strokeWidth="2" opacity="0.6" />
            {/* Window */}
            <rect x="285" y="20" width="95" height="72" rx="4" fill="#bae6fd" stroke="#0284c7" strokeWidth="4" />
            <circle cx="348" cy="44" r="13" fill="#facc15" />
            {/* Desk */}
            <rect x="115" y="118" width="190" height="14" rx="4" fill="#92400e" />
            <rect x="132" y="132" width="10" height="38" fill="#78350f" />
            <rect x="278" y="132" width="10" height="38" fill="#78350f" />
            {/* Notebook */}
            <rect x="180" y="108" width="54" height="12" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
            {/* Student 1 pointing */}
            <circle cx="152" cy="88" r="16" fill="#c68642" />
            <path d="M136 84 C138 68, 166 68, 168 84 Z" fill="#1e293b" />
            <path d="M132 118 Q152 98 172 118 Z" fill="#2563eb" />
            {/* Student 2 listening & smiling */}
            <circle cx="268" cy="90" r="16" fill="#a56a38" />
            <path d="M251 86 C253 69, 283 69, 285 86 Z" fill="#1e293b" />
            <path d="M248 118 Q268 100 288 118 Z" fill="#0d9488" />
            <path d="M262 96 Q268 101 274 96" stroke="#1e293b" strokeWidth="2" fill="none" strokeLinecap="round" />
            {/* Speech bubble */}
            <rect x="195" y="64" width="60" height="22" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
            <text x="206" y="79" fontSize="10" fontWeight="700" fill="#1e3a8a" fontFamily="sans-serif">Let me help</text>
          </>
        )}

        {scene === 'bus_stop' && (
          <>
            <rect width="420" height="180" fill="#dbeafe" />
            <rect x="0" y="132" width="420" height="48" fill="#475569" />
            <line x1="20" y1="156" x2="80" y2="156" stroke="#f8fafc" strokeWidth="4" strokeDasharray="18 14" />
            <line x1="160" y1="156" x2="390" y2="156" stroke="#f8fafc" strokeWidth="4" strokeDasharray="18 14" />
            {/* Shelter */}
            <rect x="28" y="48" width="142" height="10" rx="3" fill="#1d4ed8" />
            <rect x="38" y="58" width="8" height="74" fill="#334155" />
            <rect x="152" y="58" width="8" height="74" fill="#334155" />
            <rect x="52" y="106" width="94" height="8" rx="3" fill="#92400e" />
            {/* Sign */}
            <rect x="192" y="58" width="5" height="74" fill="#334155" />
            <circle cx="195" cy="50" r="14" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
            <text x="184" y="54" fontSize="9" fontWeight="800" fill="#422006" fontFamily="sans-serif">BUS</text>
            {/* Waiting person looking at watch */}
            <circle cx="96" cy="88" r="12" fill="#b5743c" />
            <rect x="85" y="100" width="22" height="32" rx="6" fill="#e11d48" />
            <line x1="85" y1="108" x2="72" y2="116" stroke="#b5743c" strokeWidth="4" strokeLinecap="round" />
            {/* Bus arriving */}
            <rect x="242" y="66" width="154" height="62" rx="12" fill="#16a34a" stroke="#14532d" strokeWidth="3" />
            <rect x="256" y="78" width="32" height="22" rx="4" fill="#e0f2fe" />
            <rect x="296" y="78" width="32" height="22" rx="4" fill="#e0f2fe" />
            <rect x="336" y="78" width="44" height="24" rx="4" fill="#e0f2fe" />
            <circle cx="276" cy="130" r="13" fill="#0f172a" />
            <circle cx="362" cy="130" r="13" fill="#0f172a" />
            <circle cx="276" cy="130" r="5" fill="#94a3b8" />
            <circle cx="362" cy="130" r="5" fill="#94a3b8" />
            <rect x="242" y="108" width="154" height="7" fill="#facc15" />
          </>
        )}

        {scene === 'market_stall' && (
          <>
            <rect width="420" height="180" fill="#fef9c3" />
            <rect x="0" y="138" width="420" height="42" fill="#d6d3d1" />
            {/* Awning */}
            <rect x="40" y="24" width="340" height="28" rx="6" fill="#dc2626" />
            <rect x="78" y="24" width="42" height="28" fill="#ffffff" />
            <rect x="162" y="24" width="42" height="28" fill="#ffffff" />
            <rect x="246" y="24" width="42" height="28" fill="#ffffff" />
            <rect x="330" y="24" width="42" height="28" fill="#ffffff" />
            {/* Poles & Counter */}
            <rect x="50" y="52" width="8" height="86" fill="#78350f" />
            <rect x="362" y="52" width="8" height="86" fill="#78350f" />
            <rect x="48" y="104" width="324" height="36" rx="4" fill="#a16207" />
            {/* Fruit baskets */}
            <circle cx="105" cy="96" r="11" fill="#f97316" />
            <circle cx="122" cy="96" r="11" fill="#f97316" />
            <circle cx="114" cy="84" r="10" fill="#fb923c" />
            <circle cx="180" cy="95" r="11" fill="#ef4444" />
            <circle cx="198" cy="95" r="11" fill="#ef4444" />
            <circle cx="246" cy="95" r="11" fill="#22c55e" />
            <circle cx="264" cy="95" r="11" fill="#22c55e" />
            <circle cx="318" cy="94" r="12" fill="#facc15" />
            {/* Shopkeeper & Customer */}
            <circle cx="145" cy="70" r="13" fill="#a56a38" />
            <path d="M128 104 Q145 84 162 104 Z" fill="#0d9488" />
            <circle cx="290" cy="74" r="13" fill="#c68642" />
            <path d="M273 104 Q290 86 307 104 Z" fill="#7c3aed" />
            {/* Bag */}
            <rect x="304" y="108" width="22" height="22" rx="4" fill="#f59e0b" />
          </>
        )}

        {scene === 'library_study' && (
          <>
            <rect width="420" height="180" fill="#f1f5f9" />
            {/* Bookshelf */}
            <rect x="28" y="20" width="128" height="122" rx="4" fill="#78350f" />
            <rect x="36" y="30" width="112" height="28" fill="#451a03" />
            <rect x="36" y="66" width="112" height="28" fill="#451a03" />
            <rect x="36" y="102" width="112" height="28" fill="#451a03" />
            <rect x="42" y="36" width="10" height="22" fill="#ef4444" />
            <rect x="54" y="34" width="10" height="24" fill="#3b82f6" />
            <rect x="66" y="38" width="10" height="20" fill="#22c55e" />
            <rect x="78" y="35" width="10" height="23" fill="#f59e0b" />
            <rect x="44" y="72" width="11" height="22" fill="#8b5cf6" />
            <rect x="58" y="70" width="10" height="24" fill="#06b6d4" />
            <rect x="72" y="74" width="12" height="20" fill="#ec4899" />
            {/* Table & Lamp */}
            <rect x="190" y="120" width="198" height="12" rx="3" fill="#92400e" />
            <rect x="206" y="132" width="10" height="36" fill="#78350f" />
            <rect x="362" y="132" width="10" height="36" fill="#78350f" />
            <line x1="290" y1="120" x2="290" y2="76" stroke="#1e293b" strokeWidth="4" />
            <path d="M270 76 Q290 58 310 76 Z" fill="#15803d" />
            <polygon points="270,76 310,76 335,120 245,120" fill="#fef08a" opacity="0.28" />
            {/* Open Book */}
            <rect x="234" y="110" width="44" height="10" rx="2" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
            {/* Student reading */}
            <circle cx="240" cy="86" r="14" fill="#b5743c" />
            <path d="M222 120 Q240 98 258 120 Z" fill="#1d4ed8" />
            {/* Second student */}
            <circle cx="342" cy="86" r="14" fill="#c68642" />
            <path d="M324 120 Q342 98 360 120 Z" fill="#0f766e" />
          </>
        )}

        {scene === 'rainy_walk' && (
          <>
            <rect width="420" height="180" fill="#334155" />
            <rect x="0" y="134" width="420" height="46" fill="#1e293b" />
            {/* Rain streaks */}
            {Array.from({ length: 18 }).map((_, i) => (
              <line
                key={i}
                x1={18 + i * 23}
                y1={(i * 19) % 70}
                x2={10 + i * 23}
                y2={((i * 19) % 70) + 22}
                stroke="#93c5fd"
                strokeWidth="2"
                opacity="0.55"
                strokeLinecap="round"
              />
            ))}
            {/* Streetlamp */}
            <rect x="74" y="38" width="6" height="98" fill="#0f172a" />
            <circle cx="77" cy="36" r="10" fill="#fef08a" />
            <polygon points="68,42 86,42 125,134 29,134" fill="#fef08a" opacity="0.16" />
            {/* Tree */}
            <rect x="330" y="88" width="14" height="48" fill="#451a03" />
            <circle cx="337" cy="70" r="32" fill="#14532d" />
            {/* Person with bright umbrella */}
            <path d="M168 82 Q210 38 252 82 Z" fill="#f59e0b" />
            <line x1="210" y1="82" x2="210" y2="112" stroke="#0f172a" strokeWidth="3" />
            <circle cx="210" cy="96" r="10" fill="#c68642" />
            <path d="M196 134 Q210 104 224 134 Z" fill="#38bdf8" />
            {/* Puddle */}
            <ellipse cx="268" cy="154" rx="44" ry="8" fill="#60a5fa" opacity="0.35" />
          </>
        )}

        {scene === 'science_fair' && (
          <>
            <rect width="420" height="180" fill="#ecfeff" />
            <rect x="0" y="138" width="420" height="42" fill="#cbd5e1" />
            {/* Banner */}
            <rect x="92" y="14" width="236" height="28" rx="8" fill="#0284c7" />
            <text x="148" y="33" fontSize="13" fontWeight="800" fill="#ffffff" fontFamily="sans-serif">SCIENCE FAIR</text>
            {/* Display Board */}
            <rect x="115" y="54" width="190" height="62" rx="4" fill="#ffffff" stroke="#0284c7" strokeWidth="3" />
            <circle cx="155" cy="84" r="14" fill="#22c55e" />
            <rect x="188" y="68" width="96" height="8" rx="3" fill="#94a3b8" />
            <rect x="188" y="84" width="76" height="8" rx="3" fill="#cbd5e1" />
            {/* Table */}
            <rect x="90" y="114" width="240" height="12" rx="3" fill="#475569" />
            {/* Volcano Model */}
            <polygon points="184,114 210,74 236,114" fill="#78350f" />
            <path d="M204 74 Q210 58 216 74 Z" fill="#ef4444" />
            {/* Presenter & Visitor */}
            <circle cx="80" cy="86" r="13" fill="#a56a38" />
            <path d="M64 118 Q80 96 96 118 Z" fill="#2563eb" />
            <circle cx="342" cy="88" r="13" fill="#c68642" />
            <path d="M326 118 Q342 98 358 118 Z" fill="#f97316" />
          </>
        )}
      </svg>
    </div>
  );
}
