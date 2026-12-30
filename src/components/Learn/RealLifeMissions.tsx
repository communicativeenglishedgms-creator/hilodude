import { useState } from 'react';
import {
  Briefcase,
  Bus,
  Calendar,
  Check,
  Landmark,
  Languages,
  Pill,
  Volume2,
} from 'lucide-react';
import { SpeechService } from '@/src/services/SpeechService';

export interface MissionPart {
  id: string;
  label: string;
  value: string;
  meaning: string;
  tamil: string;
  isTaskTarget?: boolean;
}

export interface RealLifeMission {
  id: string;
  title: string;
  documentKind: string;
  disclaimer?: string;
  taskPrompt: string;
  taskDoneMessage: string;
  icon: typeof Bus;
  parts: MissionPart[];
}

export const REAL_LIFE_MISSIONS: RealLifeMission[] = [
  {
    id: 'bus-ticket',
    title: 'Bus Ticket',
    documentKind: 'Practice example · Express coach ticket',
    taskPrompt: 'Task: Find which platform the bus leaves from and tap it.',
    taskDoneMessage: 'Found it. Platform 4 is where you board the bus.',
    icon: Bus,
    parts: [
      {
        id: 'route',
        label: 'Route',
        value: 'Chennai (CMBT) → Coimbatore',
        meaning: 'Start city on the left, destination city on the right.',
        tamil: 'இடது பக்கம் புறப்படும் ஊர் (சென்னை), வலது பக்கம் செல்ல வேண்டிய ஊர் (கோயம்புத்தூர்).',
      },
      {
        id: 'dep',
        label: 'Departure',
        value: '21:30 (9:30 PM)',
        meaning: 'The exact time the bus leaves. Arrive 15 minutes earlier.',
        tamil: 'பேருந்து புறப்படும் நேரம். 15 நிமிடம் முன்பே சென்று விடுங்கள்.',
      },
      {
        id: 'platform',
        label: 'Boarding Platform',
        value: 'Platform 4, Bay B',
        meaning: 'The numbered gate where your bus waits.',
        tamil: 'உங்கள் பேருந்து நிற்கும் நடைமேடை எண் (Platform 4).',
        isTaskTarget: true,
      },
      {
        id: 'seat',
        label: 'Seat',
        value: 'L12 (Lower Window)',
        meaning: 'Your assigned berth or seat. L means lower deck.',
        tamil: 'உங்கள் இருக்கை எண். L என்றால் கீழ் வரிசை இருக்கை.',
      },
      {
        id: 'pnr',
        label: 'PNR / Ref',
        value: 'HD-4821-SIM',
        meaning: 'Sample booking number shown to the conductor if asked.',
        tamil: 'முன்பதிவு குறிப்பு எண் (இது பயிற்சிக்கான மாதிரி எண்).',
      },
    ],
  },
  {
    id: 'job-email',
    title: 'Job Email',
    documentKind: 'Practice example · Hiring team message',
    taskPrompt: 'Task: Tap the line that asks you to reply and confirm.',
    taskDoneMessage: 'Ready to reply. Always confirm within the deadline asked.',
    icon: Briefcase,
    parts: [
      {
        id: 'subject',
        label: 'Subject line',
        value: 'Shortlisted: Customer Support Associate',
        meaning: 'Tells you the topic right away: you moved to the next step.',
        tamil: 'நீங்கள் அடுத்த கட்டத்திற்குத் தேர்வாகியுள்ளீர்கள் என்பதைத் தெரிவிக்கும் தலைப்பு.',
      },
      {
        id: 'greeting',
        label: 'Greeting',
        value: 'Dear Meera,',
        meaning: 'A polite formal opening using your name.',
        tamil: 'உங்கள் பெயரைப் பயன்படுத்தி மரியாதையாகத் தொடங்கும் வணக்கம்.',
      },
      {
        id: 'body',
        label: 'Main message',
        value: 'We reviewed your application and would like to invite you to a 20-minute call.',
        meaning: 'Explains clearly why they wrote and how long the call lasts.',
        tamil: 'உங்கள் விண்ணப்பத்தைப் பார்த்து 20 நிமிட நேர்காணலுக்கு அழைக்கிறார்கள்.',
      },
      {
        id: 'cta',
        label: 'Action requested',
        value: 'Please reply by Thursday at 5:00 PM to confirm your time slot.',
        meaning: 'This tells you what to do next and the exact deadline.',
        tamil: 'வியாழக்கிழமை மாலை 5 மணிக்குள் பதில் அனுப்பி உங்கள் நேரத்தை உறுதிப்படுத்த வேண்டும்.',
        isTaskTarget: true,
      },
      {
        id: 'signoff',
        label: 'Sign-off',
        value: 'Best regards, Hiring Team',
        meaning: 'A calm, professional closing for work emails.',
        tamil: 'அலுவலக மின்னஞ்சலின் மரியாதையான நிறைவு வரி.',
      },
    ],
  },
  {
    id: 'medicine-label',
    title: 'Medicine Label',
    documentKind: 'Practice example · Sample tablet carton',
    disclaimer: 'Practice example only. Not real medical advice. Always follow a doctor or pharmacist.',
    taskPrompt: 'Task: Tap the section that explains when the tablet should be taken.',
    taskDoneMessage: 'Good catch. Checking timing instructions helps you read labels safely.',
    icon: Pill,
    parts: [
      {
        id: 'name',
        label: 'Product name',
        value: 'Sample Care Tablet (Practice Label)',
        meaning: 'Identifies what is inside the box. Always verify the exact name.',
        tamil: 'மருந்துப் பெட்டியின் உள்ளே என்ன உள்ளது என்பதைக் காட்டும் பெயர்.',
      },
      {
        id: 'timing',
        label: 'Timing instruction',
        value: 'Take after a meal with water, as directed by your doctor.',
        meaning: 'Explains how and when it is taken. "After a meal" means do not take on an empty stomach.',
        tamil: 'உணவுக்குப் பின் தண்ணீருடன் மருத்துவர் கூறியபடி எடுத்துக் கொள்ள வேண்டும் என்பதைச் சொல்கிறது.',
        isTaskTarget: true,
      },
      {
        id: 'storage',
        label: 'Storage',
        value: 'Store in a cool, dry place away from sunlight.',
        meaning: 'Keep away from heat, steam, and direct sun.',
        tamil: 'வெயில் படாத குளிர்ச்சியான, உலர்ந்த இடத்தில் வைக்க வேண்டும்.',
      },
      {
        id: 'expiry',
        label: 'Use before',
        value: 'EXP: 08 / 2028 (Sample Date)',
        meaning: 'Do not use after the expiry month and year printed here.',
        tamil: 'காலாவதியாகும் மாதம் மற்றும் ஆண்டு. இந்தத் தேதிக்குப் பின் பயன்படுத்தக் கூடாது.',
      },
    ],
  },
  {
    id: 'bank-message',
    title: 'Bank Message',
    documentKind: 'Practice example · Sample SMS alert',
    disclaimer: 'Practice example only. Not real financial advice. Never share OTP or PIN codes.',
    taskPrompt: 'Task: Tap the safety warning telling you what to protect.',
    taskDoneMessage: 'Spotted it. Real banks never ask you to share your OTP or PIN.',
    icon: Landmark,
    parts: [
      {
        id: 'type',
        label: 'Alert type',
        value: 'Debit Alert · Sample Account XX1234',
        meaning: '"Debit" means money left the account; "Credit" means money entered.',
        tamil: '"Debit" என்றால் கணக்கிலிருந்து பணம் எடுக்கப்பட்டது. "Credit" என்றால் பணம் வந்தது.',
      },
      {
        id: 'amount',
        label: 'Amount & date',
        value: 'INR 450.00 (sample) on 12 May',
        meaning: 'Shows how much moved and on which date.',
        tamil: 'எவ்வளவு தொகை மற்றும் எந்தத் தேதியில் பரிவர்த்தனை நடந்தது என்பதைக் காட்டுகிறது.',
      },
      {
        id: 'merchant',
        label: 'Merchant',
        value: 'Paid to: City Book Store',
        meaning: 'The shop or service that received the payment.',
        tamil: 'பணத்தைப் பெற்ற கடை அல்லது சேவையின் பெயர்.',
      },
      {
        id: 'safety',
        label: 'Safety line',
        value: 'If not done by you, contact official support. Never share your OTP or PIN.',
        meaning: 'Tells you how to stay safe if you do not recognize the payment.',
        tamil: 'நீங்கள் செய்யாத பரிவர்த்தனையாக இருந்தால் வங்கியின் அதிகாரப்பூர்வ எண்ணைத் தொடர்பு கொள்ளவும். OTP அல்லது PIN பகிர வேண்டாம்.',
        isTaskTarget: true,
      },
    ],
  },
  {
    id: 'interview-invite',
    title: 'Interview Invite',
    documentKind: 'Practice example · Calendar invitation',
    taskPrompt: 'Task: Tap the line that explains how to join the meeting.',
    taskDoneMessage: 'Prepared. Test your audio and camera five minutes before joining.',
    icon: Calendar,
    parts: [
      {
        id: 'event',
        label: 'Event title',
        value: 'First-Round Interview — Junior Analyst',
        meaning: 'The stage of hiring and the job title.',
        tamil: 'நேர்காணலின் கட்டம் மற்றும் பதவியின் பெயர்.',
      },
      {
        id: 'when',
        label: 'Date & time zone',
        value: 'Tuesday, 10:30 AM – 11:00 AM (IST)',
        meaning: 'Check the time zone letters (like IST) so you never join late.',
        tamil: 'தேதி மற்றும் நேர மண்டலம் (IST). எப்போதும் நேர மண்டலத்தைச் சரிபார்க்கவும்.',
      },
      {
        id: 'join',
        label: 'Meeting link',
        value: 'Join via video link (example-room.invalid) 5 minutes early',
        meaning: 'Click this link slightly early so audio checks finish calmly.',
        tamil: 'நேர்காணலுக்கு 5 நிமிடம் முன்பாக வீடியோ இணைப்பைத் திறந்து தயாராக இருங்கள்.',
        isTaskTarget: true,
      },
      {
        id: 'panel',
        label: 'Host / Panel',
        value: 'Host: Priya Nair, Team Lead',
        meaning: 'The person you will speak with, helpful for greeting them by name.',
        tamil: 'நீங்கள் பேசப் போகும் நபரின் பெயர் மற்றும் பதவி.',
      },
    ],
  },
];

export default function RealLifeMissions() {
  const [missionIdx, setMissionIdx] = useState(0);
  const [selectedPartId, setSelectedPartId] = useState<string>(REAL_LIFE_MISSIONS[0].parts[0].id);
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [showTamil, setShowTamil] = useState(false);

  const mission = REAL_LIFE_MISSIONS[missionIdx];
  const selectedPart = mission.parts.find((p) => p.id === selectedPartId) || mission.parts[0];
  const missionDone = Boolean(completedIds[mission.id]);

  function handleSelectMission(idx: number) {
    setMissionIdx(idx);
    setSelectedPartId(REAL_LIFE_MISSIONS[idx].parts[0].id);
    setShowTamil(false);
  }

  function handleTapPart(part: MissionPart) {
    setSelectedPartId(part.id);
    if (part.isTaskTarget) {
      setCompletedIds((prev) => ({ ...prev, [mission.id]: true }));
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
          Real-Life Missions
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white">
          Read everyday documents with confidence.
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Tap any part of a practice document to see what it means in plain English and Tamil, then complete the small reading task.
        </p>
      </header>

      {/* Document selector tabs */}
      <div
        role="tablist"
        aria-label="Choose a real-life practice document"
        className="flex flex-wrap gap-2"
      >
        {REAL_LIFE_MISSIONS.map((m, idx) => {
          const Icon = m.icon;
          const active = idx === missionIdx;
          const done = Boolean(completedIds[m.id]);
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectMission(idx)}
              className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:border-blue-400 text-blue-800 dark:text-blue-200'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{m.title}</span>
              {done && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {/* Main split reader: Left = annotated document, Right = live meaning & task */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-300 dark:border-slate-700 bg-[#FDFCFA] dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-100/90 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-300">
              {mission.documentKind}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tap a line to inspect
            </span>
          </div>

          {mission.disclaimer && (
            <div className="px-5 py-2.5 bg-amber-50/90 dark:bg-amber-950/35 border-b border-amber-200 dark:border-amber-900 text-xs font-medium text-amber-900 dark:text-amber-200">
              {mission.disclaimer}
            </div>
          )}

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {mission.parts.map((part) => {
              const isSelected = part.id === selectedPart.id;
              const isFound = missionDone && part.isTaskTarget;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => handleTapPart(part)}
                  className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-950/45'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-num font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {part.label}
                    </span>
                    {isFound && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" /> Found
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-base sm:text-lg font-medium mt-1 ${
                      isSelected
                        ? 'text-blue-900 dark:text-blue-100'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {part.value}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inspector panel */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Practical reading task */}
          <div
            className={`rounded-2xl border p-5 space-y-2 ${
              missionDone
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {missionDone ? 'Task completed' : 'Reading task'}
            </p>
            <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-white leading-relaxed">
              {missionDone ? mission.taskDoneMessage : mission.taskPrompt}
            </p>
          </div>

          {/* Meaning of selected part */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                {selectedPart.label}
              </p>
              <p className="font-display font-bold text-xl text-slate-900 dark:text-white mt-1">
                {selectedPart.value}
              </p>
            </div>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedPart.meaning}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => SpeechService.speak(selectedPart.value, { englishOnly: true, rate: 0.92 })}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold inline-flex items-center gap-2 hover:border-blue-600 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                Say it aloud
              </button>
              <button
                type="button"
                onClick={() => setShowTamil((v) => !v)}
                aria-expanded={showTamil}
                className={`min-h-[42px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                  showTamil
                    ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                    : 'border-slate-300 dark:border-slate-700 hover:border-blue-600'
                }`}
              >
                <Languages className="w-4 h-4" />
                Tamil help
              </button>
            </div>

            {showTamil && (
              <p className="font-tamil text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-100 bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-900 rounded-xl px-4 py-3">
                {selectedPart.tamil}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
