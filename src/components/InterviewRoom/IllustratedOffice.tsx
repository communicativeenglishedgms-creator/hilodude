import { useEffect, useId, useState } from 'react';
import type { AvatarActivity, AvatarEmotion, JudgeId, Viseme } from '@/src/types';
import { JUDGES } from '@/src/constants/config';
import { IllustratedInterviewerLayer } from './IllustratedInterviewer';

interface IllustratedOfficeProps {
  judgeId: JudgeId;
  activity: AvatarActivity;
  emotion: AvatarEmotion;
  viseme: Viseme;
  className?: string;
}

/**
 * Unified single-SVG 2D illustrated interview office scene:
 * - Zero floating or see-through props; every object has contact shadows and proper joins.
 * - Includes sunlit window, framed certificates, working analog clock, bookshelf with books,
 *   ergonomic office chair, floor plant, desk lamp with light cone, coffee cup on saucer/coaster,
 *   small Indian desk flag on weighted brass base, notebook & pen, and interviewer with saree/blazer.
 * - Nameplate sits clearly in the TOPMOST foreground layer at BOTTOM LEFT — never behind the interviewer.
 */
export function IllustratedOffice({
  judgeId,
  activity,
  emotion,
  viseme,
  className = '',
}: IllustratedOfficeProps) {
  const uid = useId().replace(/:/g, '');
  const judge = JUDGES[judgeId] || JUDGES.judge_female;
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const hourAngle = ((clock.getHours() % 12) + clock.getMinutes() / 60) * 30;
  const minAngle = clock.getMinutes() * 6;

  // 24 spokes for the Ashoka Chakra on the desk flag
  const chakraSpokes = Array.from({ length: 12 }, (_, i) => i * 15);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[22px] sm:rounded-[28px] border border-amber-900/15 dark:border-slate-700 bg-[#EFE5D6] dark:bg-slate-900 shadow-lg ${className}`}
    >
      <svg
        viewBox="0 0 960 460"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`Interview office with ${judge.name}, ${judge.title}`}
      >
        <defs>
          <linearGradient id={`wall-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8F1E7" />
            <stop offset="70%" stopColor="#EDE2D2" />
            <stop offset="100%" stopColor="#E1D2BD" />
          </linearGradient>
          <linearGradient id={`wainscot-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D7C4AC" />
            <stop offset="100%" stopColor="#C1AB90" />
          </linearGradient>
          <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="65%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
          <linearGradient id={`sunbeam-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`deskTop-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B87A4A" />
            <stop offset="100%" stopColor="#8E5931" />
          </linearGradient>
          <linearGradient id={`deskEdge-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#774725" />
            <stop offset="100%" stopColor="#5C3419" />
          </linearGradient>
          <linearGradient id={`deskFront-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B351B" />
            <stop offset="100%" stopColor="#3B2110" />
          </linearGradient>
          <radialGradient id={`lampCone-${uid}`} cx="50%" cy="0%" r="90%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#FDE68A" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`chairBack-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        {/* === 1. ROOM WALL & WAINSCOTING === */}
        <rect x="0" y="0" width="960" height="330" fill={`url(#wall-${uid})`} />
        <rect x="0" y="256" width="960" height="74" fill={`url(#wainscot-${uid})`} />
        <rect x="0" y="253" width="960" height="7" fill="#B59B7E" />
        {/* Panel molding rectangles on wainscoting */}
        {[36, 196, 356, 616, 776].map((x) => (
          <rect key={x} x={x} y="270" width="132" height="44" rx="4" fill="none" stroke="#B59B7E" strokeWidth="2.5" opacity="0.65" />
        ))}

        {/* === 2. SUNLIT WINDOW (LEFT) === */}
        <g transform="translate(46, 36)">
          {/* Soft wall shadow */}
          <rect x="8" y="10" width="194" height="196" rx="12" fill="#451A03" opacity="0.09" />
          {/* Sky & outdoor scenery */}
          <rect x="6" y="6" width="182" height="178" rx="8" fill={`url(#sky-${uid})`} />
          <circle cx="144" cy="48" r="22" fill="#FEF08A" opacity="0.9" />
          <path d="M 6 146 Q 54 114 110 144 Q 148 124 188 150 L 188 184 L 6 184 Z" fill="#86EFAC" />
          <circle cx="44" cy="144" r="22" fill="#4ADE80" />
          <circle cx="146" cy="146" r="19" fill="#22C55E" opacity="0.82" />
          <ellipse cx="64" cy="52" rx="26" ry="11" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="86" cy="46" rx="18" ry="9" fill="#FFFFFF" opacity="0.92" />
          {/* Frame & mullions */}
          <rect x="0" y="0" width="194" height="188" rx="10" fill="none" stroke="#FDFCFB" strokeWidth="10" />
          <rect x="0" y="0" width="194" height="188" rx="10" fill="none" stroke="#B59B7E" strokeWidth="3" />
          <line x1="97" y1="6" x2="97" y2="182" stroke="#FFFFFF" strokeWidth="7" />
          <line x1="6" y1="94" x2="188" y2="94" stroke="#FFFFFF" strokeWidth="7" />
          {/* Solid window sill */}
          <rect x="-10" y="182" width="214" height="12" rx="4" fill="#FAF6F0" stroke="#B59B7E" strokeWidth="2" />
          {/* Soft curtains tied back */}
          <path d="M -8 -4 L 28 -4 Q 16 96 30 198 L -8 198 Z" fill="#0F766E" opacity="0.52" />
          <path d="M 202 -4 L 166 -4 Q 178 96 164 198 L 202 198 Z" fill="#0F766E" opacity="0.52" />
        </g>

        {/* Warm sunlight shaft streaming from window across the room */}
        <polygon points="90,224 236,224 520,336 160,336" fill={`url(#sunbeam-${uid})`} />

        {/* === 3. ANALOG CLOCK === */}
        <g transform="translate(324, 78)">
          <circle cx="3" cy="5" r="34" fill="#451A03" opacity="0.14" />
          <circle cx="0" cy="0" r="34" fill="#FFFDF9" stroke="#57402D" strokeWidth="5.5" />
          <circle cx="0" cy="0" r="29" fill="none" stroke="#E2E8F0" strokeWidth="1.5" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-25"
              x2="0"
              y2={deg % 90 === 0 ? '-18.5' : '-22'}
              stroke={deg % 90 === 0 ? '#334155' : '#94A3B8'}
              strokeWidth={deg % 90 === 0 ? '2.5' : '1.4'}
              transform={`rotate(${deg})`}
            />
          ))}
          <line x1="0" y1="0" x2="0" y2="-13" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" transform={`rotate(${hourAngle})`} />
          <line x1="0" y1="0" x2="0" y2="-20" stroke="#0F766E" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${minAngle})`} />
          <circle cx="0" cy="0" r="3.4" fill="#0F172A" />
        </g>

        {/* === 4. WALL BOOKSHELF WITH BOOKS & BRACKETS === */}
        <g transform="translate(612, 168)">
          {/* Brackets firmly mounted to wall */}
          <path d="M 16 14 L 16 32 L 34 14 Z" fill="#5C3A21" />
          <path d="M 134 14 L 134 32 L 116 14 Z" fill="#5C3A21" />
          {/* Shelf shadow */}
          <rect x="4" y="14" width="144" height="6" rx="2" fill="#451A03" opacity="0.16" />
          {/* Books resting flush on y=0 */}
          <rect x="10" y="-44" width="14" height="44" rx="2" fill="#0F766E" />
          <rect x="12" y="-36" width="10" height="3" fill="#FDE68A" opacity="0.7" />
          <rect x="26" y="-50" width="15" height="50" rx="2" fill="#991B1B" />
          <rect x="29" y="-38" width="9" height="4" fill="#FCA5A5" opacity="0.6" />
          <rect x="43" y="-40" width="13" height="40" rx="2" fill="#1D4ED8" />
          <rect x="45" y="-32" width="9" height="2.5" fill="#BFDBFE" opacity="0.7" />
          <rect x="58" y="-47" width="16" height="47" rx="2" fill="#B45309" />
          <rect x="61" y="-14" width="10" height="3" fill="#FDE68A" opacity="0.75" />
          {/* Leaning pair */}
          <rect x="82" y="-41" width="13" height="41" rx="2" fill="#4C1D95" transform="rotate(-10 88 0)" />
          {/* Horizontal book stack */}
          <rect x="102" y="-11" width="40" height="11" rx="2" fill="#166534" />
          <rect x="106" y="-21" width="34" height="10" rx="2" fill="#CA8A04" />
          {/* Wooden shelf plank */}
          <rect x="0" y="0" width="152" height="14" rx="3" fill="#7D4E2D" stroke="#523018" strokeWidth="1.5" />
        </g>

        {/* === 5. FRAMED CERTIFICATES (RIGHT WALL) === */}
        <g transform="translate(792, 42)">
          <rect x="5" y="6" width="122" height="104" rx="6" fill="#451A03" opacity="0.14" />
          <rect x="0" y="0" width="122" height="104" rx="6" fill="#FFFFFF" stroke="#6E472B" strokeWidth="6.5" />
          <rect x="8" y="8" width="106" height="88" rx="3" fill="#FFFDF8" stroke="#E2E8F0" strokeWidth="1.5" />
          <rect x="24" y="20" width="74" height="8" rx="3" fill="#CBD5E1" />
          <rect x="30" y="36" width="62" height="5" rx="2" fill="#E2E8F0" />
          <rect x="20" y="48" width="82" height="5" rx="2" fill="#E2E8F0" />
          <circle cx="61" cy="74" r="11" fill="#F59E0B" />
          <polygon points="61,66 63.5,71.5 69,72 64.8,75.5 66,81 61,78 56,81 57.2,75.5 53,72 58.5,71.5" fill="#FEF3C7" />
        </g>
        <g transform="translate(796, 166)">
          <rect x="4" y="5" width="114" height="66" rx="5" fill="#451A03" opacity="0.12" />
          <rect x="0" y="0" width="114" height="66" rx="5" fill="#FFFFFF" stroke="#475569" strokeWidth="5" />
          <rect x="16" y="16" width="82" height="7" rx="2" fill="#CBD5E1" />
          <rect x="22" y="30" width="68" height="5" rx="2" fill="#E2E8F0" />
          <rect x="22" y="42" width="52" height="5" rx="2" fill="#E2E8F0" />
          <circle cx="88" cy="46" r="7" fill="#0EA5E9" />
        </g>

        {/* === 6. TALL FLOOR PLANT (LEFT OF CHAIR, GROUNDED) === */}
        <g transform="translate(262, 186)">
          {/* Soft wall shadow */}
          <ellipse cx="42" cy="142" rx="34" ry="8" fill="#2A160B" opacity="0.18" />
          {/* Leaves attached to stems emerging from soil */}
          <path d="M 38 78 Q 22 46 12 24" stroke="#166534" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M 38 78 Q 48 40 58 10" stroke="#15803D" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M 38 78 Q 28 52 38 6" stroke="#14532D" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M 12 24 C 0 18 -2 38 14 48 C 22 40 24 30 12 24 Z" fill="#16A34A" />
          <path d="M 38 6 C 24 14 26 38 38 50 C 52 36 52 14 38 6 Z" fill="#22C55E" />
          <path d="M 58 10 C 48 22 50 42 64 46 C 74 36 74 18 58 10 Z" fill="#15803D" />
          <path d="M 30 62 C 10 52 2 62 6 74 C 18 76 28 70 30 62 Z" fill="#4ADE80" />
          <path d="M 46 62 C 66 50 76 62 72 74 C 58 78 48 70 46 62 Z" fill="#16A34A" />
          {/* Soil & Terracotta pot */}
          <ellipse cx="38" cy="78" rx="26" ry="7" fill="#3E2723" />
          <path d="M 12 78 L 19 140 L 57 140 L 64 78 Z" fill="#C26D43" stroke="#9A4A24" strokeWidth="1.5" />
          <rect x="8" y="72" width="60" height="12" rx="4" fill="#B45F36" stroke="#8E411E" strokeWidth="1.5" />
          <path d="M 17 92 L 59 92" stroke="#D98A62" strokeWidth="2" opacity="0.55" />
        </g>

        {/* === 7. ERGONOMIC OFFICE CHAIR (SOLIDLY BEHIND INTERVIEWER) === */}
        <g transform="translate(364, 146)">
          {/* Soft backrest shadow on wall */}
          <rect x="34" y="14" width="166" height="180" rx="46" fill="#1E293B" opacity="0.14" />
          {/* Chair headrest & back */}
          <rect x="66" y="0" width="100" height="32" rx="14" fill="#334155" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="108" y="28" width="16" height="16" fill="#475569" />
          <rect x="28" y="38" width="176" height="162" rx="42" fill={`url(#chairBack-${uid})`} stroke="#0F172A" strokeWidth="2.5" />
          {/* Inner stitched leather cushion */}
          <rect x="42" y="52" width="148" height="136" rx="32" fill="#273449" stroke="#475569" strokeWidth="1.5" />
          {/* Armrests meeting the lower frame */}
          <rect x="14" y="128" width="22" height="58" rx="9" fill="#1E293B" />
          <rect x="196" y="128" width="22" height="58" rx="9" fill="#1E293B" />
        </g>

        {/* === 8. INTERVIEWER (SEATED NATURALLY INSIDE THE UNIFIED SCENE) === */}
        <g transform="translate(330, 56)">
          <IllustratedInterviewerLayer
            judgeId={judgeId}
            activity={activity}
            emotion={emotion}
            viseme={viseme}
          />
        </g>

        {/* === 9. SOLID WOODEN DESK (GROUNDED FOREGROUND) === */}
        {/* Contact shadow behind desk rim */}
        <rect x="0" y="316" width="960" height="14" fill="#2D190C" opacity="0.22" />
        {/* Angled tabletop */}
        <rect x="0" y="318" width="960" height="44" fill={`url(#deskTop-${uid})`} />
        {/* Subtle wood grain lines */}
        <path d="M 0 330 Q 240 326 480 332 Q 720 337 960 329" stroke="#7A4925" strokeWidth="1.6" fill="none" opacity="0.32" />
        <path d="M 0 347 Q 280 342 540 349 Q 780 353 960 345" stroke="#6B3E1E" strokeWidth="1.5" fill="none" opacity="0.28" />
        {/* Front thick bevel edge */}
        <rect x="0" y="362" width="960" height="14" fill={`url(#deskEdge-${uid})`} />
        {/* Desk modesty panel front */}
        <rect x="0" y="376" width="960" height="84" fill={`url(#deskFront-${uid})`} />
        {/* Decorative recessed wood panel lines */}
        <rect x="28" y="388" width="904" height="58" rx="6" fill="none" stroke="#774725" strokeWidth="2" opacity="0.45" />

        {/* === 10. DESK PROPS (ALL FLUSH WITH CONTACT SHADOWS, ZERO FLOATING) === */}

        {/* Small Desk Succulent Plant (Far Left) */}
        <g transform="translate(52, 282)">
          <ellipse cx="32" cy="60" rx="28" ry="6.5" fill="#2D190C" opacity="0.32" />
          <ellipse cx="32" cy="59" rx="24" ry="5" fill="#CBD5E1" />
          <path d="M 12 34 L 16 58 L 48 58 L 52 34 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <ellipse cx="32" cy="34" rx="20" ry="5.5" fill="#3E2723" />
          <path d="M 32 34 Q 16 20 20 6 Q 32 16 32 34 Z" fill="#15803D" />
          <path d="M 32 34 Q 48 18 44 6 Q 32 16 32 34 Z" fill="#22C55E" />
          <path d="M 32 34 Q 24 12 32 -2 Q 40 12 32 34 Z" fill="#4ADE80" />
        </g>

        {/* Ceramic Coffee Cup on Cork Coaster (Left-Mid) */}
        <g transform="translate(154, 296)">
          {/* Contact shadow */}
          <ellipse cx="28" cy="48" rx="28" ry="7" fill="#2D190C" opacity="0.36" />
          {/* Coaster */}
          <ellipse cx="24" cy="46" rx="24" ry="5.5" fill="#A16207" stroke="#713F12" strokeWidth="1.4" />
          {/* Handle solidly attached at rim & base */}
          <path d="M 39 18 C 54 18 54 38 38 38" fill="none" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M 39 18 C 54 18 54 38 38 38" fill="none" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
          {/* Cup body */}
          <path d="M 8 10 L 10 44 Q 24 49 38 44 L 40 10 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          {/* Tea/Coffee top opening */}
          <ellipse cx="24" cy="10" rx="16" ry="4.8" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
          <ellipse cx="24" cy="11" rx="13" ry="3.2" fill="#451A03" />
          {/* Gentle warm steam */}
          <path d="M 19 2 Q 16 -6 20 -13" stroke="#FFFFFF" strokeWidth="1.6" fill="none" opacity="0.5" strokeLinecap="round" />
          <path d="M 29 1 Q 32 -7 28 -14" stroke="#FFFFFF" strokeWidth="1.6" fill="none" opacity="0.45" strokeLinecap="round" />
        </g>

        {/* Notebook & Fountain Pen (Center-Right) */}
        <g transform="translate(598, 326)">
          <polygon points="-2,20 116,20 132,39 -14,39" fill="#2D190C" opacity="0.34" />
          <polygon points="0,4 114,4 128,34 -12,34" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="1.6" />
          {/* Spiral spine */}
          <line x1="0" y1="4" x2="-12" y2="34" stroke="#334155" strokeWidth="2.8" strokeDasharray="3 4" />
          <line x1="14" y1="12" x2="104" y2="12" stroke="#CBD5E1" strokeWidth="1.8" />
          <line x1="10" y1="20" x2="98" y2="20" stroke="#CBD5E1" strokeWidth="1.8" />
          <line x1="6" y1="27" x2="72" y2="27" stroke="#CBD5E1" strokeWidth="1.8" />
          {/* Pen resting diagonally on notebook */}
          <line x1="78" y1="14" x2="146" y2="28" stroke="#0F766E" strokeWidth="5.2" strokeLinecap="round" />
          <line x1="144" y1="27.5" x2="152" y2="29.2" stroke="#FDE68A" strokeWidth="3.2" strokeLinecap="round" />
        </g>

        {/* Mini Indian Desk Flag on Weighted Brass Base (Right-Mid) */}
        <g transform="translate(758, 224)">
          <ellipse cx="22" cy="119" rx="22" ry="5.5" fill="#2D190C" opacity="0.36" />
          {/* Stepped brass base */}
          <ellipse cx="22" cy="116" rx="19" ry="5" fill="#92400E" />
          <ellipse cx="22" cy="113" rx="14" ry="3.8" fill="#D97706" />
          <ellipse cx="22" cy="110" rx="8" ry="2.6" fill="#FDE68A" />
          {/* Brass pole joined directly into base */}
          <rect x="20.2" y="10" width="3.6" height="101" rx="1.6" fill="#D97706" stroke="#92400E" strokeWidth="0.7" />
          <circle cx="22" cy="9" r="4" fill="#FDE68A" stroke="#92400E" strokeWidth="0.8" />
          {/* Waving Tricolor Flag attached flush to pole */}
          <g transform="translate(23.5, 16)">
            <path d="M 0 0 Q 24 -4 48 2 L 48 13 Q 24 7 0 11 Z" fill="#FF9933" />
            <path d="M 0 11 Q 24 7 48 13 L 48 24 Q 24 18 0 22 Z" fill="#FFFFFF" />
            <path d="M 0 22 Q 24 18 48 24 L 48 35 Q 24 29 0 33 Z" fill="#138808" />
            {/* Navy Ashoka Chakra */}
            <g transform="translate(24, 16)">
              <circle cx="0" cy="0" r="4.6" fill="none" stroke="#000080" strokeWidth="1" />
              {chakraSpokes.map((deg) => (
                <line key={deg} x1="0" y1="-4.3" x2="0" y2="4.3" stroke="#000080" strokeWidth="0.45" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="1" fill="#000080" />
            </g>
            <path d="M 0 0 Q 24 -4 48 2 L 48 35 Q 24 29 0 33 Z" fill="none" stroke="#475569" strokeWidth="0.6" opacity="0.35" />
          </g>
        </g>

        {/* Grounded Articulated Desk Lamp (Far Right) */}
        <g transform="translate(838, 198)">
          {/* Warm downward light cone */}
          <polygon points="-22,42 18,42 -58,150 56,150" fill={`url(#lampCone-${uid})`} />
          {/* Weighted base shadow */}
          <ellipse cx="38" cy="147" rx="34" ry="8" fill="#2D190C" opacity="0.38" />
          {/* Heavy weighted base */}
          <ellipse cx="38" cy="144" rx="30" ry="7.5" fill="#1E293B" />
          <path d="M 16 144 C 20 130 56 130 60 144 Z" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
          {/* Lower arm joined into base collar */}
          <rect x="33" y="130" width="10" height="8" rx="3" fill="#475569" />
          <line x1="38" y1="131" x2="54" y2="72" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
          <line x1="38" y1="131" x2="54" y2="72" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          {/* Elbow joint */}
          <circle cx="54" cy="72" r="6" fill="#D97706" stroke="#1E293B" strokeWidth="2" />
          {/* Upper arm joined into shade cap */}
          <line x1="54" y1="72" x2="10" y2="26" stroke="#1E293B" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="54" y1="72" x2="10" y2="26" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          {/* Shade cap + angled dome */}
          <circle cx="10" cy="26" r="5" fill="#D97706" stroke="#1E293B" strokeWidth="1.8" />
          <path d="M -26 42 L -6 14 L 18 26 L 14 48 Z" fill="#0F766E" stroke="#134E4A" strokeWidth="2" strokeLinejoin="round" />
          {/* Glowing bulb rim */}
          <ellipse cx="-6" cy="45" rx="20" ry="4.5" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
        </g>

        {/* === 11. FOREGROUND NAMEPLATE — CLEARLY AT BOTTOM LEFT, TOPMOST LAYER === */}
        <g transform="translate(34, 386)">
          {/* Drop shadow on wooden desk front */}
          <rect x="3" y="5" width="248" height="58" rx="11" fill="#1C0F06" opacity="0.48" />
          {/* Brass outer frame */}
          <rect x="0" y="0" width="248" height="58" rx="10" fill="#0F172A" stroke="#F5B841" strokeWidth="3" />
          {/* Corner screw accents */}
          <circle cx="12" cy="12" r="2.2" fill="#F5B841" opacity="0.7" />
          <circle cx="236" cy="12" r="2.2" fill="#F5B841" opacity="0.7" />
          <circle cx="12" cy="46" r="2.2" fill="#F5B841" opacity="0.7" />
          <circle cx="236" cy="46" r="2.2" fill="#F5B841" opacity="0.7" />
          {/* Subtle gold underline */}
          <line x1="28" y1="33" x2="220" y2="33" stroke="#F5B841" strokeWidth="0.9" opacity="0.38" />
          <text
            x="124"
            y="26"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            letterSpacing="0.4"
          >
            {judge.name}
          </text>
          <text
            x="124"
            y="49"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="12"
            fontWeight="600"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          >
            {judge.title}
          </text>
        </g>
      </svg>

      {/* Compact non-blocking activity status dot in top-left corner */}
      <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 flex items-center gap-1.5 rounded-full bg-white/92 dark:bg-slate-900/92 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm">
        <span
          className={`w-2 h-2 rounded-full ${
            activity === 'speaking'
              ? 'bg-emerald-500 animate-pulse'
              : activity === 'listening'
                ? 'bg-sky-500 animate-pulse'
                : activity === 'thinking'
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-slate-400'
          }`}
        />
        <span className="capitalize">{activity === 'idle' ? 'Ready' : activity}</span>
      </div>
    </div>
  );
}
