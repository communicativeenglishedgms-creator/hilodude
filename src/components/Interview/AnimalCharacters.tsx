import type { AnimalId } from '@/src/constants/animalCast';

export interface CharacterRigRefs {
  torsoRef: React.RefObject<SVGGElement | null>;
  headGroupRef: React.RefObject<SVGGElement | null>;
  earLRef: React.RefObject<SVGGElement | null>;
  earRRef: React.RefObject<SVGGElement | null>;
  browLRef: React.RefObject<SVGGElement | null>;
  browRRef: React.RefObject<SVGGElement | null>;
  pupilsRef: React.RefObject<SVGGElement | null>;
  lidTopLRef: React.RefObject<SVGPathElement | null>;
  lidTopRRef: React.RefObject<SVGPathElement | null>;
  lidBotLRef: React.RefObject<SVGPathElement | null>;
  lidBotRRef: React.RefObject<SVGPathElement | null>;
  wingLRef: React.RefObject<SVGGElement | null>;
  wingRRef: React.RefObject<SVGGElement | null>;
  glassesRef: React.RefObject<SVGGElement | null>;
  upperBeakRef: React.RefObject<SVGGElement | null>;
  lowerBeakRef: React.RefObject<SVGGElement | null>;
  mouthInnerRef: React.RefObject<SVGPathElement | null>;
  tailRef: React.RefObject<SVGGElement | null>;
  trunkRef: React.RefObject<SVGGElement | null>;
}

interface SpeciesPalette {
  furMain: string;
  furMid: string;
  furDark: string;
  faceLight: string;
  irisTop: string;
  irisBot: string;
  outfitMain: string;
  outfitDark: string;
  outfitTrim: string;
  accent: string;
  nose: string;
  eyelid: string;
  hasGlasses: boolean;
  isBird: boolean;
  hasMane: boolean;
  hasTail: boolean;
  hasTrunk: boolean;
  earStyle: 'tuft' | 'fox' | 'elephant' | 'dog' | 'cat' | 'lion' | 'panda';
}

const PALETTES: Record<AnimalId, SpeciesPalette> = {
  hoot: {
    furMain: '#A67549', furMid: '#764B2B', furDark: '#472B17',
    faceLight: '#F9ECDC', irisTop: '#FFD666', irisBot: '#944908',
    outfitMain: '#355A44', outfitDark: '#1A2D22', outfitTrim: '#4E7D60',
    accent: '#94282C', nose: '#E5A132', eyelid: '#6F492A',
    hasGlasses: true, isBird: true, hasMane: false, hasTail: false, hasTrunk: false, earStyle: 'tuft',
  },
  zara: {
    furMain: '#DF6D2F', furMid: '#B94D19', furDark: '#7C2E0D',
    faceLight: '#FFF4E6', irisTop: '#B2D966', irisBot: '#3C6E21',
    outfitMain: '#1E6470', outfitDark: '#113A42', outfitTrim: '#3C8E9B',
    accent: '#F59E0B', nose: '#211815', eyelid: '#C6561F',
    hasGlasses: false, isBird: false, hasMane: false, hasTail: true, hasTrunk: false, earStyle: 'fox',
  },
  tara: {
    furMain: '#979EA6', furMid: '#747C86', furDark: '#4F565E',
    faceLight: '#B7BDC4', irisTop: '#8C6239', irisBot: '#3D2715',
    outfitMain: '#63537D', outfitDark: '#3E3252', outfitTrim: '#8A78A8',
    accent: '#F2E5C7', nose: '#747C86', eyelid: '#747C86',
    hasGlasses: false, isBird: false, hasMane: false, hasTail: false, hasTrunk: true, earStyle: 'elephant',
  },
  bruno: {
    furMain: '#D8A358', furMid: '#B37B35', furDark: '#7D511E',
    faceLight: '#F9E6C4', irisTop: '#9A632E', irisBot: '#42250C',
    outfitMain: '#C98924', outfitDark: '#87570F', outfitTrim: '#E6AF55',
    accent: '#2B4A73', nose: '#241812', eyelid: '#B37B35',
    hasGlasses: false, isBird: false, hasMane: false, hasTail: true, hasTrunk: false, earStyle: 'dog',
  },
  misha: {
    furMain: '#5B5964', furMid: '#3E3C45', furDark: '#232229',
    faceLight: '#E7E4EE', irisTop: '#6EE7B7', irisBot: '#065F46',
    outfitMain: '#7E1D39', outfitDark: '#4B0E20', outfitTrim: '#B33B5C',
    accent: '#E2C374', nose: '#D47E8C', eyelid: '#474550',
    hasGlasses: true, isBird: false, hasMane: false, hasTail: true, hasTrunk: false, earStyle: 'cat',
  },
  leo: {
    furMain: '#DDA24B', furMid: '#B87C2A', furDark: '#7A4D14',
    faceLight: '#FAE6C1', irisTop: '#FBBF24', irisBot: '#78350F',
    outfitMain: '#2C3442', outfitDark: '#171C24', outfitTrim: '#4F5A6E',
    accent: '#D4A135', nose: '#5C311E', eyelid: '#B87C2A',
    hasGlasses: false, isBird: false, hasMane: true, hasTail: false, hasTrunk: false, earStyle: 'lion',
  },
  pip: {
    furMain: '#F4F1E8', furMid: '#E2DDD0', furDark: '#2B2B30',
    faceLight: '#FAF7F0', irisTop: '#78563A', irisBot: '#291B10',
    outfitMain: '#4F6D48', outfitDark: '#2F432B', outfitTrim: '#7C9E73',
    accent: '#A83834', nose: '#242429', eyelid: '#2B2B30',
    hasGlasses: false, isBird: false, hasMane: false, hasTail: false, hasTrunk: false, earStyle: 'panda',
  },
};

export function AnimalCharacterSvg({
  animalId,
  uid,
  refs,
}: {
  animalId: AnimalId;
  uid: string;
  refs: CharacterRigRefs;
}) {
  const pal = PALETTES[animalId];
  return (
    <g id={`character-${animalId}`}>
      <defs>
        <radialGradient id={`${uid}-fur-body`} cx="50%" cy="32%" r="68%">
          <stop offset="0%" stopColor={pal.furMain} />
          <stop offset="58%" stopColor={pal.furMid} />
          <stop offset="100%" stopColor={pal.furDark} />
        </radialGradient>
        <radialGradient id={`${uid}-fur-head`} cx="45%" cy="28%" r="70%">
          <stop offset="0%" stopColor={pal.furMain} />
          <stop offset="56%" stopColor={pal.furMid} />
          <stop offset="100%" stopColor={pal.furDark} />
        </radialGradient>
        <radialGradient id={`${uid}-iris`} cx="45%" cy="38%" r="60%">
          <stop offset="0%" stopColor={pal.irisTop} />
          <stop offset="100%" stopColor={pal.irisBot} />
        </radialGradient>
        <linearGradient id={`${uid}-outfit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.outfitMain} />
          <stop offset="100%" stopColor={pal.outfitDark} />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFEAC0" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#FFEAC0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-brass-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5D783" />
          <stop offset="100%" stopColor="#946818" />
        </linearGradient>
        <clipPath id={`${uid}-eye-l-clip`}>
          <circle cx="748" cy="316" r="28" />
        </clipPath>
        <clipPath id={`${uid}-eye-r-clip`}>
          <circle cx="852" cy="316" r="28" />
        </clipPath>
      </defs>

      {/* Optional fluffy wagging tail behind body */}
      {pal.hasTail && (
        <g ref={refs.tailRef} id="animal-tail">
          {animalId === 'zara' && (
            <g>
              <path d="M 920 590 Q 1030 500 1004 398 Q 950 456 900 546 Z" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
              <path d="M 1004 398 Q 980 426 962 456 Q 992 460 1008 430 Z" fill="#FFF7EC" />
            </g>
          )}
          {animalId === 'bruno' && (
            <path d="M 918 585 Q 1018 518 996 420 Q 954 470 896 544 Z" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
          )}
          {animalId === 'misha' && (
            <path d="M 912 586 Q 1024 520 982 370" fill="none" stroke={pal.furDark} strokeWidth="28" strokeLinecap="round" />
          )}
        </g>
      )}

      {/* Back wings / shoulder silhouette */}
      <g id="owl-wings-back" data-layer="wings-back">
        <ellipse cx="800" cy="542" rx="158" ry="120" fill={pal.furDark} opacity="0.55" />
      </g>

      {/* Animated Torso */}
      <g ref={refs.torsoRef} id="owl-torso-rig">
        {/* Layer: Body */}
        <g id="owl-body" data-layer="body">
          <path
            d="M 672 440 Q 654 540 688 644 Q 800 664 912 644 Q 946 540 928 440 Q 800 410 672 440 Z"
            fill={`url(#${uid}-fur-body)`}
          />
          <path d="M 906 436 Q 940 526 914 624" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="11" strokeLinecap="round" />
          {/* Layered breast feathers for Hoot */}
          {pal.isBird && (
            <g stroke={pal.furDark} strokeWidth="2.4" fill="none" opacity="0.34" strokeLinecap="round">
              <path d="M 696 478 Q 710 492 724 478 M 876 478 Q 890 492 904 478" />
              <path d="M 688 524 Q 702 538 716 524 M 884 524 Q 898 538 912 524" />
              <path d="M 694 574 Q 708 588 722 574 M 878 574 Q 892 588 906 574" />
            </g>
          )}
        </g>

        {/* Layer: Tailored Waistcoat / Blazer / Sweater */}
        <g id="owl-waistcoat" data-layer="waistcoat">
          <path d="M 744 432 L 800 546 L 856 432 Q 800 416 744 432 Z" fill="#FAF4E8" />
          <path d="M 742 426 L 800 462 L 774 474 L 728 442 Z" fill="#FFFDF7" stroke="#DDD0B8" strokeWidth="1.5" />
          <path d="M 858 426 L 800 462 L 826 474 L 872 442 Z" fill="#FFFDF7" stroke="#DDD0B8" strokeWidth="1.5" />
          <path
            d="M 704 440 L 748 434 L 800 542 L 852 434 L 896 440 Q 912 544 892 642 L 708 642 Q 688 544 704 440 Z"
            fill={`url(#${uid}-outfit)`}
            stroke={pal.outfitDark}
            strokeWidth="3"
          />
          <path d="M 748 434 L 800 542 L 784 550 L 726 448 Z" fill={pal.outfitTrim} opacity="0.52" />
          <path d="M 852 434 L 800 542 L 816 550 L 874 448 Z" fill={pal.outfitTrim} opacity="0.52" />
          {/* Neckwear accent per animal */}
          {animalId === 'hoot' || animalId === 'pip' ? (
            <g transform="translate(800 462)">
              <path d="M -8 0 L -40 -17 Q -46 0 -40 17 Z" fill={pal.accent} stroke="#380E10" strokeWidth="2" />
              <path d="M 8 0 L 40 -17 Q 46 0 40 17 Z" fill={pal.accent} stroke="#380E10" strokeWidth="2" />
              <rect x="-10" y="-10" width="20" height="20" rx="5" fill={pal.accent} stroke="#380E10" strokeWidth="2" />
            </g>
          ) : animalId === 'tara' ? (
            <g fill={pal.accent} stroke="#C7B99D" strokeWidth="1">
              {[760, 774, 788, 800, 812, 826, 840].map((px, i) => (
                <circle key={px} cx={px} cy={452 + (i === 3 ? 8 : Math.abs(i - 3) === 1 ? 6 : 2)} r="6" />
              ))}
            </g>
          ) : animalId === 'leo' ? (
            <g>
              <polygon points="800,456 814,474 800,536 786,474" fill={pal.accent} stroke="#6E4E0F" strokeWidth="1.5" />
              <polygon points="834,536 862,532 858,554 838,554" fill={pal.accent} opacity="0.9" />
            </g>
          ) : (
            <path d="M 762 454 Q 800 478 838 454" fill="none" stroke={pal.accent} strokeWidth="9" strokeLinecap="round" />
          )}
          {/* Buttons + watch chain */}
          <circle cx="800" cy="560" r="5.5" fill={`url(#${uid}-brass-g)`} />
          <circle cx="800" cy="592" r="5.5" fill={`url(#${uid}-brass-g)`} />
          <circle cx="800" cy="624" r="5.5" fill={`url(#${uid}-brass-g)`} />
          {animalId === 'hoot' && (
            <path d="M 800 594 Q 848 626 882 586" fill="none" stroke={`url(#${uid}-brass-g)`} strokeWidth="3.5" strokeDasharray="5 3" />
          )}
        </g>

        {/* Layer: Left Wing / Arm with articulated hand-feathers or paws */}
        <g ref={refs.wingLRef} id="owl-wing-left" data-layer="wing-left">
          <path
            d="M 696 448 Q 624 480 616 574 Q 612 634 664 654 Q 698 660 704 590 Q 708 524 696 448 Z"
            fill={pal.isBird ? pal.furMid : animalId === 'pip' ? '#2A2A2F' : pal.outfitMain}
            stroke={pal.furDark}
            strokeWidth="3"
          />
          {pal.isBird ? (
            <g>
              <g stroke={pal.furDark} strokeWidth="2.4" fill="none" opacity="0.5" strokeLinecap="round">
                <path d="M 664 494 Q 638 532 634 574" />
                <path d="M 680 510 Q 656 548 652 598" />
              </g>
              {/* Proper articulated wing-hand feather fingers */}
              <g fill={pal.furMain} stroke={pal.furDark} strokeWidth="2">
                <ellipse cx="642" cy="642" rx="10" ry="20" transform="rotate(14 642 642)" />
                <ellipse cx="658" cy="648" rx="9" ry="22" transform="rotate(4 658 648)" />
                <ellipse cx="674" cy="644" rx="9" ry="18" transform="rotate(-10 674 644)" />
              </g>
            </g>
          ) : (
            <g>
              <circle cx="656" cy="638" r="26" fill={animalId === 'pip' ? '#26262B' : pal.furMain} stroke={pal.furDark} strokeWidth="2.5" />
              <circle cx="656" cy="642" r="10" fill={pal.faceLight} opacity="0.55" />
            </g>
          )}
        </g>

        {/* Layer: Right Wing / Arm */}
        <g ref={refs.wingRRef} id="owl-wing-right" data-layer="wing-right">
          <path
            d="M 904 448 Q 976 480 984 574 Q 988 634 936 654 Q 902 660 896 590 Q 892 524 904 448 Z"
            fill={pal.isBird ? pal.furMid : animalId === 'pip' ? '#2A2A2F' : pal.outfitMain}
            stroke={pal.furDark}
            strokeWidth="3"
          />
          {pal.isBird ? (
            <g>
              <g stroke={pal.furDark} strokeWidth="2.4" fill="none" opacity="0.5" strokeLinecap="round">
                <path d="M 936 494 Q 962 532 966 574" />
                <path d="M 920 510 Q 944 548 948 598" />
              </g>
              <g fill={pal.furMain} stroke={pal.furDark} strokeWidth="2">
                <ellipse cx="958" cy="642" rx="10" ry="20" transform="rotate(-14 958 642)" />
                <ellipse cx="942" cy="648" rx="9" ry="22" transform="rotate(-4 942 648)" />
                <ellipse cx="926" cy="644" rx="9" ry="18" transform="rotate(10 926 644)" />
              </g>
            </g>
          ) : (
            <g>
              <circle cx="944" cy="638" r="26" fill={animalId === 'pip' ? '#26262B' : pal.furMain} stroke={pal.furDark} strokeWidth="2.5" />
              <circle cx="944" cy="642" r="10" fill={pal.faceLight} opacity="0.55" />
            </g>
          )}
          <path d="M 932 464 Q 978 518 972 596" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Layer: Feet */}
        <g id="owl-feet" data-layer="feet">
          <ellipse cx="744" cy="638" rx="22" ry="12" fill={pal.isBird ? '#D3912E' : pal.furDark} stroke={pal.furDark} strokeWidth="2" />
          <ellipse cx="856" cy="638" rx="22" ry="12" fill={pal.isBird ? '#D3912E' : pal.furDark} stroke={pal.furDark} strokeWidth="2" />
        </g>

        {/* Animated Head Rig */}
        <g ref={refs.headGroupRef} id="owl-head-rig">
          {/* Lion sculpted mane behind head */}
          {pal.hasMane && (
            <g id="lion-mane">
              <path
                d="M 800 132 Q 878 134 926 190 Q 988 232 978 320 Q 992 400 924 448 Q 868 486 800 478 Q 732 486 676 448 Q 608 400 622 320 Q 612 232 674 190 Q 722 134 800 132 Z"
                fill="#8C4A18"
                stroke="#4D2508"
                strokeWidth="4"
              />
              <path
                d="M 800 148 Q 868 152 908 202 Q 960 242 952 322 Q 962 390 906 432 Q 800 468 694 432 Q 638 390 648 322 Q 640 242 692 202 Q 732 152 800 148 Z"
                fill="#B36624"
                opacity="0.78"
              />
            </g>
          )}

          {/* Layer: Ear Tufts / Species Ears */}
          <g id="owl-ear-tufts" data-layer="ear-tufts">
            <g ref={refs.earLRef}>
              {pal.earStyle === 'tuft' && (
                <path d="M 738 232 Q 700 180 662 150 Q 682 216 708 258 Z" fill={pal.furDark} stroke="#2B1609" strokeWidth="2.5" />
              )}
              {pal.earStyle === 'fox' && (
                <g>
                  <polygon points="682,256 646,138 742,216" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
                  <polygon points="688,242 664,166 728,216" fill="#FFEADB" />
                </g>
              )}
              {pal.earStyle === 'cat' && (
                <g>
                  <polygon points="682,260 658,150 744,216" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
                  <polygon points="692,246 676,178 730,218" fill="#E39AA6" />
                </g>
              )}
              {pal.earStyle === 'elephant' && (
                <path d="M 684 228 Q 558 188 536 332 Q 532 454 654 456 Q 704 446 694 342 Z" fill={pal.furMid} stroke={pal.furDark} strokeWidth="4" />
              )}
              {pal.earStyle === 'dog' && (
                <path d="M 692 222 Q 626 238 614 346 Q 608 424 662 418 Q 694 398 704 316 Z" fill={pal.furDark} stroke="#4C2E10" strokeWidth="3" />
              )}
              {pal.earStyle === 'lion' && (
                <g>
                  <circle cx="696" cy="216" r="32" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
                  <circle cx="698" cy="218" r="17" fill="#F2CFA0" />
                </g>
              )}
              {pal.earStyle === 'panda' && (
                <circle cx="696" cy="214" r="38" fill="#26262C" stroke="#141418" strokeWidth="3" />
              )}
            </g>

            <g ref={refs.earRRef}>
              {pal.earStyle === 'tuft' && (
                <path d="M 862 232 Q 900 180 938 150 Q 918 216 892 258 Z" fill={pal.furDark} stroke="#2B1609" strokeWidth="2.5" />
              )}
              {pal.earStyle === 'fox' && (
                <g>
                  <polygon points="918,256 954,138 858,216" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
                  <polygon points="912,242 936,166 872,216" fill="#FFEADB" />
                </g>
              )}
              {pal.earStyle === 'cat' && (
                <g>
                  <polygon points="918,260 942,150 856,216" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
                  <polygon points="908,246 924,178 870,218" fill="#E39AA6" />
                </g>
              )}
              {pal.earStyle === 'elephant' && (
                <path d="M 916 228 Q 1042 188 1064 332 Q 1068 454 946 456 Q 896 446 906 342 Z" fill={pal.furMid} stroke={pal.furDark} strokeWidth="4" />
              )}
              {pal.earStyle === 'dog' && (
                <path d="M 908 222 Q 974 238 986 346 Q 992 424 938 418 Q 906 398 896 316 Z" fill={pal.furDark} stroke="#4C2E10" strokeWidth="3" />
              )}
              {pal.earStyle === 'lion' && (
                <g>
                  <circle cx="904" cy="216" r="32" fill={pal.furMid} stroke={pal.furDark} strokeWidth="3" />
                  <circle cx="902" cy="218" r="17" fill="#F2CFA0" />
                </g>
              )}
              {pal.earStyle === 'panda' && (
                <circle cx="904" cy="214" r="38" fill="#26262C" stroke="#141418" strokeWidth="3" />
              )}
            </g>
          </g>

          {/* Layer: Head */}
          <g id="owl-head" data-layer="head">
            <ellipse cx="800" cy="328" rx="134" ry="122" fill={`url(#${uid}-fur-head)`} stroke={pal.furDark} strokeWidth="3" />
            <path d="M 896 248 Q 934 316 912 390" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="9" strokeLinecap="round" />
          </g>

          {/* Layer: Facial Disc / Cheek Fur / Eye Patches */}
          <g id="owl-facial-disc" data-layer="facial-disc">
            {pal.isBird ? (
              <path
                d="M 800 426 Q 714 420 688 352 Q 674 292 724 252 Q 768 234 800 264 Q 832 234 876 252 Q 926 292 912 352 Q 886 420 800 426 Z"
                fill={pal.faceLight}
                stroke="#9C7850"
                strokeWidth="3"
              />
            ) : animalId === 'pip' ? (
              <g>
                <ellipse cx="748" cy="322" rx="44" ry="40" fill="#26262C" transform="rotate(-14 748 322)" />
                <ellipse cx="852" cy="322" rx="44" ry="40" fill="#26262C" transform="rotate(14 852 322)" />
                <ellipse cx="800" cy="378" rx="66" ry="44" fill="#FFFDF8" opacity="0.88" />
              </g>
            ) : (
              <path
                d="M 800 434 Q 704 428 696 362 Q 748 332 800 342 Q 852 332 904 362 Q 896 428 800 434 Z"
                fill={pal.faceLight}
                opacity="0.95"
              />
            )}
            {/* Subtle blush / whiskers for cat & fox */}
            {(animalId === 'misha' || animalId === 'zara') && (
              <g stroke="#2F2626" strokeWidth="2.5" opacity="0.45" strokeLinecap="round">
                <line x1="696" y1="362" x2="646" y2="354" />
                <line x1="698" y1="376" x2="644" y2="380" />
                <line x1="904" y1="362" x2="954" y2="354" />
                <line x1="902" y1="376" x2="956" y2="380" />
              </g>
            )}
          </g>

          {/* Eyes White Base */}
          <circle cx="748" cy="316" r="28" fill="#FFFDF7" stroke="#6E5238" strokeWidth="2.2" />
          <circle cx="852" cy="316" r="28" fill="#FFFDF7" stroke="#6E5238" strokeWidth="2.2" />

          {/* Layer: Irises (rich double-ring reflection) */}
          <g id="owl-irises" data-layer="irises">
            <circle cx="748" cy="316" r="22" fill={`url(#${uid}-iris)`} />
            <circle cx="748" cy="316" r="18" fill="none" stroke="#FFF4D0" strokeWidth="1.2" opacity="0.45" />
            <circle cx="852" cy="316" r="22" fill={`url(#${uid}-iris)`} />
            <circle cx="852" cy="316" r="18" fill="none" stroke="#FFF4D0" strokeWidth="1.2" opacity="0.45" />
          </g>

          {/* Layer: Pupils */}
          <g ref={refs.pupilsRef} id="owl-pupils" data-layer="pupils">
            <g clipPath={`url(#${uid}-eye-l-clip)`}>
              <circle cx="748" cy="316" r={animalId === 'misha' ? 9 : 11.5} fill="#14100D" />
              <circle cx="741" cy="308" r="5.5" fill="#FFFFFF" opacity="0.96" />
              <circle cx="755" cy="323" r="2.8" fill="#FFECC8" opacity="0.72" />
            </g>
            <g clipPath={`url(#${uid}-eye-r-clip)`}>
              <circle cx="852" cy="316" r={animalId === 'misha' ? 9 : 11.5} fill="#14100D" />
              <circle cx="845" cy="308" r="5.5" fill="#FFFFFF" opacity="0.96" />
              <circle cx="859" cy="323" r="2.8" fill="#FFECC8" opacity="0.72" />
            </g>
          </g>

          {/* Layer: Eyelids */}
          <g id="owl-eyelids" data-layer="eyelids">
            <g clipPath={`url(#${uid}-eye-l-clip)`}>
              <path ref={refs.lidTopLRef} d="M 712 288 Q 748 284 784 288 Z" fill={pal.eyelid} />
              <path ref={refs.lidBotLRef} d="M 712 350 L 784 350 Z" fill={pal.faceLight} />
            </g>
            <g clipPath={`url(#${uid}-eye-r-clip)`}>
              <path ref={refs.lidTopRRef} d="M 816 288 Q 852 284 888 288 Z" fill={pal.eyelid} />
              <path ref={refs.lidBotRRef} d="M 816 350 L 888 350 Z" fill={pal.faceLight} />
            </g>
          </g>

          {/* Layer: Brows */}
          <g id="owl-brows" data-layer="brows">
            <g ref={refs.browLRef}>
              <path d="M 702 282 Q 738 258 784 276" fill="none" stroke={pal.furDark} strokeWidth="11" strokeLinecap="round" />
            </g>
            <g ref={refs.browRRef}>
              <path d="M 898 282 Q 862 258 816 276" fill="none" stroke={pal.furDark} strokeWidth="11" strokeLinecap="round" />
            </g>
          </g>

          {/* Layer: Glasses (for Hoot & Misha — gently nudged during adjust_glasses idle habit!) */}
          <g ref={refs.glassesRef} id="owl-glasses" data-layer="glasses" opacity={pal.hasGlasses ? 1 : 0}>
            <line x1="680" y1="312" x2="710" y2="314" stroke="#B68731" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="920" y1="312" x2="890" y2="314" stroke="#B68731" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 784 314 Q 800 302 816 314" fill="none" stroke={`url(#${uid}-brass-g)`} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="748" cy="316" r="35.5" fill="#FFFDF5" fillOpacity="0.08" stroke={`url(#${uid}-brass-g)`} strokeWidth="5.8" />
            <circle cx="852" cy="316" r="35.5" fill="#FFFDF5" fillOpacity="0.08" stroke={`url(#${uid}-brass-g)`} strokeWidth="5.8" />
            <path d="M 728 298 L 740 288 M 832 298 L 844 288" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.34" />
          </g>

          {/* Mouth interior behind beak/jaw */}
          <path ref={refs.mouthInnerRef} d="M 786 376 Q 800 376 814 376 Z" fill="#421917" opacity="0" />

          {/* Layer: Lower Beak / Jaw */}
          <g ref={refs.lowerBeakRef} id="owl-lower-beak" data-layer="lower-beak">
            {pal.isBird ? (
              <path d="M 781 350 Q 800 392 819 350 Q 800 345 781 350 Z" fill="#B8761A" stroke="#6D3E08" strokeWidth="2.4" />
            ) : (
              <path d="M 772 380 Q 800 408 828 380 Q 800 376 772 380 Z" fill={pal.faceLight} stroke={pal.furDark} strokeWidth="2.5" />
            )}
          </g>

          {/* Layer: Upper Beak / Snout / Nose */}
          <g ref={refs.upperBeakRef} id="owl-upper-beak" data-layer="upper-beak">
            {pal.isBird ? (
              <g>
                <path d="M 776 348 Q 800 318 824 348 Q 800 374 776 348 Z" fill="#E8AA3C" stroke="#6D3E08" strokeWidth="2.4" />
                <path d="M 800 330 L 800 358" stroke="#FFE599" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
                <ellipse cx="791" cy="340" rx="2.1" ry="1.3" fill="#6D3E08" opacity="0.65" />
                <ellipse cx="809" cy="340" rx="2.1" ry="1.3" fill="#6D3E08" opacity="0.65" />
              </g>
            ) : !pal.hasTrunk ? (
              <g>
                <path d="M 778 352 Q 800 344 822 352 Q 814 374 800 374 Q 786 374 778 352 Z" fill={pal.nose} />
                <ellipse cx="794" cy="356" rx="6" ry="3" fill="#FFFFFF" opacity="0.32" />
                <path d="M 800 374 L 800 384 Q 784 390 770 382 M 800 384 Q 816 390 830 382" fill="none" stroke={pal.furDark} strokeWidth="3" strokeLinecap="round" />
              </g>
            ) : null}
          </g>

          {/* Tara's articulated elephant trunk */}
          {pal.hasTrunk && (
            <g ref={refs.trunkRef} id="elephant-trunk">
              <path
                d="M 768 352 Q 778 446 798 468 Q 818 474 822 454 Q 812 434 832 352 Z"
                fill={pal.furMid}
                stroke={pal.furDark}
                strokeWidth="3.5"
              />
              <g stroke={pal.furDark} strokeWidth="2" opacity="0.4" fill="none" strokeLinecap="round">
                <path d="M 782 378 Q 800 384 818 378" />
                <path d="M 784 402 Q 800 408 816 402" />
                <path d="M 786 426 Q 800 432 814 426" />
              </g>
              {/* Small gentle ivory tusks */}
              <path d="M 760 376 Q 748 408 758 424 Q 770 406 774 378 Z" fill="#FFF7E2" stroke="#D1C2A5" strokeWidth="2" />
              <path d="M 840 376 Q 852 408 842 424 Q 830 406 826 378 Z" fill="#FFF7E2" stroke="#D1C2A5" strokeWidth="2" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}
