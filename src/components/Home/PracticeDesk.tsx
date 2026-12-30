import { useMemo, useState } from 'react';
import { useAppStore } from '@/src/store/useAppStore';
import { loadScenarioProgress } from '@/src/components/RealLifeTalk/RealLifeTalkHub';
import {
  BadgeLineIcon,
  CassetteLineIcon,
  DiceLineIcon,
  GrammarLineIcon,
  HandArrow,
  TicketLineIcon,
  WordsLineIcon,
} from '@/src/components/Icons/NotebookIcons';

export type DeskObjectId = 'talk' | 'interview' | 'vocab' | 'grammar' | 'tamil' | 'arcade';

interface PracticeDeskProps {
  onOpen: (id: DeskObjectId) => void;
}

interface DeskItem {
  id: DeskObjectId;
  title: string;
  objectLabel: string;
  desc: string;
  progress: string;
  bg: string;
  ink: string;
  tilt: string;
  Icon: typeof TicketLineIcon;
  span: string;
}

export function PracticeDesk({ onOpen }: PracticeDeskProps) {
  const { reports, learnedWords, grammarProgress, attempts } = useAppStore();
  const [mobileView, setMobileView] = useState<'pile' | 'list'>('pile');

  const scenarioProgress = useMemo(() => loadScenarioProgress(), []);
  const passedScenarios = useMemo(
    () =>
      Object.values(scenarioProgress.completed).filter((c) => {
        const stars = c.stars ?? (c.bestScore >= 85 ? 3 : c.bestScore >= 65 ? 2 : 1);
        return stars >= 2;
      }).length,
    [scenarioProgress]
  );

  const avgGrammar = useMemo(() => {
    if (!grammarProgress.length) return 0;
    const sum = grammarProgress.reduce((acc, g) => acc + (g.masteryPct || 0), 0);
    return Math.round(sum / grammarProgress.length);
  }, [grammarProgress]);

  const items: DeskItem[] = [
    {
      id: 'talk',
      title: 'Real-Life Talk',
      objectLabel: 'Bus ticket',
      desc: '20 everyday town places: grocery, bus stand, clinic, bank, and more.',
      progress: `${passedScenarios}/20 passed`,
      bg: '#D9432F',
      ink: '#FFFDF8',
      tilt: 'nb-desk-tilt-a',
      Icon: TicketLineIcon,
      span: 'lg:col-span-5',
    },
    {
      id: 'interview',
      title: 'Interview Room',
      objectLabel: 'ID badge',
      desc: 'Practice HR, college, and job rounds with honest answer checks.',
      progress: `${reports.length} completed`,
      bg: '#3D7EA6',
      ink: '#FFFDF8',
      tilt: 'nb-desk-tilt-b',
      Icon: BadgeLineIcon,
      span: 'lg:col-span-4',
    },
    {
      id: 'vocab',
      title: 'Vocabulary',
      objectLabel: 'Flashcard stack',
      desc: 'Daily word card, synonyms, and spoken pronunciation drills.',
      progress: `${learnedWords.length} learned`,
      bg: '#E9A820',
      ink: '#1C1B19',
      tilt: 'nb-desk-tilt-c',
      Icon: WordsLineIcon,
      span: 'lg:col-span-3',
    },
    {
      id: 'grammar',
      title: 'Grammar & Labs',
      objectLabel: 'Ruled notebook',
      desc: 'Living English labs, Word-Order Flip, Tone Dial, and Repair drills.',
      progress: `${avgGrammar}% avg mastery`,
      bg: '#2F6B4F',
      ink: '#FFFDF8',
      tilt: 'nb-desk-tilt-b',
      Icon: GrammarLineIcon,
      span: 'lg:col-span-4',
    },
    {
      id: 'tamil',
      title: 'Listening & Tamil',
      objectLabel: 'Cassette tape',
      desc: 'Tamil-to-English speaking zone, slow audio, and movie lines.',
      progress: 'Open anytime',
      bg: '#FFFDF8',
      ink: '#1C1B19',
      tilt: 'nb-desk-tilt-a',
      Icon: CassetteLineIcon,
      span: 'lg:col-span-5',
    },
    {
      id: 'arcade',
      title: 'Surprise Arcade',
      objectLabel: 'Pocket dice',
      desc: 'Short speaking games, daily quizzes, and quick rounds.',
      progress: `${attempts.length} quizzes done`,
      bg: '#EBE3D2',
      ink: '#1C1B19',
      tilt: 'nb-desk-tilt-d',
      Icon: DiceLineIcon,
      span: 'lg:col-span-3',
    },
  ];

  return (
    <section aria-label="Practice desk" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--nb-ink-soft)]">
            On your table
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">
            The Practice Desk
          </h2>
        </div>

        {/* Mobile pile vs list switch */}
        <div className="sm:hidden inline-flex border-2 border-[var(--pop-border)] rounded-[5px] overflow-hidden bg-[var(--nb-paper-card)]">
          <button
            type="button"
            onClick={() => setMobileView('pile')}
            className={`px-3 min-h-[38px] text-xs font-bold cursor-pointer ${
              mobileView === 'pile' ? 'bg-[#1C1B19] text-[#F6F0E4] dark:bg-[#F2EBDC] dark:text-[#1C1B19]' : ''
            }`}
          >
            Swipe pile
          </button>
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className={`px-3 min-h-[38px] text-xs font-bold cursor-pointer border-l-2 border-[var(--pop-border)] ${
              mobileView === 'list' ? 'bg-[#1C1B19] text-[#F6F0E4] dark:bg-[#F2EBDC] dark:text-[#1C1B19]' : ''
            }`}
          >
            List
          </button>
        </div>
      </div>

      {/* Desktop asymmetrical editorial desk */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {items.map((item) => {
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpen(item.id)}
              style={{ backgroundColor: item.bg, color: item.ink }}
              className={`${item.span} ${item.tilt} group text-left p-5 sm:p-6 min-h-[170px] border-2 border-[var(--pop-border)] rounded-[6px] shadow-[4px_4px_0_var(--pop-border)] hover:rotate-0 hover:-translate-y-1 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-[transform,box-shadow] duration-150 cursor-pointer flex flex-col justify-between relative`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span
                    className="inline-block font-mono-num text-[11px] font-bold uppercase tracking-wider opacity-85 border-b border-current pb-0.5"
                  >
                    {item.objectLabel}
                  </span>
                  <h3 className="font-display font-extrabold text-2xl leading-tight">
                    {item.title}
                  </h3>
                </div>
                <span className="p-2 border-2 border-current rounded-[4px] group-hover:rotate-6 transition-transform">
                  <Icon size={24} />
                </span>
              </div>

              <p className="text-sm leading-snug opacity-92 mt-3 max-w-sm">
                {item.desc}
              </p>

              <div className="mt-4 pt-3 border-t border-current/30 flex items-center justify-between gap-2 text-xs font-mono-num font-bold">
                <span>{item.progress}</span>
                <span className="inline-flex items-center gap-1">
                  Open
                  <HandArrow className="w-7 h-3 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile: swipeable pile OR visible list alternative */}
      <div className="sm:hidden">
        {mobileView === 'pile' ? (
          <div className="flex gap-3.5 overflow-x-auto pb-4 snap-x snap-mandatory -mx-4 px-4">
            {items.map((item) => {
              const Icon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpen(item.id)}
                  style={{ backgroundColor: item.bg, color: item.ink }}
                  className="snap-center shrink-0 w-[82vw] max-w-[300px] min-h-[188px] text-left p-5 border-2 border-[var(--pop-border)] rounded-[6px] shadow-[4px_4px_0_var(--pop-border)] flex flex-col justify-between cursor-pointer active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono-num text-[11px] font-bold uppercase opacity-85">
                        {item.objectLabel}
                      </p>
                      <h3 className="font-display font-extrabold text-2xl leading-tight mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    <Icon size={22} />
                  </div>
                  <p className="text-sm leading-snug opacity-92 my-2">{item.desc}</p>
                  <div className="pt-2 border-t border-current/30 flex items-center justify-between text-xs font-mono-num font-bold">
                    <span>{item.progress}</span>
                    <span>Tap to open →</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <ul className="divide-y-2 divide-[var(--pop-border)] nb-card-flat overflow-hidden">
            {items.map((item) => {
              const Icon = item.Icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    className="w-full px-4 py-3.5 min-h-[56px] flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--nb-paper-muted)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-[4px] border-2 border-[var(--pop-border)] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.bg, color: item.ink }}
                      >
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-base truncate">{item.title}</p>
                        <p className="font-mono-num text-xs text-[var(--nb-ink-soft)]">{item.progress}</p>
                      </div>
                    </div>
                    <span className="font-bold text-sm shrink-0">→</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
