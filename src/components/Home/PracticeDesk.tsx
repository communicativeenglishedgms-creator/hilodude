import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import { loadScenarioProgress } from '@/src/components/RealLifeTalk/RealLifeTalkHub';
import {
  BadgeLineIcon,
  CassetteLineIcon,
  DiceLineIcon,
  GrammarLineIcon,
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
  Icon: typeof TicketLineIcon;
  span: string;
}

export function PracticeDesk({ onOpen }: PracticeDeskProps) {
  const { reports, learnedWords, grammarProgress, attempts, reducedMotion } =
    useAppStore();
  const [mobileView, setMobileView] = useState<'pile' | 'list'>('pile');
  const sectionRef = useRef<HTMLElement | null>(null);
  const still = reducedMotion || isLowEndDevice();
  const [entered, setEntered] = useState<boolean>(still);

  useEffect(() => {
    if (still) {
      setEntered(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [still]);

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
      desc: '20 everyday town places: grocery, bus stand, clinic, bank, and more',
      progress: `${passedScenarios} of 20 passed`,
      bg: '#D9432F',
      ink: '#FFFAF0',
      Icon: TicketLineIcon,
      span: 'lg:col-span-5',
    },
    {
      id: 'interview',
      title: 'Interview Room',
      objectLabel: 'ID badge',
      desc: 'Practise HR, college, and job rounds with honest answer checks',
      progress: `${reports.length} completed`,
      bg: '#3D7EA6',
      ink: '#FFFAF0',
      Icon: BadgeLineIcon,
      span: 'lg:col-span-4',
    },
    {
      id: 'vocab',
      title: 'Vocabulary',
      objectLabel: 'Flashcard stack',
      desc: 'Daily word card, synonyms, and spoken pronunciation drills',
      progress: `${learnedWords.length} learned`,
      bg: '#E9A820',
      ink: '#1C1B19',
      Icon: WordsLineIcon,
      span: 'lg:col-span-3',
    },
    {
      id: 'grammar',
      title: 'Grammar and Labs',
      objectLabel: 'Ruled notebook',
      desc: 'Living English labs, Word-Order Flip, Tone Dial, and Repair drills',
      progress: `${avgGrammar}% avg mastery`,
      bg: '#2F6B4F',
      ink: '#FFFAF0',
      Icon: GrammarLineIcon,
      span: 'lg:col-span-4',
    },
    {
      id: 'tamil',
      title: 'Listening and Tamil',
      objectLabel: 'Cassette tape',
      desc: 'Tamil-to-English speaking zone, slow audio, and movie lines',
      progress: 'Open anytime',
      bg: '#FFFAF0',
      ink: '#1C1B19',
      Icon: CassetteLineIcon,
      span: 'lg:col-span-5',
    },
    {
      id: 'arcade',
      title: 'Surprise Arcade',
      objectLabel: 'Pocket dice',
      desc: 'Short speaking games, daily quizzes, and quick rounds',
      progress: `${attempts.length} quizzes done`,
      bg: '#EBE2D2',
      ink: '#1C1B19',
      Icon: DiceLineIcon,
      span: 'lg:col-span-3',
    },
  ];

  return (
    <section ref={sectionRef} aria-label="Practice desk" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight text-[var(--nb-ink)]">
          Practice Desk
        </h2>

        {/* Mobile pile vs list switch */}
        <div className="sm:hidden inline-flex rounded-[4px] overflow-hidden bg-[var(--nb-paper-muted)]">
          <button
            type="button"
            onClick={() => setMobileView('pile')}
            className={`px-3.5 min-h-[42px] text-xs font-bold cursor-pointer transition-colors ${
              mobileView === 'pile'
                ? 'bg-[#1C1B19] text-[#F6F0E4] dark:bg-[#F2EBDC] dark:text-[#1C1B19]'
                : 'text-[var(--nb-ink)]'
            }`}
          >
            Swipe pile
          </button>
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className={`px-3.5 min-h-[42px] text-xs font-bold cursor-pointer transition-colors ${
              mobileView === 'list'
                ? 'bg-[#1C1B19] text-[#F6F0E4] dark:bg-[#F2EBDC] dark:text-[#1C1B19]'
                : 'text-[var(--nb-ink)]'
            }`}
          >
            List
          </button>
        </div>
      </div>

      {/* Desktop asymmetrical flat desk — objects slide into place once on scroll */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
        {items.map((item, idx) => {
          const Icon = item.Icon;
          const offsetX = idx % 2 === 0 ? -18 : 18;
          const slideStyle = still
            ? undefined
            : {
                transform: entered ? 'translate3d(0, 0, 0)' : `translate3d(${offsetX}px, 22px, 0)`,
                opacity: entered ? 1 : 0,
                transition: `transform 460ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 55}ms, opacity 420ms ease ${idx * 55}ms`,
              };

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpen(item.id)}
              style={{ backgroundColor: item.bg, color: item.ink, ...slideStyle }}
              className={`${item.span} group text-left p-6 sm:p-7 min-h-[192px] rounded-[4px] flex flex-col justify-between cursor-pointer hover:brightness-[0.97] active:translate-y-0.5`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-xs font-bold opacity-85">{item.objectLabel}</span>
                  <h3 className="font-display font-extrabold text-2xl leading-tight">
                    {item.title}
                  </h3>
                </div>
                <Icon size={26} />
              </div>

              <p className="text-sm sm:text-[0.95rem] leading-relaxed opacity-92 mt-4 max-w-sm">
                {item.desc}
              </p>

              <div className="mt-6 flex items-center justify-between gap-2 text-sm font-bold">
                <span>{item.progress}</span>
                <span className="inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Open
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile: swipeable pile or plain flat list */}
      <div className="sm:hidden">
        {mobileView === 'pile' ? (
          <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory -mx-4 px-4">
            {items.map((item) => {
              const Icon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpen(item.id)}
                  style={{ backgroundColor: item.bg, color: item.ink }}
                  className="snap-center shrink-0 w-[82vw] max-w-[300px] min-h-[196px] text-left p-6 rounded-[4px] flex flex-col justify-between cursor-pointer active:translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold opacity-85">{item.objectLabel}</p>
                      <h3 className="font-display font-extrabold text-2xl leading-tight mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    <Icon size={24} />
                  </div>
                  <p className="text-sm leading-relaxed opacity-92 my-3">{item.desc}</p>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>{item.progress}</span>
                    <span>Open</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const Icon = item.Icon;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    className="w-full px-4 py-3.5 min-h-[58px] rounded-[4px] nb-surface flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--nb-paper-muted)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-[4px] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.bg, color: item.ink }}
                      >
                        <Icon size={20} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-base text-[var(--nb-ink)] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[var(--nb-ink-soft)]">{item.progress}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 text-[var(--nb-ink-soft)]" />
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
