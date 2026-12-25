import React from 'react';

export type SideCharacterId =
  | 'rekha_reception'
  | 'raju_grocer'
  | 'sharma_clerk'
  | 'meena_waiter'
  | 'anita_doctor'
  | 'priya_airport'
  | 'iyer_bank'
  | 'fatima_hotel'
  | 'murugan_bus'
  | 'kavya_books'
  | 'das_post'
  | 'lakshmi_library'
  | 'arjun_friend'
  | 'maya_mall'
  | 'nair_teacher'
  | 'inspector_ravi'
  | 'dean_kulkarni'
  | 'hr_sonia'
  | 'guide_karthik'
  | 'walker_divya';

interface SideCharacterProps {
  id: SideCharacterId;
  speaking?: boolean;
  className?: string;
}

export interface SideCharacterMeta {
  name: string;
  role: string;
  voicePitch: number;
  voiceRate: number;
  voiceStyle: 'warm' | 'friendly' | 'calm' | 'neutral';
  voiceEnvKey: string;
  preferFemale: boolean;
}

export const SIDE_CHARACTER_META: Record<SideCharacterId, SideCharacterMeta> = {
  rekha_reception: { name: 'Rekha', role: 'Front Desk Receptionist', voicePitch: 1.06, voiceRate: 0.98, voiceStyle: 'warm', voiceEnvKey: 'FISH_VOICE_REKHA_RECEPTION', preferFemale: true },
  raju_grocer: { name: 'Raju', role: 'Neighbourhood Grocer', voicePitch: 0.96, voiceRate: 1.04, voiceStyle: 'friendly', voiceEnvKey: 'FISH_VOICE_RAJU_GROCER', preferFemale: false },
  sharma_clerk: { name: 'Suresh', role: 'Railway Ticket Clerk', voicePitch: 0.84, voiceRate: 1.06, voiceStyle: 'neutral', voiceEnvKey: 'FISH_VOICE_SHARMA_CLERK', preferFemale: false },
  meena_waiter: { name: 'Meena', role: 'Restaurant Server', voicePitch: 1.14, voiceRate: 1.03, voiceStyle: 'warm', voiceEnvKey: 'FISH_VOICE_MEENA_WAITER', preferFemale: true },
  anita_doctor: { name: 'Anita', role: 'Family Physician', voicePitch: 1.01, voiceRate: 0.92, voiceStyle: 'calm', voiceEnvKey: 'FISH_VOICE_ANITA_DOCTOR', preferFemale: true },
  priya_airport: { name: 'Priya', role: 'Check-in Officer', voicePitch: 1.1, voiceRate: 1.02, voiceStyle: 'friendly', voiceEnvKey: 'FISH_VOICE_PRIYA_AIRPORT', preferFemale: true },
  iyer_bank: { name: 'Arun', role: 'Bank Counter Officer', voicePitch: 0.82, voiceRate: 0.94, voiceStyle: 'calm', voiceEnvKey: 'FISH_VOICE_IYER_BANK', preferFemale: false },
  fatima_hotel: { name: 'Fatima', role: 'Hotel Receptionist', voicePitch: 1.04, voiceRate: 0.95, voiceStyle: 'warm', voiceEnvKey: 'FISH_VOICE_FATIMA_HOTEL', preferFemale: true },
  murugan_bus: { name: 'Murugan', role: 'Bus Stand Conductor', voicePitch: 0.91, voiceRate: 1.08, voiceStyle: 'friendly', voiceEnvKey: 'FISH_VOICE_MURUGAN_BUS', preferFemale: false },
  kavya_books: { name: 'Kavya', role: 'Bookshop Owner', voicePitch: 1.12, voiceRate: 0.94, voiceStyle: 'warm', voiceEnvKey: 'FISH_VOICE_KAVYA_BOOKS', preferFemale: true },
  das_post: { name: 'Deepak', role: 'Post Office Clerk', voicePitch: 0.88, voiceRate: 0.91, voiceStyle: 'neutral', voiceEnvKey: 'FISH_VOICE_DAS_POST', preferFemale: false },
  lakshmi_library: { name: 'Lakshmi', role: 'Head Librarian', voicePitch: 0.98, voiceRate: 0.88, voiceStyle: 'calm', voiceEnvKey: 'FISH_VOICE_LAKSHMI_LIBRARY', preferFemale: true },
  arjun_friend: { name: 'Arjun', role: 'Birthday Host & Friend', voicePitch: 1.03, voiceRate: 1.07, voiceStyle: 'friendly', voiceEnvKey: 'FISH_VOICE_ARJUN_FRIEND', preferFemale: false },
  maya_mall: { name: 'Maya', role: 'Mall Help Desk Host', voicePitch: 1.16, voiceRate: 1.05, voiceStyle: 'warm', voiceEnvKey: 'FISH_VOICE_MAYA_MALL', preferFemale: true },
  nair_teacher: { name: 'Venkat', role: 'English Class Teacher', voicePitch: 0.86, voiceRate: 0.93, voiceStyle: 'calm', voiceEnvKey: 'FISH_VOICE_NAIR_TEACHER', preferFemale: false },
  inspector_ravi: { name: 'Ravi', role: 'Public Help Desk Officer', voicePitch: 0.78, voiceRate: 0.96, voiceStyle: 'neutral', voiceEnvKey: 'FISH_VOICE_INSPECTOR_RAVI', preferFemale: false },
  dean_kulkarni: { name: 'Kiran', role: 'Admissions Officer', voicePitch: 0.8, voiceRate: 0.9, voiceStyle: 'calm', voiceEnvKey: 'FISH_VOICE_DEAN_KULKARNI', preferFemale: false },
  hr_sonia: { name: 'Sonia', role: 'Hiring Manager', voicePitch: 1.0, voiceRate: 1.01, voiceStyle: 'neutral', voiceEnvKey: 'FISH_VOICE_HR_SONIA', preferFemale: true },
  guide_karthik: { name: 'Karthik', role: 'Tourist Info Guide', voicePitch: 0.98, voiceRate: 1.03, voiceStyle: 'friendly', voiceEnvKey: 'FISH_VOICE_GUIDE_KARTHIK', preferFemale: false },
  walker_divya: { name: 'Divya', role: 'Friendly Local Guide', voicePitch: 1.2, voiceRate: 1.0, voiceStyle: 'warm', voiceEnvKey: 'FISH_VOICE_WALKER_DIVYA', preferFemale: true },
};

/**
 * Original illustrated side characters rendered cleanly in SVG for the waiting hall
 * and Real-Life Talk scenarios. Zero external art or copyrighted designs.
 */
export function SideCharacterAvatar({ id, speaking = false, className = 'w-44 h-48' }: SideCharacterProps): React.ReactElement {
  const skin =
    id === 'raju_grocer' || id === 'sharma_clerk' || id === 'iyer_bank' || id === 'murugan_bus' || id === 'das_post' || id === 'inspector_ravi' || id === 'dean_kulkarni'
      ? '#C9936D'
      : id === 'fatima_hotel' || id === 'kavya_books' || id === 'maya_mall' || id === 'hr_sonia'
      ? '#E3B694'
      : '#DDA982';
  const skinDark = '#A87451';

  const outfitMap: Record<SideCharacterId, { body: string; accent: string; hair: string; extra: string }> = {
    rekha_reception: { body: '#2A6B6E', accent: '#D98B4E', hair: '#231A16', extra: 'saree' },
    raju_grocer: { body: '#E5E7EB', accent: '#15803D', hair: '#2B211C', extra: 'apron' },
    sharma_clerk: { body: '#4B6B8A', accent: '#1F3A52', hair: '#6B7280', extra: 'glasses' },
    meena_waiter: { body: '#7C2D36', accent: '#F5EFE6', hair: '#231915', extra: 'waiter' },
    anita_doctor: { body: '#F8FAFC', accent: '#0F766E', hair: '#211815', extra: 'doctor' },
    priya_airport: { body: '#1E3A5F', accent: '#F59E0B', hair: '#231A16', extra: 'scarf' },
    iyer_bank: { body: '#374151', accent: '#1D4ED8', hair: '#7D8490', extra: 'tie' },
    fatima_hotel: { body: '#4A2C4D', accent: '#E0B865', hair: '#261B17', extra: 'lanyard' },
    murugan_bus: { body: '#78716C', accent: '#F59E0B', hair: '#231915', extra: 'lanyard' },
    kavya_books: { body: '#C2410C', accent: '#FDE68A', hair: '#2B1F19', extra: 'scarf' },
    das_post: { body: '#475569', accent: '#DC2626', hair: '#64748B', extra: 'tie' },
    lakshmi_library: { body: '#0F766E', accent: '#FCD34D', hair: '#231A16', extra: 'saree' },
    arjun_friend: { body: '#2563EB', accent: '#FACC15', hair: '#1E1B18', extra: 'scarf' },
    maya_mall: { body: '#BE185D', accent: '#FBCFE8', hair: '#231A16', extra: 'lanyard' },
    nair_teacher: { body: '#334155', accent: '#0D9488', hair: '#52525B', extra: 'tie' },
    inspector_ravi: { body: '#92400E', accent: '#FDE047', hair: '#1E1B18', extra: 'lanyard' },
    dean_kulkarni: { body: '#1E3A8A', accent: '#F59E0B', hair: '#64748B', extra: 'tie' },
    hr_sonia: { body: '#312E81', accent: '#C4B5FD', hair: '#1E1B18', extra: 'scarf' },
    guide_karthik: { body: '#047857', accent: '#FDE68A', hair: '#2B1F19', extra: 'lanyard' },
    walker_divya: { body: '#0284C7', accent: '#FEF08A', hair: '#231A16', extra: 'scarf' },
  };

  const style = outfitMap[id];
  const isFemale = SIDE_CHARACTER_META[id].preferFemale;

  return (
    <svg viewBox="0 0 220 240" className={className} role="img" aria-label={SIDE_CHARACTER_META[id].name}>
      {/* Soft shadow */}
      <ellipse cx="110" cy="226" rx="68" ry="10" fill="#0F172A" opacity="0.18" />

      {/* Shoulders & outfit */}
      <path d="M 30 232 C 36 164 66 138 110 138 C 154 138 184 164 190 232 Z" fill={style.body} stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />

      {/* Outfit signature details */}
      {style.extra === 'apron' && (
        <>
          <path d="M 68 148 L 152 148 L 160 232 L 60 232 Z" fill={style.accent} />
          <path d="M 80 148 L 80 138 M 140 148 L 140 138" stroke={style.accent} strokeWidth="7" strokeLinecap="round" />
          <rect x="86" y="182" width="48" height="28" rx="4" fill="#166534" />
        </>
      )}
      {style.extra === 'saree' && (
        <path d="M 52 152 C 92 140 138 164 172 232 L 130 232 C 98 192 70 174 42 184 Z" fill={style.accent} />
      )}
      {style.extra === 'waiter' && (
        <>
          <path d="M 82 138 L 110 176 L 138 138 Z" fill={style.accent} />
          <path d="M 74 190 L 146 190 L 152 232 L 68 232 Z" fill="#1F2937" />
          <rect x="128" y="156" width="22" height="10" rx="3" fill="#FDE68A" />
        </>
      )}
      {style.extra === 'doctor' && (
        <>
          <path d="M 82 138 L 110 194 L 138 138 Z" fill={style.accent} />
          {/* Stethoscope */}
          <path d="M 86 142 C 74 174 88 202 108 202 C 128 202 144 176 134 142" fill="none" stroke="#334155" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="108" cy="204" r="9" fill="#CBD5E1" stroke="#334155" strokeWidth="3" />
        </>
      )}
      {style.extra === 'scarf' && (
        <>
          <path d="M 82 140 Q 110 162 138 140 L 130 160 Q 110 174 90 160 Z" fill={style.accent} />
          <path d="M 122 154 L 146 184 L 134 190 L 112 162 Z" fill="#D97706" />
        </>
      )}
      {(style.extra === 'tie' || style.extra === 'glasses') && (
        <>
          <path d="M 88 138 L 110 176 L 132 138 Z" fill="#FFFFFF" />
          <path d="M 103 142 L 117 142 L 114 156 L 106 156 Z" fill={style.accent} />
          <path d="M 106 156 L 114 156 L 120 218 L 110 228 L 100 218 Z" fill={style.accent} />
        </>
      )}
      {style.extra === 'lanyard' && (
        <>
          <path d="M 92 138 L 110 186 L 128 138" fill="none" stroke={style.accent} strokeWidth="5" />
          <rect x="97" y="184" width="26" height="32" rx="4" fill="#FFFDF8" stroke="#D9B25F" strokeWidth="2" />
          <rect x="102" y="191" width="16" height="4" rx="2" fill="#4A2C4D" />
        </>
      )}

      {/* Neck */}
      <rect x="92" y="110" width="36" height="34" rx="12" fill={skinDark} />
      <rect x="94" y="108" width="32" height="30" rx="11" fill={skin} />

      {/* Hair behind head for female characters */}
      {isFemale && <circle cx="110" cy="48" r="24" fill={style.hair} />}
      {isFemale && <circle cx="110" cy="82" r="44" fill={style.hair} />}

      {/* Ears */}
      <circle cx="71" cy="80" r="10" fill={skinDark} />
      <circle cx="149" cy="80" r="10" fill={skinDark} />

      {/* Face */}
      <ellipse cx="110" cy="78" rx="38" ry="44" fill={skin} stroke="#3B261A" strokeWidth="2.5" />

      {/* Cap for Raju Bhaiya */}
      {id === 'raju_grocer' ? (
        <>
          <path d="M 70 60 C 74 26 146 26 150 60 Z" fill="#15803D" stroke="#0F4C24" strokeWidth="2.5" />
          <path d="M 66 58 Q 110 70 156 58 L 164 66 Q 110 76 64 66 Z" fill="#166534" />
        </>
      ) : (
        <path
          d={
            isFemale
              ? 'M 72 68 C 72 30 148 30 148 68 C 132 48 92 48 72 68 Z'
              : 'M 72 70 C 70 30 150 30 148 70 C 138 50 116 42 72 70 Z'
          }
          fill={style.hair}
        />
      )}

      {/* Bindi for Indian female characters */}
      {(id === 'rekha_reception' || id === 'meena_waiter' || id === 'anita_doctor' || id === 'lakshmi_library' || id === 'kavya_books') && (
        <circle cx="110" cy="60" r="3" fill="#B91C1C" />
      )}

      {/* Brows */}
      <path d="M 86 67 Q 95 62 103 67" stroke="#2B1F19" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M 117 67 Q 125 62 134 67" stroke="#2B1F19" strokeWidth="3.2" strokeLinecap="round" fill="none" />

      {/* Eyes */}
      <circle cx="95" cy="77" r="3.6" fill="#1F1612" />
      <circle cx="125" cy="77" r="3.6" fill="#1F1612" />
      <circle cx="96.2" cy="75.8" r="1.2" fill="#FFFFFF" />
      <circle cx="126.2" cy="75.8" r="1.2" fill="#FFFFFF" />

      {/* Glasses */}
      {(id === 'rekha_reception' || id === 'sharma_clerk' || id === 'iyer_bank' || id === 'anita_doctor' || id === 'lakshmi_library' || id === 'das_post' || id === 'nair_teacher' || id === 'dean_kulkarni' || id === 'hr_sonia') && (
        <g stroke="#334155" strokeWidth="2.4" fill="none">
          <rect x="83" y="69" width="23" height="15" rx="6" />
          <rect x="114" y="69" width="23" height="15" rx="6" />
          <line x1="106" y1="76" x2="114" y2="76" />
        </g>
      )}

      {/* Moustache */}
      {(id === 'raju_grocer' || id === 'sharma_clerk' || id === 'murugan_bus' || id === 'das_post' || id === 'inspector_ravi' || id === 'dean_kulkarni') && (
        <path d="M 94 96 Q 110 90 126 96 Q 110 100 94 96 Z" fill={style.hair} />
      )}

      {/* Mouth */}
      {speaking ? (
        <ellipse cx="110" cy="103" rx="9" ry="5.5" fill="#7F1D1D" />
      ) : (
        <path d="M 97 101 Q 110 110 123 101" fill="none" stroke="#6E3028" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  );
}
