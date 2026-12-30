import { useMemo } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BADGES, resolveBadgeId } from '@/src/constants/badges';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import { TownDioramaHero } from '@/src/components/Town/TownDioramaHero';
import { PracticeDesk, type DeskObjectId } from '@/src/components/Home/PracticeDesk';
import { LEARN_TAB_HANDOFF_KEY, type LearnTabId } from '@/src/components/Learn/LearnHub';
import {
  DialLineIcon,
  FlipLineIcon,
  HandArrow,
  PauseMapLineIcon,
  RescueLineIcon,
} from '@/src/components/Icons/NotebookIcons';
import type { ScenarioId } from '@/src/constants/scenarios';

export function HomePage() {
  const {
    user,
    resumableInterview,
    setRoute,
    setActiveSetup,
    setInterviewStartPhase,
    setWorldMode,
  } = useAppStore();

  const nextBadge = useMemo(() => {
    const owned = new Set((user?.badges || []).map(resolveBadgeId));
    return BADGES.find((b) => !b.secret && !owned.has(b.id)) || BADGES[0];
  }, [user?.badges]);

  if (!user) return null;

  function openLearnTab(tab: LearnTabId) {
    try {
      window.sessionStorage.setItem(LEARN_TAB_HANDOFF_KEY, tab);
    } catch {
      // ignore storage issues
    }
    setRoute('learn');
  }

  function handleOpenDesk(id: DeskObjectId) {
    switch (id) {
      case 'talk':
        setWorldMode('talk');
        setInterviewStartPhase('reallife');
        setRoute('interview');
        break;
      case 'interview':
        setWorldMode('interview');
        setInterviewStartPhase('setup');
        setRoute('interview');
        break;
      case 'vocab':
        setWorldMode('vocab');
        setRoute('practice');
        break;
      case 'grammar':
        openLearnTab('living');
        break;
      case 'tamil':
        setWorldMode('tamil');
        setRoute('tamil-zone');
        break;
      case 'arcade':
        setRoute('practice');
        break;
    }
  }

  function handleOpenTownScenario(_scenarioId: ScenarioId) {
    setInterviewStartPhase('reallife');
    setRoute('interview');
  }

  function handleResumeInterview() {
    if (!resumableInterview) return;
    setActiveSetup({
      topicType: resumableInterview.topicType,
      subject: (resumableInterview.subject || undefined) as never,
      questionLimit: resumableInterview.questionLimit,
      cameraEnabled: false,
      audioOnly: true,
      typedMode: false,
      judgeId: resumableInterview.judgeId,
      resumeInterview: resumableInterview,
    });
    setRoute('interview-live');
  }

  const newTools: Array<{
    tab: LearnTabId;
    title: string;
    desc: string;
    tag: string;
    color: string;
    ink: string;
    Icon: typeof FlipLineIcon;
  }> = [
    {
      tab: 'flip',
      title: 'Word-Order Flip',
      desc: 'Move 30 Tamil sentences from S-O-V to natural English S-V-O.',
      tag: '30 sentences',
      color: '#E9A820',
      ink: '#1C1B19',
      Icon: FlipLineIcon,
    },
    {
      tab: 'rescue',
      title: 'Rescue Phrases',
      desc: 'Handle fast speech, hard words, and interruptions calmly.',
      tag: '12 situations',
      color: '#D9432F',
      ink: '#FFFDF8',
      Icon: RescueLineIcon,
    },
    {
      tab: 'tone',
      title: 'Tone Dial',
      desc: 'Turn requests from blunt to polite to formal and watch the reply.',
      tag: '15 requests',
      color: '#3D7EA6',
      ink: '#FFFDF8',
      Icon: DialLineIcon,
    },
    {
      tab: 'pause',
      title: 'Pause Map',
      desc: 'On-device speech & silence timeline with zero invented scores.',
      tag: 'Local mic / text',
      color: '#2F6B4F',
      ink: '#FFFDF8',
      Icon: PauseMapLineIcon,
    },
  ];

  return (
    <div className="w-full space-y-14 sm:space-y-20 pb-12">
      {/* 1. HERO: Asymmetrical editorial notebook intro + interactive town street diorama */}
      <section
        aria-label="Welcome"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start pt-1"
      >
        <div className="lg:col-span-5 space-y-5 text-left lg:pt-4">
          <p className="nb-tag bg-[var(--nb-mode-tint)] text-[var(--nb-ink)]">
            Notebook · {user.displayName}
          </p>

          <h1 className="font-display font-extrabold text-[2.45rem] sm:text-[3.3rem] lg:text-[3.7rem] tracking-[-0.03em] leading-[1.02] text-[var(--nb-ink)]">
            Speak plain, steady English every day.
          </h1>

          <p className="text-base sm:text-lg text-[var(--nb-ink-soft)] leading-relaxed max-w-md">
            Walk into a small South Indian town street — tea stall, bus stop, grocery, college gate, or office — and practise real lines out loud or by typing.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleOpenDesk('talk')}
              className="min-h-[50px] px-6 nb-btn nb-btn-red font-bold text-base inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Open town map</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {resumableInterview ? (
              <button
                type="button"
                onClick={handleResumeInterview}
                className="min-h-[50px] px-5 nb-btn nb-btn-paper font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Resume interview</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLearnTab('flip')}
                className="min-h-[50px] px-5 nb-btn nb-btn-paper font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>Try Word-Order Flip</span>
              </button>
            )}
          </div>

          <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs font-mono-num font-bold text-[var(--nb-ink-soft)] border-t-2 border-dashed border-[var(--pop-border)]/35">
            <span>Streak: {user.streak}d</span>
            <span>Level {user.levelNumber}</span>
            <span>{user.xp} XP</span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <TownDioramaHero onOpenScenario={handleOpenTownScenario} />
        </div>
      </section>

      {/* 2. PRACTICE DESK (physical notebook objects with real saved progress) */}
      <PracticeDesk onOpen={handleOpenDesk} />

      {/* 3. FOUR NEW BROWSER-LOCAL TOOLS */}
      <section aria-label="Focused speaking tools" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono-num text-xs font-bold uppercase tracking-wider text-[var(--nb-ink-soft)]">
              Work offline in your browser
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">
              Four pocket drills
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openLearnTab('living')}
            className="text-sm font-bold underline underline-offset-4 cursor-pointer hover:text-[#D9432F]"
          >
            Open Living English labs →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-stretch">
          {newTools.map((tool, idx) => {
            const Icon = tool.Icon;
            const spanClass = idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
            return (
              <button
                key={tool.tab}
                type="button"
                onClick={() => openLearnTab(tool.tab)}
                className={`${spanClass} group text-left nb-card p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-[transform,box-shadow] cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <span
                      className="nb-tag"
                      style={{ backgroundColor: tool.color, color: tool.ink }}
                    >
                      {tool.tag}
                    </span>
                    <h3 className="font-display font-extrabold text-2xl leading-tight">
                      {tool.title}
                    </h3>
                  </div>
                  <span
                    className="w-11 h-11 rounded-[5px] border-2 border-[var(--pop-border)] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: tool.color, color: tool.ink }}
                  >
                    <Icon size={22} />
                  </span>
                </div>

                <div className="flex items-end justify-between gap-4">
                  <p className="text-sm text-[var(--nb-ink-soft)] max-w-md leading-relaxed">
                    {tool.desc}
                  </p>
                  <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold shrink-0">
                    Open
                    <HandArrow className="w-7 h-3 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. WORD OF THE DAY & REAL PROGRESS */}
      <section aria-label="Word of the day and progress" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <WordOfTheDayCard compact />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="nb-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[var(--pop-border)]/40 pb-2">
              <h2 className="font-display font-extrabold text-xl">Your progress</h2>
              <button
                type="button"
                onClick={() => setRoute('progress')}
                className="text-xs font-bold underline underline-offset-4 cursor-pointer"
              >
                Reports
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono-num">
              <div className="p-3 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)]">
                <p className="text-[11px] text-[var(--nb-ink-soft)]">Streak</p>
                <p className="text-2xl font-extrabold">{user.streak}d</p>
              </div>
              <div className="p-3 border-2 border-[var(--pop-border)] rounded-[5px] bg-[var(--nb-paper)]">
                <p className="text-[11px] text-[var(--nb-ink-soft)]">Level</p>
                <p className="text-2xl font-extrabold">{user.levelNumber}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRoute('progress')}
              className="w-full p-3 nb-btn nb-btn-paper flex items-center gap-3 text-left"
            >
              <BadgeArtwork badge={nextBadge} earned={false} size={46} />
              <div className="min-w-0">
                <p className="font-mono-num text-[11px] text-[var(--nb-ink-soft)]">Next badge</p>
                <p className="font-display font-bold text-base truncate">{nextBadge.name}</p>
                <p className="text-xs text-[var(--nb-ink-soft)] truncate">{nextBadge.hint}</p>
              </div>
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}
