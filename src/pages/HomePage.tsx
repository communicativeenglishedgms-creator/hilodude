import { useMemo } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { BADGES, resolveBadgeId } from '@/src/constants/badges';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { WordOfTheDayCard } from '@/src/components/WordOfTheDay/WordOfTheDayCard';
import { TownDioramaHero } from '@/src/components/Town/TownDioramaHero';
import { REAL_LIFE_SCENARIO_HANDOFF_KEY } from '@/src/components/Town/TownDioramaStaticSvg';
import { PracticeDesk, type DeskObjectId } from '@/src/components/Home/PracticeDesk';
import { LEARN_TAB_HANDOFF_KEY, type LearnTabId } from '@/src/components/Learn/LearnHub';
import {
  DialLineIcon,
  FlipLineIcon,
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

  function handleOpenTownScenario(scenarioId: ScenarioId) {
    try {
      window.sessionStorage.setItem(REAL_LIFE_SCENARIO_HANDOFF_KEY, scenarioId);
    } catch {
      // ignore storage issues
    }
    setWorldMode('talk');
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
    meta: string;
    color: string;
    ink: string;
    Icon: typeof FlipLineIcon;
  }> = [
    {
      tab: 'flip',
      title: 'Word-Order Flip',
      desc: 'Move 30 Tamil sentences from S-O-V to natural English S-V-O',
      meta: '30 sentences',
      color: '#E9A820',
      ink: '#1C1B19',
      Icon: FlipLineIcon,
    },
    {
      tab: 'rescue',
      title: 'Rescue Phrases',
      desc: 'Handle fast speech, hard words, and interruptions calmly',
      meta: '12 situations',
      color: '#D9432F',
      ink: '#FFFAF0',
      Icon: RescueLineIcon,
    },
    {
      tab: 'tone',
      title: 'Tone Dial',
      desc: 'Turn requests from blunt to polite to formal and watch the reaction',
      meta: '15 requests',
      color: '#3D7EA6',
      ink: '#FFFAF0',
      Icon: DialLineIcon,
    },
    {
      tab: 'pause',
      title: 'Pause Map',
      desc: 'On-device speech and silence timeline with no invented scores',
      meta: 'Local mic or text',
      color: '#2F6B4F',
      ink: '#FFFAF0',
      Icon: PauseMapLineIcon,
    },
  ];

  return (
    <div className="w-full space-y-16 sm:space-y-24 pb-12">
      {/* Hero: asymmetrical editorial intro + flat town street diorama */}
      <section
        aria-label="Welcome"
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pt-2"
      >
        <div className="lg:col-span-5 space-y-6 text-left lg:pt-6">
          <h1 className="font-display font-extrabold text-[2.45rem] sm:text-[3.3rem] lg:text-[3.7rem] leading-[1.06] text-[var(--nb-ink)]">
            Speak plain, steady English every day
          </h1>

          <p className="text-base sm:text-lg text-[var(--nb-ink-soft)] leading-relaxed max-w-md">
            Hi {user.displayName}. Walk into a small South Indian town street — tea stall, bus stop, grocery shop, college gate, or office — and practise real lines out loud or by typing.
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

          <div className="pt-2 flex flex-wrap gap-x-7 gap-y-2 text-sm font-bold text-[var(--nb-ink-soft)]">
            <span>Streak {user.streak}d</span>
            <span>Level {user.levelNumber}</span>
            <span>{user.xp} XP</span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <TownDioramaHero onOpenScenario={handleOpenTownScenario} />
        </div>
      </section>

      {/* Practice Desk: flat solid objects with once-only scroll slide-in */}
      <PracticeDesk onOpen={handleOpenDesk} />

      {/* Four pocket drills */}
      <section aria-label="Focused speaking tools" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight text-[var(--nb-ink)]">
            Four pocket drills
          </h2>
          <button
            type="button"
            onClick={() => openLearnTab('living')}
            className="text-sm font-bold underline underline-offset-4 cursor-pointer text-[var(--nb-ink)] hover:text-[#D9432F]"
          >
            Open Living English labs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch">
          {newTools.map((tool, idx) => {
            const Icon = tool.Icon;
            const spanClass = idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
            return (
              <button
                key={tool.tab}
                type="button"
                onClick={() => openLearnTab(tool.tab)}
                style={{ backgroundColor: tool.color, color: tool.ink }}
                className={`${spanClass} group text-left rounded-[4px] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-display font-extrabold text-2xl sm:text-[1.75rem] leading-tight">
                      {tool.title}
                    </h3>
                    <p className="text-sm sm:text-base max-w-md leading-relaxed opacity-92">
                      {tool.desc}
                    </p>
                  </div>
                  <Icon size={28} />
                </div>

                <div className="flex items-center justify-between gap-4 text-sm font-bold opacity-95">
                  <span>{tool.meta}</span>
                  <span className="inline-flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                    Open
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Word of the day & real progress */}
      <section aria-label="Word of the day and progress" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <WordOfTheDayCard compact />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="nb-surface p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display font-extrabold text-2xl text-[var(--nb-ink)]">
                Your progress
              </h2>
              <button
                type="button"
                onClick={() => setRoute('progress')}
                className="text-sm font-bold underline underline-offset-4 cursor-pointer text-[var(--nb-ink)] hover:text-[#D9432F]"
              >
                Reports
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-[4px] bg-[var(--nb-paper)]">
                <p className="text-xs font-bold text-[var(--nb-ink-soft)]">Streak</p>
                <p className="font-display text-3xl font-extrabold text-[var(--nb-ink)] mt-1">
                  {user.streak}d
                </p>
              </div>
              <div className="p-4 rounded-[4px] bg-[var(--nb-paper)]">
                <p className="text-xs font-bold text-[var(--nb-ink-soft)]">Level</p>
                <p className="font-display text-3xl font-extrabold text-[var(--nb-ink)] mt-1">
                  {user.levelNumber}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRoute('progress')}
              className="w-full p-4 rounded-[4px] bg-[var(--nb-paper)] hover:bg-[var(--nb-paper-muted)] flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <BadgeArtwork badge={nextBadge} earned={false} size={46} />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--nb-ink-soft)]">Next badge</p>
                <p className="font-display font-bold text-base text-[var(--nb-ink)] truncate">
                  {nextBadge.name}
                </p>
                <p className="text-xs text-[var(--nb-ink-soft)] truncate">{nextBadge.hint}</p>
              </div>
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
}
