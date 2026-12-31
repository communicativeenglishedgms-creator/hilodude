import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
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

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled((window.scrollY || 0) > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isKids = user?.level === 'junior';
  const skin = user?.level || 'school';

  function navigateTo(targetRoute: AppRoute, phase?: 'setup' | 'reallife') {
    if (phase) setInterviewStartPhase(phase);
    setRoute(targetRoute);
  }

  const hideChrome = route === 'scene-typing' && scenePlayerOpen;
  const isHomeStudy = route === 'home' && !hideChrome;

  return (
    <div
      data-skin={skin}
      data-world={route}
      data-mode={worldMode}
      className={`min-h-[100dvh] w-full overflow-x-clip flex flex-col relative ${
        isHomeStudy ? 'bg-[#F7F3EC] text-[#142640]' : 'text-[var(--nb-ink)]'
      }`}
    >
      {/* Other pages keep their exact drifting-letter background; Home owns its quiet study room */}
      {!hideChrome && !isHomeStudy && <DriftingLettersBg />}

      {/* Navbar: restrained formal bar on Home; untouched flat bar on every other page */}
      <header
        aria-hidden={hideChrome || undefined}
        className={
          hideChrome
            ? 'hidden'
            : isHomeStudy
              ? 'fixed inset-x-0 top-0 z-30 safe-pt no-print bg-[#F7F3EC]'
              : `sticky top-0 z-30 safe-pt transition-colors duration-200 no-print ${
                  scrolled ? 'bg-[var(--nb-paper-card)]' : 'bg-[var(--nb-paper)]'
                }`
        }
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            data-tour="home"
            onClick={() => setRoute('home')}
            className="flex items-center shrink-0 rounded-[4px] cursor-pointer py-1"
            aria-label="Go to HILO DUDE home"
          >
            {isHomeStudy ? (
              <span
                className="font-semibold text-lg sm:text-xl text-[#142640] whitespace-nowrap"
                style={{ fontFamily: '"Source Serif 4", Georgia, serif' }}
              >
                HILO DUDE
              </span>
            ) : (
              <HilodudeLogo size="sm" />
            )}
          </button>

          {user && (
            <nav
              aria-label="Primary"
              className={`hidden lg:flex items-center gap-7 text-[0.95rem] ${
                isHomeStudy ? 'font-medium' : 'font-bold'
              }`}
              style={isHomeStudy ? { fontFamily: '"Source Sans 3", ui-sans-serif, system-ui, sans-serif' } : undefined}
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
                      isHomeStudy
                        ? isActive
                          ? 'text-[#142640] font-semibold underline underline-offset-4'
                          : 'text-[#314560] hover:text-[#142640]'
                        : isActive
                          ? 'text-[var(--nb-ink)]'
                          : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
                    }`}
                  >
                    {item.label}
                    {isActive && !isHomeStudy && (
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
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {!isHomeStudy && (
                <>
                  <button
                    type="button"
                    onClick={toggleLiteMode}
                    aria-pressed={liteMode}
                    title="Lite Mode keeps everything still and 2D"
                    className={`hidden sm:inline-flex items-center justify-center px-3 min-h-[38px] text-xs font-bold nb-btn ${
                      liteMode ? 'nb-btn-turmeric' : 'nb-btn-paper'
                    }`}
                  >
                    {liteMode ? 'Lite on' : 'Lite'}
                  </button>

                  <DayNightToggle />
                </>
              )}

              <button
                type="button"
                data-tour="profile"
                onClick={() => setRoute('profile')}
                aria-label="Open profile and settings"
                className={`min-h-[40px] flex items-center gap-2 px-2 py-1 rounded-[6px] cursor-pointer transition-colors shrink-0 ${
                  route === 'profile'
                    ? 'bg-[#E9A820] text-[#1C1B19]'
                    : isHomeStudy
                      ? 'text-[#142640] hover:bg-[#142640]/10'
                      : 'hover:bg-[var(--nb-paper-muted)]'
                }`}
              >
                {isHomeStudy ? (
                  <span
                    className="text-sm font-semibold max-w-[120px] truncate px-1"
                    style={{ fontFamily: '"Source Sans 3", ui-sans-serif, system-ui, sans-serif' }}
                  >
                    {user.displayName}
                  </span>
                ) : (
                  <>
                    <BuddyAvatar
                      buddyId={user.buddyId}
                      size="xs"
                      interactive={false}
                      accessory={String(prefs?.buddyAccessory || 'none')}
                      customBuddies={settings.customBuddies}
                      className="!w-8 !h-8"
                    />
                    <span className="hidden xl:inline text-sm font-bold max-w-[96px] truncate">
                      {user.displayName}
                    </span>
                  </>
                )}
              </button>

              {!isHomeStudy && (
                <button
                  type="button"
                  onClick={() => navigateTo('interview', 'reallife')}
                  className="hidden md:inline-flex items-center justify-center min-h-[40px] px-4 text-sm font-bold nb-btn nb-btn-red whitespace-nowrap shrink-0"
                >
                  Speak now
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main Content — full-bleed on Home study room, unchanged on every other page */}
      <main
        className={
          hideChrome || isHomeStudy
            ? 'flex-1 w-full min-h-[100dvh] relative z-10'
            : 'flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 lg:pb-16 relative z-10'
        }
      >
        {children}
      </main>

      {/* Mobile bottom tab bar: Home, Talk, Interview, Words, Tamil (44px+ targets, safe-area) */}
      {user && !hideChrome && (
        <nav
          aria-label="Mobile primary navigation"
          className={`lg:hidden sticky bottom-0 z-30 safe-pb no-print ${
            isHomeStudy ? 'bg-[#F7F3EC]' : 'bg-[var(--nb-paper-card)]'
          }`}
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
                  className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isHomeStudy
                      ? isActive
                        ? 'bg-[#142640] text-[#F7F3EC]'
                        : 'text-[#314560] hover:text-[#142640]'
                      : isActive
                        ? 'bg-[#D9432F] text-[#F6F0E4]'
                        : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
                  }`}
                >
                  <Icon size={18} />
                  <span className="leading-none">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Badge Unlocked Celebration — flat surface, zero borders or shadows */}
      {celebrateBadge && !hideChrome && (
        <div className="fixed inset-0 z-[65] bg-[#1C1B19]/75 flex items-center justify-center p-4">
          <div className="nb-surface max-w-sm w-full p-8 text-center level-up-pop space-y-3">
            <div className="flex justify-center">
              <BadgeArtwork badge={celebrateBadge} earned size={96} />
            </div>
            <p className="text-sm font-bold text-[#D9432F]">
              {celebrateBadge.tier} badge earned
            </p>
            <h3 className="font-display font-bold text-2xl">{celebrateBadge.name}</h3>
            <p className="text-[var(--nb-ink-soft)] text-sm pb-3">
              {isKids ? celebrateBadge.kidsDescription : celebrateBadge.description}
            </p>
            <button
              type="button"
              onClick={dismissBadge}
              className="w-full min-h-[46px] nb-btn nb-btn-red font-bold"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {user && !hideChrome && !isHomeStudy && <RoamingHelper onOpenTamilZone={() => setRoute('tamil-zone')} />}
      {user && !hideChrome && <GuidedTour />}
      {user && !hideChrome && <BreakReminder />}
    </div>
  );
}
