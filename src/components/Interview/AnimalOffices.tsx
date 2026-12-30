import type { AnimalId } from '@/src/constants/animalCast';

interface OfficeTheme {
  wallTop: string;
  wallMid: string;
  wallBot: string;
  panel: string;
  panelBorder: string;
  dado: string;
  crown: string;
  chairBase: string;
  chairDark: string;
  chairRim: string;
  deskTop: string;
  deskMid: string;
  deskFront: string;
  deskEdge: string;
  windowSkyTop: string;
  windowSkyBot: string;
  curtain: string;
  foliage: string;
  lampShade: string;
  cupColor: string;
  drinkColor: string;
}

const OFFICE_THEMES: Record<AnimalId, OfficeTheme> = {
  hoot: {
    wallTop: '#3E2B20', wallMid: '#302017', wallBot: '#1E130D',
    panel: '#4B3325', panelBorder: '#614533', dado: '#5C3F2D', crown: '#543928',
    chairBase: '#6E2823', chairDark: '#3A1110', chairRim: '#A55148',
    deskTop: '#905B32', deskMid: '#6E4220', deskFront: '#4E2D15', deskEdge: '#A97347',
    windowSkyTop: '#F3D298', windowSkyBot: '#AE9773', curtain: '#6E2623', foliage: '#5D6E48',
    lampShade: '#206844', cupColor: '#F8F1E4', drinkColor: '#7B4622',
  },
  zara: {
    wallTop: '#F2E7D8', wallMid: '#E6D6C0', wallBot: '#D1BC9F',
    panel: '#F8F1E6', panelBorder: '#CCB69A', dado: '#C4A886', crown: '#B79772',
    chairBase: '#1F6A73', chairDark: '#124047', chairRim: '#4FA0A8',
    deskTop: '#C59B6D', deskMid: '#9B7249', deskFront: '#6F4F30', deskEdge: '#DFBD95',
    windowSkyTop: '#CBE6F5', windowSkyBot: '#F7D8A8', curtain: '#D97B48', foliage: '#4F7A52',
    lampShade: '#D9642B', cupColor: '#FFFFFF', drinkColor: '#3D2212',
  },
  tara: {
    wallTop: '#D6E2D5', wallMid: '#BDD0BE', wallBot: '#94AD96',
    panel: '#E3ECE2', panelBorder: '#8EA690', dado: '#7C947E', crown: '#6F8871',
    chairBase: '#B07D52', chairDark: '#734E2E', chairRim: '#D8AB81',
    deskTop: '#A67346', deskMid: '#7C522E', deskFront: '#53351C', deskEdge: '#C7976A',
    windowSkyTop: '#DFF1EE', windowSkyBot: '#F4E5BC', curtain: '#E8ECE3', foliage: '#3B6E47',
    lampShade: '#2C7A70', cupColor: '#F5EDE0', drinkColor: '#8B5E2D',
  },
  bruno: {
    wallTop: '#EED9B8', wallMid: '#DFC397', wallBot: '#BFA072',
    panel: '#F5E5C9', panelBorder: '#C19D6A', dado: '#9E7948', crown: '#8D693C',
    chairBase: '#2E476B', chairDark: '#1A2B45', chairRim: '#5B7BA8',
    deskTop: '#AC713B', deskMid: '#865326', deskFront: '#593617', deskEdge: '#D29B65',
    windowSkyTop: '#BAE0F7', windowSkyBot: '#FBE3B5', curtain: '#B84B32', foliage: '#4E8242',
    lampShade: '#D1932C', cupColor: '#DBEAFE', drinkColor: '#6EB5E5',
  },
  misha: {
    wallTop: '#333036', wallMid: '#262329', wallBot: '#19171B',
    panel: '#3D3941', panelBorder: '#57515E', dado: '#4A444F', crown: '#453F4A',
    chairBase: '#1F5C4A', chairDark: '#0F3328', chairRim: '#4B8E7A',
    deskTop: '#ECEAE5', deskMid: '#CFCBC2', deskFront: '#2B2830', deskEdge: '#F9F8F5',
    windowSkyTop: '#B4C7DC', windowSkyBot: '#E6CFAF', curtain: '#692136', foliage: '#3A5E46',
    lampShade: '#8E2540', cupColor: '#F9F8F5', drinkColor: '#2B180E',
  },
  leo: {
    wallTop: '#2E221D', wallMid: '#241A15', wallBot: '#160F0C',
    panel: '#3E2C24', panelBorder: '#694D38', dado: '#523A2B', crown: '#4D3628',
    chairBase: '#1D3354', chairDark: '#0E1B2F', chairRim: '#4D6D9C',
    deskTop: '#7D4B28', deskMid: '#583217', deskFront: '#381E0D', deskEdge: '#9E693F',
    windowSkyTop: '#F0CA8C', windowSkyBot: '#947B5B', curtain: '#1E3354', foliage: '#4D5C3B',
    lampShade: '#B6862D', cupColor: '#E5EBF2', drinkColor: '#9ED2F0',
  },
  pip: {
    wallTop: '#EAE2CE', wallMid: '#DDD1B8', wallBot: '#BFB094',
    panel: '#F4EDE0', panelBorder: '#B7A484', dado: '#9D8662', crown: '#8A7350',
    chairBase: '#506B46', chairDark: '#304229', chairRim: '#84A377',
    deskTop: '#C49A6C', deskMid: '#9B7144', deskFront: '#6E4C2A', deskEdge: '#DFBD92',
    windowSkyTop: '#EBF2E4', windowSkyBot: '#F2E2BA', curtain: '#7D8E6D', foliage: '#47763E',
    lampShade: '#E0B96B', cupColor: '#E7E4D8', drinkColor: '#6E9A4E',
  },
};

/** Layer 1: Walls, shelving, window, drapes, and tufted chair. */
export function OfficeBackdropLayer({ animalId, uid }: { animalId: AnimalId; uid: string }) {
  const th = OFFICE_THEMES[animalId];
  return (
    <g id={`office-bg-${animalId}`} data-layer="chair">
      <defs>
        <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.wallTop} />
          <stop offset="56%" stopColor={th.wallMid} />
          <stop offset="100%" stopColor={th.wallBot} />
        </linearGradient>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.windowSkyTop} />
          <stop offset="100%" stopColor={th.windowSkyBot} />
        </linearGradient>
        <linearGradient id={`${uid}-chair`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={th.chairBase} />
          <stop offset="68%" stopColor={th.chairDark} />
          <stop offset="100%" stopColor="#140B0A" />
        </linearGradient>
        <linearGradient id={`${uid}-desk-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.deskTop} />
          <stop offset="100%" stopColor={th.deskMid} />
        </linearGradient>
        <linearGradient id={`${uid}-desk-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={th.deskMid} />
          <stop offset="100%" stopColor={th.deskFront} />
        </linearGradient>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5D783" />
          <stop offset="50%" stopColor="#C49134" />
          <stop offset="100%" stopColor="#7C5314" />
        </linearGradient>
        <radialGradient id={`${uid}-lamp-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE7AC" stopOpacity="0.44" />
          <stop offset="60%" stopColor="#F2B857" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#F2B857" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0B0705" floodOpacity="0.34" />
        </filter>
        <pattern id={`${uid}-plaster`} width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="7" r="0.9" fill="#FFFFFF" opacity="0.06" />
          <circle cx="19" cy="14" r="1.1" fill="#000000" opacity="0.06" />
          <circle cx="11" cy="23" r="0.8" fill="#FFFFFF" opacity="0.05" />
          <circle cx="24" cy="4" r="0.7" fill="#000000" opacity="0.05" />
        </pattern>
        <pattern id={`${uid}-wood-grain`} width="180" height="32" patternUnits="userSpaceOnUse">
          <path d="M 0 6 Q 45 2 90 7 T 180 6" fill="none" stroke="#2B1608" strokeOpacity="0.18" strokeWidth="1.2" />
          <path d="M 0 15 Q 50 19 100 14 T 180 15" fill="none" stroke="#FFF2D6" strokeOpacity="0.10" strokeWidth="1" />
          <path d="M 0 24 Q 40 20 85 26 T 180 24" fill="none" stroke="#2B1608" strokeOpacity="0.15" strokeWidth="1.3" />
          <ellipse cx="132" cy="18" rx="9" ry="2.2" fill="none" stroke="#2B1608" strokeOpacity="0.14" strokeWidth="1" />
        </pattern>
        <pattern id={`${uid}-chair-fabric`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 0 5 H 10 M 5 0 V 10" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="0.8" />
          <path d="M 0 0 L 10 10" stroke="#000000" strokeOpacity="0.05" strokeWidth="0.6" />
        </pattern>
        <radialGradient id={`${uid}-window-wash`} cx="90%" cy="22%" r="65%">
          <stop offset="0%" stopColor={th.windowSkyTop} stopOpacity="0.22" />
          <stop offset="55%" stopColor={th.windowSkyBot} stopOpacity="0.07" />
          <stop offset="100%" stopColor={th.windowSkyBot} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="-900" y="-220" width="3400" height="248" fill={th.wallBot} />
      <rect x="-900" y="24" width="3400" height="1156" fill={`url(#${uid}-wall)`} />
      <rect x="-900" y="24" width="3400" height="1156" fill={`url(#${uid}-plaster)`} />
      <rect x="-900" y="24" width="3400" height="620" fill={`url(#${uid}-window-wash)`} />
      <rect x="-900" y="0" width="3400" height="28" fill={th.crown} />
      <rect x="-900" y="28" width="3400" height="6" fill="#000000" opacity="0.22" />

      {[-760, -450, -140, 420, 700, 980, 1620, 1930, 2240].map((px) => (
        <g key={px}>
          <rect x={px} y="78" width="244" height="384" rx="4" fill={th.panel} stroke={th.panelBorder} strokeWidth="3" />
          <rect x={px + 18} y="96" width="208" height="348" rx="2" fill="none" stroke="#000000" strokeOpacity="0.16" strokeWidth="2.5" />
        </g>
      ))}

      <rect x="-900" y="486" width="3400" height="16" fill={th.dado} />
      <rect x="-900" y="502" width="3400" height="6" fill="#000000" opacity="0.22" />

      {[-420, 1680].map((sx, sideIdx) => (
        <g key={sx} opacity="0.92">
          <rect x={sx} y="66" width="300" height="572" rx="6" fill={th.deskFront} stroke={th.panelBorder} strokeWidth="4" />
          <rect x={sx + 16} y="82" width="268" height="540" fill="#18100C" opacity="0.72" />
          {[198, 326, 454, 582].map((sy) => (
            <rect key={sy} x={sx + 12} y={sy} width="276" height="13" fill={th.deskMid} />
          ))}
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3, 4, 5].map((b) => {
              const bx = sx + 26 + b * 40;
              const bh = 74 + ((b * 17 + row * 13 + sideIdx * 11) % 28);
              const by = 198 + row * 128 - bh;
              const palette = ['#7C2B28', '#294E3E', '#2B4263', '#B58336', '#5F3A52', '#CBB692'];
              return (
                <rect key={`${row}-${b}`} x={bx} y={by} width="30" height={bh} rx="2" fill={palette[(b + row + sideIdx) % palette.length]} opacity="0.86" />
              );
            })
          )}
        </g>
      ))}

      <g filter={`url(#${uid}-shadow)`}>
        <rect x="64" y="64" width="316" height="572" rx="8" fill={th.deskFront} stroke={th.panelBorder} strokeWidth="4.5" />
        <rect x="80" y="80" width="284" height="540" fill="#17110D" opacity="0.82" />
        {[198, 326, 454, 582].map((sy) => (
          <rect key={sy} x="78" y={sy} width="288" height="14" fill={th.deskMid} />
        ))}
        {[
          [94, 102, 24, 96, '#7C2B28'], [122, 114, 28, 84, '#294E3E'],
          [154, 96, 22, 102, '#2B4263'], [180, 118, 32, 80, '#B58336'],
          [216, 108, 26, 90, '#5F3A52'], [246, 112, 22, 86, '#D7C4A3'],
          [274, 120, 42, 78, '#6B3E26'],
          [206, 232, 24, 94, '#8A402A'], [234, 242, 28, 84, '#2E4F5E'],
          [266, 224, 26, 102, '#4A3623'], [296, 244, 24, 82, '#C99B43'],
          [94, 356, 28, 98, '#2C3F59'], [126, 370, 22, 84, '#8C5B2E'],
          [152, 348, 30, 106, '#5D2426'], [186, 366, 26, 88, '#3B634B'],
        ].map(([x, y, w, h, c], idx) => (
          <g key={idx}>
            <rect x={x as number} y={y as number} width={w as number} height={h as number} rx="2" fill={c as string} />
            <rect x={(x as number) + 4} y={(y as number) + 12} width={(w as number) - 8} height="2.5" fill="#F0D48A" opacity="0.5" />
          </g>
        ))}

        {animalId === 'bruno' ? (
          <g transform="translate(142 284)">
            <path d="M -22 42 L 22 42 L 10 30 L -10 30 Z" fill={`url(#${uid}-brass)`} />
            <path d="M -24 -12 L 24 -12 L 18 20 Q 0 32 -18 20 Z" fill={`url(#${uid}-brass)`} />
            <circle cx="40" cy="30" r="14" fill="#A8E03C" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        ) : animalId === 'zara' ? (
          <g transform="translate(140 282)">
            <rect x="-34" y="-34" width="68" height="46" rx="4" fill="#FFFDF8" stroke="#C49A6C" strokeWidth="2" />
            <rect x="-26" y="-26" width="52" height="18" rx="2" fill="#0F766E" />
            <circle cx="20" cy="32" r="14" fill="#D97B48" />
          </g>
        ) : animalId === 'pip' ? (
          <g transform="translate(142 288)">
            <rect x="-12" y="-34" width="10" height="72" rx="4" fill="#4D7F43" />
            <rect x="6" y="-18" width="10" height="56" rx="4" fill="#639856" />
          </g>
        ) : (
          <g transform="translate(142 278)">
            <path d="M -22 48 L 22 48 L 12 36 L -12 36 Z" fill={`url(#${uid}-brass)`} />
            <path d="M 0 36 L 0 24" stroke="#C9993B" strokeWidth="5" />
            <circle cx="0" cy="-6" r="32" fill="#3B6D67" stroke={`url(#${uid}-brass)`} strokeWidth="3.5" />
            <path d="M -18 -18 Q -4 -6 12 -22 M -20 6 Q 0 -4 18 12" stroke="#D9B675" strokeWidth="4" fill="none" opacity="0.65" />
          </g>
        )}
      </g>

      <g filter={`url(#${uid}-shadow)`}>
        {animalId === 'zara' ? (
          <g transform="translate(1058 148)">
            <rect x="0" y="0" width="176" height="148" rx="6" fill="#FAF6EE" stroke="#9C7B5A" strokeWidth="4" />
            <rect x="18" y="18" width="60" height="44" rx="2" fill="#FDE68A" />
            <rect x="92" y="24" width="64" height="50" rx="2" fill="#99F6E4" />
            <rect x="30" y="76" width="58" height="50" rx="2" fill="#FED7AA" />
            <circle cx="122" cy="108" r="22" fill="#C2410C" opacity="0.7" />
          </g>
        ) : animalId === 'misha' ? (
          <g transform="translate(1062 146)">
            <rect x="0" y="0" width="160" height="190" rx="2" fill="#1E1C21" stroke="#C49134" strokeWidth="4" />
            <rect x="14" y="14" width="132" height="162" fill="#F4F1EA" />
            <circle cx="80" cy="78" r="36" fill="#881337" opacity="0.88" />
            <path d="M 40 156 L 120 96 L 120 156 Z" fill="#1F5C4A" opacity="0.85" />
          </g>
        ) : animalId === 'bruno' ? (
          <g transform="translate(1056 160)">
            <polygon points="0,0 176,46 0,92" fill="#2E476B" stroke="#F4D37C" strokeWidth="4" />
            <text x="18" y="54" fill="#FFF8E6" fontFamily="Georgia, serif" fontSize="22" fontWeight="700">SPEAK UP</text>
          </g>
        ) : (
          <g>
            <g transform="translate(1062 146)">
              <rect x="0" y="0" width="166" height="126" rx="4" fill={th.deskFront} stroke={`url(#${uid}-brass)`} strokeWidth="4" />
              <rect x="12" y="12" width="142" height="102" fill="#F2E4C8" />
              <rect x="19" y="19" width="128" height="88" fill="none" stroke="#9B7544" strokeWidth="1.5" />
              <line x1="36" y1="38" x2="130" y2="38" stroke="#4B3828" strokeWidth="4" opacity="0.7" />
              <line x1="48" y1="54" x2="118" y2="54" stroke="#6E563F" strokeWidth="2.5" opacity="0.6" />
              <circle cx="116" cy="88" r="11" fill="#A02B2B" />
            </g>
            <g transform="translate(1084 298)">
              <rect x="0" y="0" width="122" height="146" rx="4" fill={th.deskFront} stroke={`url(#${uid}-brass)`} strokeWidth="4" />
              <rect x="10" y="10" width="102" height="126" fill="#EDE0C2" />
              <circle cx="61" cy="40" r="14" fill="none" stroke="#B48636" strokeWidth="3" />
              <line x1="28" y1="74" x2="94" y2="74" stroke="#4B3828" strokeWidth="3.5" opacity="0.65" />
              <line x1="34" y1="90" x2="88" y2="90" stroke="#6E563F" strokeWidth="2" opacity="0.5" />
              <circle cx="61" cy="118" r="9" fill="#C49134" />
            </g>
          </g>
        )}
      </g>

      <g id={`office-window-${animalId}`}>
        <path d="M 1300 472 L 1300 185 A 120 120 0 0 1 1540 185 L 1540 472 Z" fill={`url(#${uid}-sky)`} />
        <path d="M 1300 422 Q 1352 346 1412 396 Q 1472 326 1540 388 L 1540 472 L 1300 472 Z" fill={th.foliage} opacity="0.52" />
        {animalId === 'pip' && (
          <g fill="#3E6E3B" opacity="0.65">
            <rect x="1340" y="120" width="12" height="352" rx="4" />
            <rect x="1386" y="160" width="10" height="312" rx="4" />
            <rect x="1488" y="135" width="12" height="337" rx="4" />
          </g>
        )}
        <path d="M 1300 472 L 1300 185 A 120 120 0 0 1 1540 185 L 1540 472 Z" fill="none" stroke={th.deskFront} strokeWidth="15" />
        <line x1="1420" y1="68" x2="1420" y2="472" stroke={th.deskFront} strokeWidth="8" />
        <line x1="1300" y1="224" x2="1540" y2="224" stroke={th.deskFront} strokeWidth="7" />
        <line x1="1300" y1="348" x2="1540" y2="348" stroke={th.deskFront} strokeWidth="7" />
        <rect x="1282" y="468" width="276" height="22" rx="4" fill={th.deskMid} />
        <path d="M 1272 60 Q 1326 184 1296 472 L 1258 472 Q 1274 260 1258 60 Z" fill={th.curtain} />
        <path d="M 1568 60 Q 1514 184 1544 472 L 1582 472 Q 1566 260 1582 60 Z" fill={th.curtain} />
      </g>

      <ellipse cx="800" cy="640" rx="260" ry="38" fill="#0B0604" opacity="0.35" />

      {/* Chair behind character */}
      <g filter={`url(#${uid}-shadow)`}>
        <path d="M 556 322 Q 560 220 652 204 L 675 580 L 580 580 Q 542 440 556 322 Z" fill={th.chairDark} />
        <path d="M 1044 322 Q 1040 220 948 204 L 925 580 L 1020 580 Q 1058 440 1044 322 Z" fill={th.chairDark} />
        <path
          d="M 608 212 Q 800 164 992 212 Q 1022 390 1002 630 L 598 630 Q 578 390 608 212 Z"
          fill={`url(#${uid}-chair)`}
          stroke="#1C0D0C"
          strokeWidth="5"
        />
        <path
          d="M 608 212 Q 800 164 992 212 Q 1022 390 1002 630 L 598 630 Q 578 390 608 212 Z"
          fill={`url(#${uid}-chair-fabric)`}
          pointerEvents="none"
        />
        <path d="M 626 220 Q 800 182 974 220" fill="none" stroke={th.chairRim} strokeWidth="6" opacity="0.48" strokeLinecap="round" />
        {[
          [680, 290], [740, 250], [860, 250], [920, 290],
          [664, 372], [936, 372],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="5.5" fill="#180A09" stroke={th.chairRim} strokeWidth="1.4" opacity="0.7" />
        ))}
      </g>
    </g>
  );
}

/** Layer 4: Desk surface & front cabinetry (strictly BELOW resting hands & props). */
export function OfficeDeskLayer({ animalId, uid }: { animalId: AnimalId; uid: string }) {
  const th = OFFICE_THEMES[animalId];
  return (
    <g id={`office-desk-${animalId}`} data-layer="desk">
      <rect x="-900" y="622" width="3400" height="20" fill="#0B0604" opacity="0.26" />
      <rect x="-900" y="636" width="3400" height="84" fill={`url(#${uid}-desk-top)`} />
      <rect x="-900" y="636" width="3400" height="84" fill={`url(#${uid}-wood-grain)`} />
      <ellipse cx="800" cy="642" rx="180" ry="11" fill="#0B0604" opacity="0.28" />
      <g stroke="#000000" strokeOpacity="0.14" strokeWidth="2">
        <line x1="-800" y1="660" x2="2400" y2="660" />
        <line x1="-700" y1="688" x2="2300" y2="688" />
        <line x1="-850" y1="708" x2="2450" y2="708" />
      </g>
      <rect x="-900" y="716" width="3400" height="22" fill={th.deskFront} />
      <rect x="-900" y="716" width="3400" height="4" fill={th.deskEdge} opacity="0.62" />
      <rect x="-900" y="738" width="3400" height="442" fill={`url(#${uid}-desk-front)`} />
      <rect x="-900" y="738" width="3400" height="442" fill={`url(#${uid}-wood-grain)`} opacity="0.55" />
      {[-420, 90, 560, 1130, 1620].map((px, i) => (
        <rect
          key={px}
          x={px}
          y="766"
          width={i === 2 ? 480 : 380}
          height="108"
          rx="6"
          fill="#000000"
          fillOpacity="0.18"
          stroke={th.deskEdge}
          strokeOpacity="0.25"
          strokeWidth="2.5"
        />
      ))}
    </g>
  );
}

/** Layer 6: Desk foreground props (strictly AFTER resting hands so layer order is exact). */
export function OfficePropsLayer({
  animalId,
  name,
  uid,
  lampGlowRef,
  cupGroupRef,
  steamRef,
  quillRef,
}: {
  animalId: AnimalId;
  name: string;
  uid: string;
  lampGlowRef: React.RefObject<SVGCircleElement | null>;
  cupGroupRef: React.RefObject<SVGGElement | null>;
  steamRef: React.RefObject<SVGGElement | null>;
  quillRef: React.RefObject<SVGGElement | null>;
}) {
  const th = OFFICE_THEMES[animalId];
  return (
    <g id={`office-props-${animalId}`} data-layer="props">
      {/* Desk Lamp / Lantern */}
      <g transform="translate(278 654)">
        <circle ref={lampGlowRef} cx="20" cy="-76" r="150" fill={`url(#${uid}-lamp-halo)`} opacity="0.38" />
        <ellipse cx="0" cy="8" rx="68" ry="18" fill="#0B0604" opacity="0.38" />
        <ellipse cx="0" cy="2" rx="62" ry="16" fill={`url(#${uid}-brass)`} stroke="#5B3B0C" strokeWidth="2" />
        <path d="M 0 -4 L 0 -106 Q 0 -132 24 -132" fill="none" stroke={`url(#${uid}-brass)`} strokeWidth="14" strokeLinecap="round" />
        {animalId === 'pip' ? (
          <g transform="translate(26 -96)">
            <ellipse cx="0" cy="0" rx="34" ry="42" fill="#FFF2CA" stroke="#9C7A3C" strokeWidth="3" />
            <path d="M -26 -16 Q 0 -22 26 -16 M -30 4 Q 0 -2 30 4 M -22 24 Q 0 18 22 24" stroke="#B69350" strokeWidth="2" fill="none" opacity="0.6" />
          </g>
        ) : (
          <g>
            <path d="M -42 -112 Q 20 -166 90 -112 L 80 -80 Q 22 -102 -36 -80 Z" fill={th.lampShade} stroke="#14221C" strokeWidth="3" />
            <ellipse cx="24" cy="-84" rx="46" ry="9" fill="#FFEAA8" opacity="0.85" />
          </g>
        )}
      </g>

      {/* Stacked notepad & papers — seated cleanly to the right of resting hands */}
      <g transform="translate(1038 660)">
        <polygon points="-24,24 136,18 152,46 -8,52" fill="#0B0604" opacity="0.3" />
        <polygon points="-20,16 134,10 146,38 -8,44" fill="#EFE4CC" stroke="#B7A384" strokeWidth="1.5" />
        <polygon points="-14,6 140,0 150,28 -4,34" fill="#FAF2E2" stroke="#C4B191" strokeWidth="1.5" />
        <g stroke="#8E795E" strokeWidth="2" opacity="0.52">
          <line x1="12" y1="12" x2="116" y2="9" />
          <line x1="16" y1="20" x2="100" y2="17" />
          <line x1="18" y1="27" x2="120" y2="24" />
        </g>
      </g>

      {/* Animated writing quill/pen */}
      <g ref={quillRef} opacity="0">
        <g transform="translate(1078 652) rotate(-28)">
          <path d="M 0 0 Q -12 -46 6 -92 Q 30 -50 12 0 Z" fill="#F8F1E1" stroke="#C6B598" strokeWidth="2" />
          <path d="M 6 -92 L 2 24" stroke="#8C6238" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="0,20 4,20 2,34" fill="#2C1D13" />
        </g>
      </g>

      {/* Drink cup / mug / glass */}
      <g ref={cupGroupRef}>
        <g transform="translate(1306 670)">
          <ellipse cx="0" cy="16" rx="46" ry="12" fill="#0B0604" opacity="0.36" />
          <ellipse cx="0" cy="10" rx="42" ry="10" fill={th.cupColor} stroke="#A89F92" strokeWidth="1.8" />
          <path d="M -27 -24 L 27 -24 L 21 10 Q 0 18 -21 10 Z" fill={th.cupColor} stroke="#A89F92" strokeWidth="1.8" />
          <path d="M 24 -16 Q 46 -16 42 0 Q 38 8 21 4" fill="none" stroke={th.cupColor} strokeWidth="6" />
          <ellipse cx="0" cy="-24" rx="26" ry="5.5" fill={th.drinkColor} />
          <g ref={steamRef} stroke="#FFF7E8" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.28">
            <path d="M -9 -34 Q -16 -52 -7 -70" />
            <path d="M 7 -36 Q 15 -54 7 -72" />
          </g>
        </g>
      </g>

      {/* Brass nameplate on desk front below hands */}
      <g transform="translate(800 726)">
        <polygon points="-122,18 122,18 108,-14 -108,-14" fill="#24140B" stroke={`url(#${uid}-brass)`} strokeWidth="2.8" />
        <polygon points="-110,11 110,11 98,-9 -98,-9" fill={`url(#${uid}-brass)`} opacity="0.16" />
        <text
          x="0"
          y="7"
          textAnchor="middle"
          fill="#F5D67F"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="21"
          fontWeight="700"
          letterSpacing="3"
        >
          {name.toUpperCase()}
        </text>
      </g>
    </g>
  );
}
