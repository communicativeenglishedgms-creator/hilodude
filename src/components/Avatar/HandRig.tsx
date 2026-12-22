import {
  pointsToSmoothClosedPath,
  type MorphedHandGeometry,
} from './handShapeKeys';
import type { JudgePalette } from './judgeRigData';

interface HandRigProps {
  side: 'left' | 'right';
  geometry: MorphedHandGeometry;
  palette: JudgePalette;
  uid: string;
  showPen?: boolean;
  showGlass?: boolean;
  showPage?: boolean;
  isFemale?: boolean;
  handArtUrl?: string | null;
}

/**
 * Shape-key morphed hand renderer.
 * Draws ONE smooth Catmull-Rom bezier silhouette (palm + 4 fingers) plus a separate
 * smooth thumb path, 3-tone skin shading, inter-finger ambient shadows, lit-edge rim,
 * knuckle creases, tendon/vein hints, and subtle translucent nails.
 * Zero rigid segment circles, zero sausage joints.
 */
export function HandRig({
  side,
  geometry,
  palette,
  uid,
  showPen = false,
  showGlass = false,
  showPage = false,
  isFemale = false,
  handArtUrl = null,
}: HandRigProps) {
  const isRight = side === 'right';
  const mirrorX = isRight ? -1 : 1; // thumb faces inward toward torso centerline
  const scale = geometry.scale;
  const gradId = `shSkin-${side}-${uid}`;
  const thumbGradId = `shThumb-${side}-${uid}`;
  const shadeGradId = `shShade-${side}-${uid}`;

  const bodyPath = pointsToSmoothClosedPath(geometry.body);
  const thumbPath = pointsToSmoothClosedPath(geometry.thumb);

  // Extract fingertip / knuckle reference coords directly from vertex layout
  const littleTip = geometry.body[7];
  const ringTip = geometry.body[13];
  const middleTip = geometry.body[19];
  const indexTip = geometry.body[25];

  const littleBase = geometry.body[4];
  const ringBase = geometry.body[10];
  const middleBase = geometry.body[16];
  const indexBase = geometry.body[22];

  const fingerTips = [
    { tip: littleTip, base: littleBase, rx: 6.5, ry: 8.5 },
    { tip: ringTip, base: ringBase, rx: 7.5, ry: 10 },
    { tip: middleTip, base: middleBase, rx: 8.2, ry: 11 },
    { tip: indexTip, base: indexBase, rx: 7.8, ry: 10.2 },
  ];

  // Subtle inter-finger shadow valleys
  const valleys = [
    geometry.body[9], // little-ring
    geometry.body[15], // ring-middle
    geometry.body[21], // middle-index
  ];

  const shouldDrawPen = showPen || geometry.prop === 'pen';
  const shouldDrawGlass = showGlass || geometry.prop === 'glass';
  const shouldDrawPage = showPage || geometry.prop === 'page';

  // Optional custom raster art pack override (Section 1: /public/judges/<id>/hands/*.webp)
  if (handArtUrl) {
    return (
      <g
        data-part={`${side}-hand`}
        data-pose={geometry.targetId}
        transform={`scale(${(mirrorX * scale).toFixed(3)}, ${scale.toFixed(3)}) rotate(${geometry.wristRollDeg.toFixed(1)})`}
      >
        <image href={handArtUrl} x="-140" y="-340" width="280" height="360" />
      </g>
    );
  }

  return (
    <g
      data-part={`${side}-hand`}
      data-pose={geometry.targetId}
      transform={`scale(${(mirrorX * scale).toFixed(3)}, ${scale.toFixed(3)}) rotate(${geometry.wristRollDeg.toFixed(1)})`}
    >
      <defs>
        {/* 3-tone directional skin gradient (warm key light upper-left) */}
        <linearGradient id={gradId} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={palette.skinHighlight} />
          <stop offset="48%" stopColor={palette.skinBase} />
          <stop offset="100%" stopColor={palette.skinShadow} />
        </linearGradient>
        <linearGradient id={thumbGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.skinHighlight} />
          <stop offset="56%" stopColor={palette.skinBase} />
          <stop offset="100%" stopColor={palette.skinDeepShadow} />
        </linearGradient>
        <radialGradient id={shadeGradId} cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor={palette.skinHighlight} stopOpacity="0.26" />
          <stop offset="70%" stopColor={palette.skinBase} stopOpacity="0" />
          <stop offset="100%" stopColor={palette.skinDeepShadow} stopOpacity="0.24" />
        </radialGradient>
      </defs>

      {/* Water glass held cleanly behind fingers & wrapped by opposing thumb */}
      {shouldDrawGlass && (
        <g data-prop="water-glass" transform="translate(26, -158)">
          <path
            d="M -52 -84 L 52 -84 L 42 86 L -42 86 Z"
            fill="#CFE8F8"
            fillOpacity="0.44"
            stroke="#EEF7FC"
            strokeWidth="3.5"
            strokeOpacity="0.78"
          />
          <path d="M -45 -8 L 45 -8 L 38 78 L -38 78 Z" fill="#82C2E8" fillOpacity="0.46" />
          <ellipse cx="0" cy="-84" rx="52" ry="12" fill="#E6F4FC" fillOpacity="0.34" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth="2.5" />
          <line x1="-28" y1="-66" x2="-22" y2="66" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="5.5" strokeLinecap="round" />
        </g>
      )}

      {/* Corner of paper gently pinched during page turn */}
      {shouldDrawPage && (
        <g data-prop="paper-corner" transform="translate(66, -242) rotate(-18)">
          <path
            d="M -18 -34 Q 34 -42 86 -16 L 96 76 Q 30 62 -24 72 Z"
            fill="#F6F1E4"
            stroke="#C7BAA2"
            strokeWidth="2.4"
          />
          <line x1="2" y1="-6" x2="64" y2="6" stroke="#9B8E7A" strokeWidth="2.2" opacity="0.5" />
          <line x1="4" y1="16" x2="66" y2="28" stroke="#9B8E7A" strokeWidth="2.2" opacity="0.42" />
        </g>
      )}

      {/* 1. Unified Smooth Silhouette (Back/Palm + 4 Fingers) */}
      <path d={bodyPath} fill={`url(#${gradId})`} />
      <path d={bodyPath} fill={`url(#${shadeGradId})`} />

      {/* Subtle lit-edge rim light along left contour */}
      <path
        d={bodyPath}
        fill="none"
        stroke={palette.skinHighlight}
        strokeWidth="2.4"
        strokeOpacity="0.32"
      />
      {/* Shadow contour on outer ulnar edge */}
      <path
        d={bodyPath}
        fill="none"
        stroke={palette.skinDeepShadow}
        strokeWidth="1.8"
        strokeOpacity="0.28"
      />

      {/* Soft inter-finger ambient shadow valleys */}
      {valleys.map((v, i) => (
        <ellipse
          key={`val-${i}`}
          cx={v.x}
          cy={v.y + 18}
          rx={5.5}
          ry={34}
          fill={palette.skinDeepShadow}
          opacity="0.20"
        />
      ))}

      {/* Back-of-hand anatomy: subtle metacarpal tendons & knuckle wrinkles */}
      {geometry.showVeinHints && (
        <g opacity="0.22" strokeLinecap="round" fill="none">
          <path
            d={`M -28 -26 Q -38 -96 ${littleBase.x + 8} ${littleBase.y + 16}`}
            stroke={palette.skinHighlight}
            strokeWidth="4.2"
          />
          <path
            d={`M -8 -22 Q -14 -102 ${ringBase.x + 12} ${ringBase.y + 14}`}
            stroke={palette.skinHighlight}
            strokeWidth="4.8"
          />
          <path
            d={`M 10 -20 Q 12 -106 ${middleBase.x + 14} ${middleBase.y + 12}`}
            stroke={palette.skinHighlight}
            strokeWidth="5.2"
          />
          <path
            d={`M 28 -24 Q 36 -104 ${indexBase.x + 14} ${indexBase.y + 14}`}
            stroke={palette.skinHighlight}
            strokeWidth="4.5"
          />
          {/* Faint blue-grey dorsal vein hint */}
          <path
            d="M -2 -34 Q 16 -84 26 -134"
            stroke="#5D6F7A"
            strokeWidth="2.8"
            opacity="0.45"
          />
        </g>
      )}

      {/* Subtle knuckle wrinkle arcs */}
      {geometry.view === 'back' && (
        <g stroke={palette.skinShadow} strokeWidth="2.2" strokeOpacity="0.34" fill="none" strokeLinecap="round">
          {fingerTips.map((f, i) => {
            const mx = (f.base.x + f.tip.x) * 0.52;
            const my = (f.base.y + f.tip.y) * 0.52;
            return (
              <path
                key={`kn-${i}`}
                d={`M ${(mx - 9).toFixed(1)} ${(my + 2).toFixed(1)} Q ${mx.toFixed(1)} ${(my - 4).toFixed(1)} ${(mx + 9).toFixed(1)} ${(my + 2).toFixed(1)}`}
              />
            );
          })}
        </g>
      )}

      {/* Palm creases for open-palm & side views */}
      {geometry.showPalmCreases && (
        <g stroke={palette.skinDeepShadow} strokeWidth="2.6" strokeOpacity="0.24" fill="none" strokeLinecap="round">
          {/* Life line */}
          <path d="M 48 -142 Q 10 -106 8 -34" />
          {/* Heart & head lines */}
          <path d="M -52 -128 Q -6 -138 38 -118" />
          <path d="M -38 -96 Q 6 -104 42 -82" />
        </g>
      )}

      {/* Subtle translucent nails when viewing back/side */}
      {geometry.showNails &&
        fingerTips.map((f, i) => {
          const dx = f.tip.x - f.base.x;
          const dy = f.tip.y - f.base.y;
          const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          return (
            <ellipse
              key={`nail-${i}`}
              cx={f.tip.x - dx * 0.08}
              cy={f.tip.y - dy * 0.06}
              rx={f.rx}
              ry={f.ry}
              fill="#F5E5DA"
              stroke={palette.skinShadow}
              strokeOpacity="0.22"
              strokeWidth="1.2"
              opacity={isFemale ? '0.48' : '0.32'}
              transform={`rotate(${ang.toFixed(1)} ${f.tip.x.toFixed(1)} ${f.tip.y.toFixed(1)})`}
            />
          );
        })}

      {/* Pen placed cleanly inside tripod grip */}
      {shouldDrawPen && (
        <g data-prop="pen" transform="translate(68, -214) rotate(36)">
          <rect x="-8" y="-128" width="16" height="196" rx="6" fill="#1E293B" />
          <rect x="-8" y="34" width="16" height="12" fill={palette.metal} />
          <polygon points="-8,68 8,68 0,104" fill="#D4B26A" />
          <polygon points="-3,88 3,88 0,104" fill="#111827" />
          <line x1="-3" y1="-116" x2="-3" y2="24" stroke="#94A3B8" strokeWidth="2.5" opacity="0.45" />
        </g>
      )}

      {/* 2. Separate Smooth Thumb Path (opposing contour + thenar shading) */}
      <path d={thumbPath} fill={`url(#${thumbGradId})`} />
      <path
        d={thumbPath}
        fill="none"
        stroke={palette.skinDeepShadow}
        strokeWidth="2.0"
        strokeOpacity="0.30"
      />
      {geometry.showNails && (
        <ellipse
          cx={geometry.thumb[4].x - 2}
          cy={geometry.thumb[4].y + 8}
          rx={8.5}
          ry={10.5}
          fill="#F5E5DA"
          opacity={isFemale ? '0.44' : '0.28'}
          transform={`rotate(${geometry.view === 'back' ? 18 : -16} ${geometry.thumb[4].x.toFixed(1)} ${(geometry.thumb[4].y + 8).toFixed(1)})`}
        />
      )}

      {/* Thenar thumb-pad soft highlight */}
      <ellipse
        cx="46"
        cy="-46"
        rx="28"
        ry="38"
        fill={palette.skinHighlight}
        opacity="0.18"
      />

      {/* Crisp shirt cuff edge tucked smoothly over wrist */}
      <g data-part={`${side}-cuff-${uid}`}>
        <rect
          x="-58"
          y="4"
          width="116"
          height="28"
          rx="6"
          fill={isFemale ? palette.shirt : '#F3F5F8'}
          stroke="#CBD5E1"
          strokeWidth="2.2"
        />
        <circle cx="-38" cy="18" r="3.6" fill="#CBD5E1" />
        <rect x="-64" y="20" width="128" height="24" rx="7" fill={palette.suitMid} />
      </g>
    </g>
  );
}
