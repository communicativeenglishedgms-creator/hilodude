import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 20, children, className = '', ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function HomeLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 11.2 12 4l9 7.2" />
      <path d="M5.5 10.2V20h13v-9.8" />
      <path d="M10 20v-5h4v5" />
    </Base>
  );
}

export function TalkLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 6h16v10H10l-4 3.5V16H4z" />
      <path d="M8 10h8M8 13h5" />
    </Base>
  );
}

export function InterviewLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="9" y="3.5" width="6" height="10" rx="3" />
      <path d="M6 10.5a6 6 0 0 0 12 0" />
      <path d="M12 16.5v4M8.5 20.5h7" />
    </Base>
  );
}

export function WordsLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4" y="4" width="12" height="15" rx="1.5" />
      <path d="M8 19v1.5h12v-15H16" />
      <path d="M7.5 9h5M7.5 12.5h4" />
    </Base>
  );
}

export function TamilLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <text
        x="12"
        y="15.8"
        textAnchor="middle"
        fill="currentColor"
        stroke="none"
        fontSize="11"
        fontWeight="700"
        fontFamily="Noto Sans Tamil, sans-serif"
      >
        அ
      </text>
    </Base>
  );
}

export function GrammarLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 4h11l3 3v13H5z" />
      <path d="M15 4v4h4M8 12h8M8 16h5" />
    </Base>
  );
}

export function BusLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3.5" y="5" width="17" height="12" rx="2" />
      <path d="M3.5 11.5h17M7.5 17v2.5M16.5 17v2.5" />
      <circle cx="7.5" cy="14.5" r="0.8" fill="currentColor" />
      <circle cx="16.5" cy="14.5" r="0.8" fill="currentColor" />
    </Base>
  );
}

export function TicketLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3.5 7h17v3a2 2 0 0 0 0 4v3h-17v-3a2 2 0 0 0 0-4z" />
      <path d="M10 7v10" strokeDasharray="2 2" />
    </Base>
  );
}

export function BadgeLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="5" y="4.5" width="14" height="16" rx="1.5" />
      <path d="M9.5 4.5V3h5v1.5" />
      <circle cx="12" cy="11" r="2.2" />
      <path d="M8.5 16.5c1.2-1.8 5.8-1.8 7 0" />
    </Base>
  );
}

export function CassetteLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3" y="6" width="18" height="12" rx="1.5" />
      <circle cx="8.5" cy="12" r="2" />
      <circle cx="15.5" cy="12" r="2" />
      <path d="M6.5 18l1.2-2.5h8.6l1.2 2.5" />
    </Base>
  );
}

export function DiceLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
      <circle cx="15.5" cy="8.5" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="8.5" cy="15.5" r="1" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
    </Base>
  );
}

export function FlipLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 9h14l-3.5-3.5" />
      <path d="M20 15H6l3.5 3.5" />
    </Base>
  );
}

export function RescueLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M6 6l3.5 3.5M18 6l-3.5 3.5M6 18l3.5-3.5M18 18l-3.5-3.5" />
    </Base>
  );
}

export function DialLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 13l3.8-3.8" />
      <path d="M12 3.5v1.5M5.2 6.5l1 1M18.8 6.5l-1 1" />
    </Base>
  );
}

export function PauseMapLineIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 16v-8M7.5 19V5M11 14v-4M14.5 12h2M18 18V6M21 15v-6" />
    </Base>
  );
}

export function HandUnderline({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 10"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2 6.2C24 2.8 54 8.2 82 5.4c14-1.4 26-0.8 36 0.6"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandArrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 42 16" fill="none" aria-hidden="true" className={className}>
      <path
        d="M2 10.5C12 5.5 26 7.5 38 8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M32 3.5 39 8l-6.5 5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
