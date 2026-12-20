import { HAND_METRICS, type FingerJointAngles, type HandPoseAngles, type JudgePalette } from './judgeRigData';

interface HandRigProps {
  side: 'left' | 'right';
  pose: HandPoseAngles;
  palette: JudgePalette;
  uid: string;
  showPen?: boolean;
  showGlass?: boolean;
  isFemale?: boolean;
}

function clampJoint(deg: number): number {
  return Math.max(HAND_METRICS.jointMinDeg, Math.min(HAND_METRICS.jointMaxDeg, deg));
}

// Renders one anatomically proportioned 3-segment finger with rounded tip, subtle nail, and shadow side
function FingerChain({
  name,
  x,
  y,
  scale,
  baseW,
  tipW,
  angles,
  palette,
  mirror,
}: {
  name: 'index' | 'middle' | 'ring' | 'little';
  x: number;
  y: number;
  scale: number;
  baseW: number;
  tipW: number;
  angles: FingerJointAngles;
  palette: JudgePalette;
  mirror: number;
}) {
  const l1 = HAND_METRICS.proximalLen * scale;
  const l2 = HAND_METRICS.middleLen * scale;
  const l3 = HAND_METRICS.distalLen * scale;

  const mcp = clampJoint(angles.mcp);
  const pip = clampJoint(angles.pip);
  const dip = clampJoint(angles.dip);

  // Subtle foreshortening when finger curls toward the viewer
  const f1 = Math.max(0.55, Math.cos((mcp * Math.PI) / 180));
  const f2 = Math.max(0.45, Math.cos((pip * Math.PI) / 180));
  const f3 = Math.max(0.4, Math.cos((dip * Math.PI) / 180));

  const splayDeg = angles.splay * mirror;
  const curlShift = (mcp + pip * 0.4) * 0.04;
  const w1 = baseW;
  const w2 = (baseW + tipW) * 0.5;
  const w3 = tipW;

  const h1 = l1 * f1;
  const h2 = l2 * f2;
  const h3 = l3 * f3;

  return (
    <g
      data-finger={name}
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${splayDeg.toFixed(1)})`}
    >
      {/* Inter-finger ambient shadow cast onto adjacent palm */}
      <ellipse cx={mirror * 2.5} cy={-h1 * 0.35} rx={w1 * 0.65} ry={h1 * 0.55} fill={palette.skinDeepShadow} opacity="0.16" />

      {/* Proximal segment (joint pivot at 0,0) */}
      <g transform={`translate(0, 0)`}>
        <path
          d={`M ${-w1 / 2} 2 L ${-w2 / 2} ${-h1} A ${w2 / 2} ${w2 * 0.45} 0 0 1 ${w2 / 2} ${-h1} L ${w1 / 2} 2 Z`}
          fill={`url(#skinHand-${mirror < 0 ? 'L' : 'R'})`}
        />
        {/* Shadow-side 2u contour */}
        <path
          d={`M ${mirror > 0 ? w1 / 2 : -w1 / 2} 1 L ${mirror > 0 ? w2 / 2 : -w2 / 2} ${-h1}`}
          fill="none"
          stroke={palette.skinDeepShadow}
          strokeWidth="2"
          strokeOpacity="0.48"
        />
        {/* Knuckle crease */}
        <path
          d={`M ${-w2 * 0.35} ${-h1 * 0.92} Q 0 ${-h1 * 0.85} ${w2 * 0.35} ${-h1 * 0.92}`}
          fill="none"
          stroke={palette.skinShadow}
          strokeWidth="1.2"
          strokeOpacity="0.4"
        />

        {/* Middle segment (joint pivot at 0, -h1) */}
        <g transform={`translate(${(curlShift * mirror * 0.4).toFixed(1)}, ${(-h1).toFixed(1)}) rotate(${(pip * 0.08 * mirror).toFixed(1)})`}>
          <path
            d={`M ${-w2 / 2} 2 L ${-w3 / 2} ${-h2} A ${w3 / 2} ${w3 * 0.45} 0 0 1 ${w3 / 2} ${-h2} L ${w2 / 2} 2 Z`}
            fill={palette.skinBase}
          />
          <path
            d={`M ${mirror > 0 ? w2 / 2 : -w2 / 2} 1 L ${mirror > 0 ? w3 / 2 : -w3 / 2} ${-h2}`}
            fill="none"
            stroke={palette.skinDeepShadow}
            strokeWidth="2"
            strokeOpacity="0.45"
          />

          {/* Distal segment + subtle rounded fingernail hint */}
          <g transform={`translate(0, ${(-h2).toFixed(1)}) rotate(${(dip * 0.06 * mirror).toFixed(1)})`}>
            <path
              d={`M ${-w3 / 2} 2 L ${-w3 * 0.44} ${-h3 * 0.72} Q 0 ${-h3 - 2} ${w3 * 0.44} ${-h3 * 0.72} L ${w3 / 2} 2 Z`}
              fill={palette.skinMid}
            />
            <path
              d={`M ${mirror > 0 ? w3 / 2 : -w3 / 2} 1 L ${mirror > 0 ? w3 * 0.44 : -w3 * 0.44} ${-h3 * 0.72}`}
              fill="none"
              stroke={palette.skinDeepShadow}
              strokeWidth="1.8"
              strokeOpacity="0.42"
            />
            {/* Faint translucent fingernail */}
            <rect
              x={-w3 * 0.30}
              y={-h3 * 0.92}
              width={w3 * 0.60}
              height={Math.max(4, h3 * 0.45)}
              rx={w3 * 0.25}
              fill="#F5E5DA"
              opacity="0.32"
            />
          </g>
        </g>
      </g>
    </g>
  );
}

export function HandRig({ side, pose, palette, uid, showPen = false, showGlass = false, isFemale = false }: HandRigProps) {
  const mirror = side === 'right' ? -1 : 1; // thumb points inward toward chest center
  const pw = HAND_METRICS.palmWidth; // 70
  const ph = HAND_METRICS.palmHeight; // 78
  const ww = HAND_METRICS.wristWidth; // 52

  const thumbCmc = clampJoint(pose.thumb.cmc);
  const thumbIp = clampJoint(pose.thumb.ip);
  const thumbAbduct = clampJoint(pose.thumb.abduct);
  const thumbRot = (28 + thumbAbduct * 0.45 - thumbCmc * 0.25) * -mirror;
  const thumbF1 = Math.max(0.62, Math.cos((thumbCmc * Math.PI) / 180));
  const thumbF2 = Math.max(0.58, Math.cos((thumbIp * Math.PI) / 180));
  const t1 = HAND_METRICS.thumbProximal * thumbF1;
  const t2 = HAND_METRICS.thumbDistal * thumbF2;
  const tw = HAND_METRICS.thumbWidth;

  return (
    <g
      data-part={`${side}-hand`}
      transform={`rotate(${pose.wristRot.toFixed(1)})`}
    >
      <defs>
        <linearGradient id={`skinHand-${mirror < 0 ? 'L' : 'R'}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={side === 'left' ? palette.skinHighlight : palette.skinShadow} />
          <stop offset="50%" stopColor={palette.skinBase} />
          <stop offset="100%" stopColor={side === 'left' ? palette.skinShadow : palette.skinHighlight} />
        </linearGradient>
      </defs>

      {/* Wrist (52u wide) tucked cleanly into cuff */}
      <rect x={-ww / 2} y={-8} width={ww} height={30} rx={8} fill={palette.skinMid} />

      {/* Water glass tightly wrapped behind fingers when drinking */}
      {showGlass && (
        <g data-prop="water-glass" transform={`translate(${(-mirror * 20).toFixed(1)}, -68)`}>
          <path
            d="M -26 -42 L 26 -42 L 21 44 L -21 44 Z"
            fill="#CFE8F8"
            fillOpacity="0.46"
            stroke="#EEF7FC"
            strokeWidth="2"
            strokeOpacity="0.72"
          />
          <path d="M -22 2 L 22 2 L 19.5 40 L -19.5 40 Z" fill="#89C4E8" fillOpacity="0.45" />
          <ellipse cx="0" cy="-42" rx="26" ry="6.5" fill="#E6F4FC" fillOpacity="0.32" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
          <line x1="-15" y1="-34" x2="-12" y2="34" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {/* Rounded palm quad (70u x 78u) */}
      <path
        d={`M ${-ww / 2} 0
            Q ${-pw / 2 - 4} ${-ph * 0.25} ${-pw / 2} ${-ph * 0.78}
            Q 0 ${-ph - 4} ${pw / 2} ${-ph * 0.78}
            Q ${pw / 2 + 4} ${-ph * 0.25} ${ww / 2} 0 Z`}
        fill={`url(#skinHand-${mirror < 0 ? 'L' : 'R'})`}
      />
      {/* Shadow-side palm contour */}
      <path
        d={`M ${mirror > 0 ? ww / 2 : -ww / 2} 0 Q ${mirror > 0 ? pw / 2 + 4 : -pw / 2 - 4} ${-ph * 0.25} ${mirror > 0 ? pw / 2 : -pw / 2} ${-ph * 0.78}`}
        fill="none"
        stroke={palette.skinDeepShadow}
        strokeWidth="2.2"
        strokeOpacity="0.45"
      />

      {/* Thenar bulge at thumb base */}
      <ellipse
        cx={mirror * 18}
        cy={-24}
        rx={16}
        ry={22}
        fill={palette.skinHighlight}
        opacity="0.24"
      />

      {/* Subtle knuckle arch line */}
      <path
        d={`M ${-pw * 0.38} ${-ph * 0.76} Q 0 ${-ph * 0.85} ${pw * 0.38} ${-ph * 0.76}`}
        fill="none"
        stroke={palette.skinShadow}
        strokeWidth="2"
        strokeOpacity="0.32"
        strokeLinecap="round"
      />

      {/* 4 articulated fingers (each 3 segments: proximal 34, middle 24, distal 20 scaled) */}
      <FingerChain
        name="little"
        x={mirror * -25}
        y={-ph * 0.76}
        scale={HAND_METRICS.fingerLengthScale.little}
        baseW={HAND_METRICS.fingerBaseWidth.little}
        tipW={HAND_METRICS.fingerTipWidth.little}
        angles={pose.little}
        palette={palette}
        mirror={-mirror}
      />
      <FingerChain
        name="ring"
        x={mirror * -9}
        y={-ph * 0.82}
        scale={HAND_METRICS.fingerLengthScale.ring}
        baseW={HAND_METRICS.fingerBaseWidth.ring}
        tipW={HAND_METRICS.fingerTipWidth.ring}
        angles={pose.ring}
        palette={palette}
        mirror={-mirror}
      />
      <FingerChain
        name="middle"
        x={mirror * 8}
        y={-ph * 0.85}
        scale={HAND_METRICS.fingerLengthScale.middle}
        baseW={HAND_METRICS.fingerBaseWidth.middle}
        tipW={HAND_METRICS.fingerTipWidth.middle}
        angles={pose.middle}
        palette={palette}
        mirror={-mirror}
      />
      <FingerChain
        name="index"
        x={mirror * 24}
        y={-ph * 0.80}
        scale={HAND_METRICS.fingerLengthScale.index}
        baseW={HAND_METRICS.fingerBaseWidth.index}
        tipW={HAND_METRICS.fingerTipWidth.index}
        angles={pose.index}
        palette={palette}
        mirror={-mirror}
      />

      {/* Pen positioned cleanly between thumb & index when note-taking */}
      {showPen && (
        <g data-prop="pen" transform={`translate(${(mirror * 18).toFixed(1)}, -88) rotate(${(mirror * 32).toFixed(1)})`}>
          <rect x="-4" y="-44" width="8" height="86" rx="3" fill="#1E293B" />
          <rect x="-4" y="18" width="8" height="7" fill={palette.metal} />
          <polygon points="-4,42 4,42 0,58" fill="#D4B26A" />
          <polygon points="-1.5,52 1.5,52 0,58" fill="#111827" />
        </g>
      )}

      {/* 2-segment Thumb (36u + 28u) with opposition */}
      <g
        data-finger="thumb"
        transform={`translate(${(mirror * 28).toFixed(1)}, -28) rotate(${thumbRot.toFixed(1)})`}
      >
        <path
          d={`M ${-tw / 2} 4 L ${-tw * 0.44} ${-t1} A ${tw * 0.44} ${tw * 0.4} 0 0 1 ${tw * 0.44} ${-t1} L ${tw / 2} 4 Z`}
          fill={`url(#skinHand-${mirror < 0 ? 'L' : 'R'})`}
        />
        <g transform={`translate(0, ${(-t1).toFixed(1)}) rotate(${(thumbIp * 0.14 * -mirror).toFixed(1)})`}>
          <path
            d={`M ${-tw * 0.44} 2 L ${-tw * 0.36} ${-t2 * 0.72} Q 0 ${-t2 - 2} ${tw * 0.36} ${-t2 * 0.72} L ${tw * 0.44} 2 Z`}
            fill={palette.skinMid}
          />
          <rect
            x={-tw * 0.24}
            y={-t2 * 0.88}
            width={tw * 0.48}
            height={Math.max(5, t2 * 0.44)}
            rx={tw * 0.2}
            fill="#F5E5DA"
            opacity="0.32"
          />
        </g>
      </g>

      {/* Crisp shirt cuff covering wrist (extends 8u past jacket sleeve) */}
      <g data-part={`${side}-cuff-${uid}`}>
        <rect
          x={-ww / 2 - 4}
          y={10}
          width={ww + 8}
          height={18}
          rx={3}
          fill={isFemale ? palette.shirt : '#F3F5F8'}
          stroke="#CBD5E1"
          strokeWidth="1.2"
        />
        <rect
          x={-ww / 2 - 7}
          y={20}
          width={ww + 14}
          height={16}
          rx={4}
          fill={palette.suitMid}
        />
      </g>
    </g>
  );
}
