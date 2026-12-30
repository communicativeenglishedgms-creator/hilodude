import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { RoamingHelper } from '@/src/components/Avatar/RoamingHelper';
import { GuidedTour } from '@/src/components/Tour/GuidedTour';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';
import { BreakReminder } from '@/src/components/Common/BreakReminder';
import { DayNightToggle } from '@/src/components/Common/DayNightToggle';
import { DriftingLettersBg } from '@/src/components/Background/DriftingLettersBg';
import {
  HandUnderline,
  HomeLineIcon,
  InterviewLineIcon,
  TalkLineIcon,
  TamilLineIcon,
  WordsLineIcon,
} from '@/src/components/Icons/NotebookIcons';

interface NavItem {
  key: string;
  label: string;
  route: AppRoute;
  phase?: 'setup' | 'reallife';
}

const DESKTOP_NAV: NavItem[] = [
  { key: 'home', label: 'Home', route: 'home' },
  { key: 'learn', label: 'Learn', route: 'learn' },
  { key: 'practice', label: 'Practice', route: 'practice' },
  { key: 'cinema', label: 'Cinema', route: 'scene-typing' },
  { key: 'tamil', label: 'Tamil', route: 'tamil-zone' },
  { key: 'progress', label: 'Progress', route: 'progress' },
];

const MOBILE_TABS: Array<{
  key: string;
  label: string;
  route: AppRoute;
  phase?: 'setup' | 'reallife';
  Icon: typeof HomeLineIcon;
}> = [
  { key: 'home', label: 'Home', route: 'home', Icon: HomeLineIcon },
  { key: 'talk', label: 'Talk', route: 'interview', phase: 'reallife', Icon: TalkLineIcon },
  { key: 'interview', label: 'Interview', route: 'interview', phase: 'setup', Icon: InterviewLineIcon },
  { key: 'words', label: 'Words', route: 'practice', Icon: WordsLineIcon },
  { key: 'tamil', label: 'Tamil', route: 'tamil-zone', Icon: TamilLineIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    setRoute,
    user,
    settings,
    prefs,
    worldMode,
    liteMode,
    toggleLiteMode,
    reducedMotion,
    interviewStartPhase,
    setInterviewStartPhase,
    celebrateBadge,
    dismissBadge,
    scenePlayerOpen,
  } = useAppStore();

  const routeHistoryRef = useRef<AppRoute[]>([]);
  const prevRouteRef = useRef<AppRoute>(route);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (prevRouteRef.current !== route) {
      routeHistoryRef.current = [...routeHistoryRef.current.slice(-10), prevRouteRef.current];
      prevRouteRef.current = route;
    }
  }, [route]);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [route]);

  const isKids = user?.level === 'junior';
  const skin = user?.level || 'school';

  function handleBack() {
    const prev = routeHistoryRef.current.pop();
    if (prev && prev !== 'login' && prev !== 'onboarding' && prev !== 'interview-live' && prev !== route) {
      prevRouteRef.current = prev;
      setRoute(prev);
    } else {
      setRoute('home');
    }
  }

  function navigateTo(targetRoute: AppRoute, phase?: 'setup' | 'reallife') {
    if (phase) setInterviewStartPhase(phase);
    setRoute(targetRoute);
  }

  const hideChrome = route === 'scene-typing' && scenePlayerOpen;

  return (
    <div
      data-skin={skin}
      data-world={route}
      data-mode={worldMode}
      className="min-h-[100dvh] w-full overflow-x-clip flex flex-col relative text-[var(--nb-ink)]"
    >
      {/* Quiet drifting paper letters background (auto-disabled in Lite Mode) */}
      {!hideChrome && <DriftingLettersBg />}

      {/* Flat full-width notebook header — no pills, no glassmorphism, no gradients */}
      <header
        aria-hidden={hideChrome || undefined}
        className={
          hideChrome
            ? 'hidden'
            : 'sticky top-0 z-30 safe-pt bg-[var(--nb-paper)] border-b-2 border-[var(--pop-border)] no-print'
        }
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            data-tour="home"
            onClick={() => setRoute('home')}
            className="flex items-center shrink-0 rounded-[4px] cursor-pointer py-1"
            aria-label="Go to HILO DUDE home"
          >
            <HilodudeLogo size="sm" />
          </button>

          {user && (
            <nav
              aria-label="Primary"
              className="hidden lg:flex items-center gap-6 text-[0.95rem] font-bold"
            >
              {DESKTOP_NAV.map((item) => {
                const isActive =
                  route === item.route ||
                  (item.key === 'practice' && route === 'grammar-fix');
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateTo(item.route, item.phase)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'text-[var(--nb-ink)]'
                        : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="primary-nav-underline"
                        transition={reducedMotion || liteMode ? { duration: 0 } : { duration: 0.22, ease: [0.2, 0.85, 0.3, 1] }}
                        className="absolute inset-x-[-2px] -bottom-0.5 h-2.5 text-[#D9432F] dark:text-[#EC6956] pointer-events-none"
                      >
                        <HandUnderline className="w-full h-full" />
                      </motion.span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {user && (
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleLiteMode}
                aria-pressed={liteMode}
                title="Lite Mode turns off 3D and drifting effects"
                className={`hidden sm:inline-flex items-center justify-center px-2.5 min-h-[36px] text-xs font-mono-num font-bold rounded-[4px] border-2 border-[var(--pop-border)] cursor-pointer transition-colors ${
                  liteMode
                    ? 'bg-[#E9A820] text-[#1C1B19]'
                    : 'bg-[var(--nb-paper-card)] text-[var(--nb-ink)] hover:bg-[var(--nb-paper-muted)]'
                }`}
              >
                {liteMode ? 'Lite: ON' : 'Lite'}
              </button>

              <DayNightToggle />

              <button
                type="button"
                data-tour="profile"
                onClick={() => setRoute('profile')}
                aria-label="Open profile and settings"
                className={`min-h-[40px] flex items-center gap-2 px-2 py-1 rounded-[5px] border-2 cursor-pointer transition-colors shrink-0 ${
                  route === 'profile'
                    ? 'border-[var(--pop-border)] bg-[#E9A820] text-[#1C1B19]'
                    : 'border-transparent hover:border-[var(--pop-border)] hover:bg-[var(--nb-paper-card)]'
                }`}
              >
                <BuddyAvatar
                  buddyId={user.buddyId}
                  size="xs"
                  interactive={false}
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  className="!w-7 !h-7"
                />
                <span className="hidden xl:inline text-sm font-bold max-w-[96px] truncate">
                  {user.displayName}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('interview', 'reallife')}
                className="hidden md:inline-flex items-center justify-center min-h-[40px] px-4 text-sm font-bold nb-btn nb-btn-red whitespace-nowrap shrink-0"
              >
                Speak now
              </button>
            </div>
          )}
        </div>

        {/* Ink rule scroll progress bar */}
        <div className="h-[3px] w-full bg-transparent overflow-hidden" aria-hidden="true">
          <div
            className="h-full w-full bg-[var(--nb-mode-accent)] origin-left transition-colors duration-300"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      {/* Main Content */}
      <main
        className={
          hideChrome
            ? 'flex-1 w-full min-h-[100dvh] relative z-10'
            : 'flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 lg:pb-14 relative z-10'
        }
      >
        {route !== 'home' && !hideChrome && (
          <div className="mb-5 flex items-center justify-between gap-4 text-sm no-print">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[40px] inline-flex items-center gap-1.5 font-bold text-[var(--nb-ink)] hover:text-[#D9432F] dark:hover:text-[#EC6956] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <span className="text-[var(--nb-ink-soft)]" aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => setRoute('home')}
                className="min-h-[40px] inline-flex items-center gap-1.5 font-medium text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)] cursor-pointer"
              >
                <HomeLineIcon size={16} />
                <span>Home</span>
              </button>
            </div>
            {user && (
              <span className="font-mono-num text-xs font-bold text-[var(--nb-ink-soft)]">
                Streak: {user.streak}d
              </span>
            )}
          </div>
        )}
        <motion.div
          key={route}
          initial={reducedMotion || liteMode ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion || liteMode ? { duration: 0 } : { duration: 0.2, ease: [0.2, 0.85, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile bottom tab bar: Home, Talk, Interview, Words, Tamil (44px+ touch targets, safe-area) */}
      {user && !hideChrome && (
        <nav
          aria-label="Mobile primary navigation"
          className="lg:hidden sticky bottom-0 z-30 safe-pb bg-[var(--nb-paper)] border-t-2 border-[var(--pop-border)] no-print"
        >
          <div className="grid grid-cols-5">
            {MOBILE_TABS.map(({ key, label, route: tabRoute, phase, Icon }) => {
              const isActive =
                key === 'talk'
                  ? route === 'interview' && interviewStartPhase === 'reallife'
                  : key === 'interview'
                    ? (route === 'interview' && interviewStartPhase === 'setup') || route === 'report'
                    : route === tabRoute;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateTo(tabRoute, phase)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer relative ${
                    isActive
                      ? 'text-[#D9432F] dark:text-[#EC6956]'
                      : 'text-[var(--nb-ink-soft)]'
                  }`}
                >
                  {isActive && (
                    <span className="absolute inset-x-3 top-0 h-[3px] bg-[#D9432F] dark:bg-[#EC6956]" />
                  )}
                  <Icon size={18} />
                  <span className="leading-none">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Badge Unlocked Celebration */}
      {celebrateBadge && !hideChrome && (
        <div className="fixed inset-0 z-[65] bg-[#1C1B19]/70 flex items-center justify-center p-4">
          <div className="nb-card max-w-sm w-full p-8 text-center level-up-pop">
            <div className="flex justify-center mb-3">
              <BadgeArtwork badge={celebrateBadge} earned size={96} />
            </div>
            <p className="nb-tag bg-[#E9A820] text-[#1C1B19] mb-2">
              {celebrateBadge.tier} badge
            </p>
            <h3 className="font-display font-bold text-2xl mb-2">{celebrateBadge.name}</h3>
            <p className="text-[var(--nb-ink-soft)] text-sm mb-6">
              {isKids ? celebrateBadge.kidsDescription : celebrateBadge.description}
            </p>
            <button
              type="button"
              onClick={dismissBadge}
              className="w-full py-3 nb-btn nb-btn-red font-bold"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {user && !hideChrome && <RoamingHelper onOpenTamilZone={() => setRoute('tamil-zone')} />}
      {user && !hideChrome && <GuidedTour />}
      {user && !hideChrome && <BreakReminder />}
    </div>
  );
}
