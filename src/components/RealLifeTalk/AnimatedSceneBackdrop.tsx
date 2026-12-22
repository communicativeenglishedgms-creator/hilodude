import type { ScenarioDef } from '@/src/constants/scenarios';

interface AnimatedSceneBackdropProps {
  scene: ScenarioDef;
  parallax: { x: number; y: number };
  lowPerf?: boolean;
}

/**
 * Living animated SVG environments tailored uniquely for each of the 20 Real-Life Talk scenarios.
 * Honors low-performance mode and prefers-reduced-motion cleanly.
 */
export function AnimatedSceneBackdrop({ scene, parallax, lowPerf = false }: AnimatedSceneBackdropProps) {
  const anim = !lowPerf;
  const px = lowPerf ? 0 : -parallax.x * 0.55;
  const py = lowPerf ? 0 : -parallax.y * 0.35;

  return (
    <g transform={`translate(${px} ${py})`}>
      <rect x="0" y="128" width="800" height="192" fill={scene.wallColor} opacity="0.92" />

      {scene.id === 'grocery' && (
        <>
          <path d="M0 95 Q40 120 80 95 Q120 120 160 95 Q200 120 240 95 Q280 120 320 95 Q360 120 400 95 Q440 120 480 95 Q520 120 560 95 Q600 120 640 95 Q680 120 720 95 Q760 120 800 95 L800 45 L0 45 Z" fill="#EA580C" />
          {/* Produce crates */}
          <rect x="85" y="185" width="125" height="46" rx="6" fill="#92400E" />
          <circle cx="115" cy="182" r="14" fill="#EF4444" />
          <circle cx="144" cy="179" r="14" fill="#F97316" />
          <circle cx="174" cy="183" r="13" fill="#EAB308" />
          <rect x="590" y="185" width="125" height="46" rx="6" fill="#92400E" />
          <circle cx="622" cy="182" r="15" fill="#22C55E" />
          <circle cx="654" cy="180" r="14" fill="#16A34A" />
          <circle cx="685" cy="184" r="13" fill="#84CC16" />
          {/* Walking shopper silhouette */}
          {anim && (
            <g opacity="0.35">
              <circle cx="0" cy="168" r="9" fill="#334155" />
              <rect x="-7" y="178" width="14" height="34" rx="5" fill="#0D9488" />
              <animateTransform attributeName="transform" type="translate" from="-40 0" to="840 0" dur="22s" repeatCount="indefinite" />
            </g>
          )}
        </>
      )}

      {scene.id === 'railway' && (
        <>
          {/* Platform number board & digital clock */}
          <rect x="44" y="138" width="190" height="50" rx="6" fill="#1E3A8A" stroke="#0F172A" strokeWidth="2" />
          <text x="139" y="162" textAnchor="middle" fill="#FDE047" fontSize="14" fontWeight="bold">PLATFORM 3</text>
          <text x="139" y="179" textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="bold">EXP 1242 · ON TIME</text>
          {/* Hanging station clock */}
          <circle cx="685" cy="88" r="24" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
          <line x1="685" y1="88" x2="685" y2="73" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="685" y1="88" x2="698" y2="88" stroke="#DC2626" strokeWidth="2" strokeLinecap="round">
            {anim && <animateTransform attributeName="transform" type="rotate" from="0 685 88" to="360 685 88" dur="30s" repeatCount="indefinite" />}
          </line>
          {/* Track lines */}
          <line x1="0" y1="224" x2="800" y2="224" stroke="#475569" strokeWidth="4" />
          {/* Arriving train */}
          <g>
            <rect x="420" y="146" width="330" height="74" rx="12" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2.5" />
            <rect x="420" y="196" width="330" height="10" fill="#FACC15" />
            <rect x="444" y="160" width="46" height="24" rx="4" fill="#DBEAFE" />
            <rect x="506" y="160" width="46" height="24" rx="4" fill="#DBEAFE" />
            <rect x="568" y="160" width="46" height="24" rx="4" fill="#DBEAFE" />
            {/* Animated sliding doors */}
            <rect x="642" y="160" width="36" height="58" rx="3" fill="#0F172A" />
            <rect x="642" y="160" width="18" height="58" rx="2" fill="#60A5FA">
              {anim && <animate attributeName="width" values="18;18;4;4;18" dur="14s" repeatCount="indefinite" />}
            </rect>
            <rect x="660" y="160" width="18" height="58" rx="2" fill="#60A5FA">
              {anim && <animate attributeName="x" values="660;660;674;674;660" dur="14s" repeatCount="indefinite" />}
              {anim && <animate attributeName="width" values="18;18;4;4;18" dur="14s" repeatCount="indefinite" />}
            </rect>
            {anim && <animateTransform attributeName="transform" type="translate" values="340 0; 0 0; 0 0; 0 0; -30 0" dur="14s" repeatCount="indefinite" />}
          </g>
          {/* Moving passengers */}
          {anim && (
            <g opacity="0.42">
              <circle cx="0" cy="184" r="8" fill="#1E293B" />
              <rect x="-6" y="193" width="12" height="28" rx="4" fill="#F97316" />
              <animateTransform attributeName="transform" type="translate" from="-20 0" to="820 0" dur="19s" repeatCount="indefinite" />
            </g>
          )}
        </>
      )}

      {scene.id === 'bus_stand' && (
        <>
          <rect x="52" y="138" width="185" height="52" rx="6" fill="#92400E" stroke="#451A03" strokeWidth="2" />
          <text x="144" y="162" textAnchor="middle" fill="#FEF08A" fontSize="14" fontWeight="bold">BAY 3 · ROUTE 24A</text>
          <text x="144" y="179" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="bold">DEPARTING 5 MIN</text>
          <g>
            <rect x="490" y="148" width="245" height="72" rx="14" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" />
            <rect x="508" y="162" width="44" height="24" rx="4" fill="#FEF9C3" />
            <rect x="564" y="162" width="44" height="24" rx="4" fill="#FEF9C3" />
            <rect x="620" y="162" width="44" height="24" rx="4" fill="#FEF9C3" />
            <circle cx="540" cy="220" r="14" fill="#1E293B" />
            <circle cx="685" cy="220" r="14" fill="#1E293B" />
            {anim && <animateTransform attributeName="transform" type="translate" values="280 0; 0 0; 0 0; -260 0" dur="16s" repeatCount="indefinite" />}
          </g>
        </>
      )}

      {scene.id === 'restaurant' && (
        <>
          <circle cx="155" cy="86" r="26" fill="#FDE68A" opacity="0.72" />
          <circle cx="645" cy="86" r="26" fill="#FDE68A" opacity="0.72" />
          {/* Menu board */}
          <rect x="68" y="142" width="138" height="78" rx="6" fill="#3B1D1D" stroke="#D97706" strokeWidth="2.5" />
          <text x="137" y="164" textAnchor="middle" fill="#FDE68A" fontSize="12" fontWeight="bold">TODAY’S MENU</text>
          <line x1="88" y1="176" x2="186" y2="176" stroke="#FDE68A" strokeOpacity="0.5" strokeWidth="2" />
          <line x1="88" y1="190" x2="170" y2="190" stroke="#FDE68A" strokeOpacity="0.4" strokeWidth="2" />
          {/* Gentle rising steam */}
          <path d="M620 202 Q612 184 622 166 Q630 150 620 134" stroke="#FFFFFF" strokeWidth="3" fill="none" opacity="0.5">
            {anim && <animate attributeName="opacity" values="0.15;0.65;0.15" dur="4s" repeatCount="indefinite" />}
          </path>
          <path d="M642 204 Q650 184 640 166" stroke="#FFFFFF" strokeWidth="2.5" fill="none" opacity="0.4">
            {anim && <animate attributeName="opacity" values="0.55;0.1;0.55" dur="3.5s" repeatCount="indefinite" />}
          </path>
        </>
      )}

      {scene.id === 'shopping_mall' && (
        <>
          {/* Bright store signs */}
          <rect x="52" y="140" width="160" height="44" rx="8" fill="#BE185D" />
          <text x="132" y="167" textAnchor="middle" fill="#FCE7F3" fontSize="13" fontWeight="bold">FASHION &amp; GIFTS</text>
          <rect x="590" y="140" width="160" height="44" rx="8" fill="#7C3AED" />
          <text x="670" y="167" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="bold">20% SALE!</text>
          {/* Animated escalator diagonal */}
          <line x1="110" y1="230" x2="215" y2="145" stroke="#64748B" strokeWidth="14" strokeLinecap="round" opacity="0.35" />
          <line x1="110" y1="230" x2="215" y2="145" stroke="#F8FAFC" strokeWidth="3" strokeDasharray="8 10" opacity="0.7">
            {anim && <animate attributeName="stroke-dashoffset" from="0" to="-36" dur="2.2s" repeatCount="indefinite" />}
          </line>
          {anim && (
            <g opacity="0.38">
              <circle cx="0" cy="186" r="8" fill="#831843" />
              <rect x="-6" y="195" width="12" height="28" rx="4" fill="#EC4899" />
              <animateTransform attributeName="transform" type="translate" from="820 0" to="-30 0" dur="17s" repeatCount="indefinite" />
            </g>
          )}
        </>
      )}

      {scene.id === 'clinic' && (
        <>
          <rect x="92" y="144" width="128" height="72" rx="10" fill="#CCFBF1" stroke="#0F766E" strokeWidth="3" />
          <rect x="150" y="158" width="12" height="44" rx="2" fill="#0F766E" />
          <rect x="134" y="174" width="44" height="12" rx="2" fill="#0F766E" />
          {/* Queue token screen */}
          <rect x="570" y="144" width="165" height="58" rx="8" fill="#0F172A" />
          <text x="652" y="166" textAnchor="middle" fill="#99F6E4" fontSize="11" fontWeight="bold">NOW SERVING</text>
          <text x="652" y="188" textAnchor="middle" fill="#FDE047" fontSize="16" fontWeight="bold">TOKEN #14</text>
        </>
      )}

      {scene.id === 'airport' && (
        <>
          {/* Airplane gliding past huge glass window */}
          <g>
            <path d="M110 78 L162 64 L138 82 L166 86 L124 91 Z" fill="#FFFFFF" opacity="0.92" />
            <circle cx="142" cy="76" r="2" fill="#0284C7" />
            {anim && <animateTransform attributeName="transform" type="translate" from="-220 12" to="860 -22" dur="17s" repeatCount="indefinite" />}
          </g>
          {/* Departure board */}
          <rect x="520" y="140" width="225" height="62" rx="8" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <text x="632" y="165" textAnchor="middle" fill="#FDE047" fontSize="15" fontWeight="bold">GATE 7B · BOARDING</text>
          <text x="632" y="186" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontWeight="bold">AI-402 · 11:20 AM · ON TIME</text>
          {/* Moving luggage cart */}
          {anim && (
            <g opacity="0.45">
              <rect x="0" y="198" width="28" height="16" rx="3" fill="#F59E0B" />
              <circle cx="6" cy="218" r="4" fill="#1E293B" />
              <circle cx="22" cy="218" r="4" fill="#1E293B" />
              <animateTransform attributeName="transform" type="translate" from="-40 0" to="830 0" dur="24s" repeatCount="indefinite" />
            </g>
          )}
        </>
      )}

      {scene.id === 'birthday_party' && (
        <>
          <path d="M0 78 Q120 120 240 78 Q360 120 480 78 Q600 120 800 84" fill="none" stroke="#F43F5E" strokeWidth="4" />
          {[
            { cx: 120, cy: 148, fill: '#F43F5E', dy: '-10' },
            { cx: 175, cy: 132, fill: '#FACC15', dy: '-14' },
            { cx: 625, cy: 140, fill: '#38BDF8', dy: '-12' },
            { cx: 682, cy: 158, fill: '#A855F7', dy: '-9' },
          ].map((b, i) => (
            <g key={i}>
              <circle cx={b.cx} cy={b.cy} r="22" fill={b.fill} opacity="0.88" />
              <line x1={b.cx} y1={b.cy + 22} x2={b.cx} y2="225" stroke="#94A3B8" strokeWidth="2" />
              {anim && (
                <animateTransform attributeName="transform" type="translate" values={`0 0; 0 ${b.dy}; 0 0`} dur={`${3 + i * 0.6}s`} repeatCount="indefinite" />
              )}
            </g>
          ))}
        </>
      )}

      {scene.id === 'classroom' && (
        <>
          <rect x="65" y="136" width="215" height="82" rx="6" fill="#065F46" stroke="#78350F" strokeWidth="5" />
          <text x="172" y="166" textAnchor="middle" fill="#FEF9C3" fontSize="13" fontWeight="bold">GOOD MORNING!</text>
          <text x="172" y="186" textAnchor="middle" fill="#CCFBF1" fontSize="11">Speak politely &amp; clearly</text>
          <circle cx="660" cy="108" r="24" fill="#FDE047" opacity="0.55" />
        </>
      )}

      {scene.id === 'police_help' && (
        <>
          <rect x="62" y="142" width="195" height="58" rx="6" fill="#1E3A8A" stroke="#FDE047" strokeWidth="2.5" />
          <text x="159" y="167" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="bold">CITIZEN HELP DESK</text>
          <text x="159" y="185" textAnchor="middle" fill="#E0F2FE" fontSize="10" fontWeight="bold">LOST &amp; FOUND · SAFE</text>
        </>
      )}

      {scene.id === 'college_admission' && (
        <>
          <rect x="62" y="142" width="205" height="62" rx="8" fill="#1E3A8A" />
          <text x="164" y="168" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="bold">ADMISSIONS DESK</text>
          <text x="164" y="187" textAnchor="middle" fill="#DBEAFE" fontSize="10" fontWeight="bold">SCHOLARSHIPS OPEN</text>
          <rect x="575" y="144" width="150" height="72" rx="6" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="2.5" />
          <text x="650" y="176" textAnchor="middle" fill="#1E3A8A" fontSize="12" fontWeight="bold">CAMPUS</text>
          <text x="650" y="194" textAnchor="middle" fill="#F59E0B" fontSize="11" fontWeight="bold">TOURS 10 AM</text>
        </>
      )}

      {scene.id === 'job_interview' && (
        <>
          {/* City skyline outside window */}
          <rect x="48" y="88" width="210" height="128" rx="8" fill="#C7D2FE" stroke="#4338CA" strokeWidth="3" />
          <rect x="64" y="146" width="32" height="70" fill="#6366F1" opacity="0.6" />
          <rect x="108" y="120" width="38" height="96" fill="#4F46E5" opacity="0.65" />
          <rect x="160" y="138" width="36" height="78" fill="#6366F1" opacity="0.55" />
          <rect x="580" y="144" width="150" height="58" rx="8" fill="#312E81" />
          <text x="655" y="178" textAnchor="middle" fill="#E0E7FF" fontSize="13" fontWeight="bold">INTERVIEW ROOM</text>
        </>
      )}

      {scene.id === 'tourist_info' && (
        <>
          <rect x="62" y="140" width="190" height="74" rx="8" fill="#065F46" stroke="#FDE68A" strokeWidth="2.5" />
          <text x="157" y="166" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="bold">CITY MAP &amp; INFO</text>
          <circle cx="122" cy="190" r="5" fill="#F43F5E" />
          <circle cx="188" cy="186" r="5" fill="#38BDF8" />
          <line x1="122" y1="190" x2="188" y2="186" stroke="#FDE68A" strokeWidth="2" strokeDasharray="4 4" />
        </>
      )}

      {scene.id === 'asking_directions' && (
        <>
          <rect x="118" y="108" width="12" height="124" fill="#475569" />
          <rect x="74" y="118" width="108" height="26" rx="4" fill="#0284C7" />
          <text x="128" y="136" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold">PARK →</text>
          <rect x="68" y="149" width="114" height="26" rx="4" fill="#059669" />
          <text x="125" y="167" textAnchor="middle" fill="#FEF08A" fontSize="11" fontWeight="bold">← LIBRARY</text>
          {/* Animated cloud */}
          <ellipse cx="640" cy="68" rx="42" ry="16" fill="#FFFFFF" opacity="0.82">
            {anim && <animate attributeName="cx" values="640;560;640" dur="18s" repeatCount="indefinite" />}
          </ellipse>
        </>
      )}

      {scene.id === 'meeting_friends' && (
        <>
          <circle cx="140" cy="150" r="46" fill="#10B981" opacity="0.65" />
          <rect x="132" y="190" width="16" height="42" fill="#78350F" />
          <circle cx="670" cy="144" r="52" fill="#059669" opacity="0.6" />
          <rect x="662" y="190" width="16" height="42" fill="#78350F" />
          <circle cx="400" cy="66" r="24" fill="#FDE047" opacity="0.7" />
        </>
      )}

      {/* Existing rich scenes: bookshop, post_office, library, bank, hotel */}
      {scene.id === 'bookshop' && (
        <>
          <rect x="65" y="128" width="175" height="98" rx="6" fill="#9A3412" opacity="0.22" />
          <rect x="82" y="144" width="18" height="32" rx="2" fill="#F59E0B" />
          <rect x="104" y="138" width="18" height="38" rx="2" fill="#10B981" />
          <rect x="126" y="148" width="18" height="28" rx="2" fill="#3B82F6" />
          <rect x="560" y="128" width="175" height="98" rx="6" fill="#9A3412" opacity="0.22" />
          <rect x="580" y="144" width="22" height="34" rx="2" fill="#EC4899" />
          <rect x="608" y="138" width="22" height="40" rx="2" fill="#8B5CF6" />
        </>
      )}
      {scene.id === 'post_office' && (
        <>
          <rect x="85" y="146" width="150" height="58" rx="6" fill="#991B1B" />
          <text x="160" y="180" textAnchor="middle" fill="#FEF08A" fontSize="15" fontWeight="bold">SPEED POST</text>
          <rect x="595" y="140" width="54" height="84" rx="14" fill="#DC2626" />
          <rect x="606" y="160" width="32" height="8" rx="2" fill="#1E293B" />
        </>
      )}
      {scene.id === 'library' && (
        <>
          <rect x="75" y="120" width="150" height="106" rx="6" fill="#0F766E" opacity="0.22" />
          <rect x="575" y="120" width="150" height="106" rx="6" fill="#0F766E" opacity="0.22" />
          <rect x="100" y="145" width="16" height="30" rx="2" fill="#0D9488" />
          <rect x="120" y="140" width="16" height="35" rx="2" fill="#F59E0B" />
          <rect x="140" y="148" width="16" height="27" rx="2" fill="#6366F1" />
          <rect x="600" y="140" width="16" height="35" rx="2" fill="#EC4899" />
          <rect x="620" y="146" width="16" height="29" rx="2" fill="#14B8A6" />
        </>
      )}
      {scene.id === 'bank' && (
        <>
          <rect x="92" y="145" width="145" height="82" rx="6" fill="#CBD5E1" />
          <rect x="560" y="145" width="155" height="52" rx="6" fill="#1E293B" />
          <text x="637" y="177" textAnchor="middle" fill="#38BDF8" fontSize="15" fontWeight="bold">COUNTER 02</text>
        </>
      )}
      {scene.id === 'hotel' && (
        <>
          <circle cx="400" cy="60" r="18" fill="#FDE68A" opacity="0.6" />
          <rect x="90" y="140" width="160" height="90" rx="8" fill="#6B21A8" opacity="0.18" />
          <rect x="550" y="140" width="160" height="90" rx="8" fill="#6B21A8" opacity="0.18" />
        </>
      )}
    </g>
  );
}
