import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Flame, Home } from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { RoamingHelper } from '@/src/components/Avatar/RoamingHelper';
import { GuidedTour } from '@/src/components/Tour/GuidedTour';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';
import { BreakReminder } from '@/src/components/Common/BreakReminder';
import { DayNightToggle } from '@/src/components/Common/DayNightToggle';

const PRIMARY_NAV: Array<{ id: AppRoute; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
  { id: 'interview', label: 'Speak' },
  { id: 'scene-typing', label: 'Cinema' },
  { id: 'progress', label: 'Progress' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    setRoute,
    user,
    settings,
    prefs,
    reducedMotion,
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

  const hideChrome = route === 'scene-typing' && scenePlayerOpen;

  return (
    <div
      data-skin={skin}
      data-world={route}
      className="min-h-[100dvh] w-full overflow-x-clip flex flex-col text-slate-900 dark:text-slate-100"
    >
      {/* Clean 3-zone header: Brand — Nav Links — Utilities + live scroll progress hairline */}
      <header
        aria-hidden={hideChrome || undefined}
        className={
          hideChrome
            ? 'hidden'
            : 'sticky top-0 z-30 safe-pt bg-[#f7f6f3]/92 dark:bg-[#0b0f17]/92 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 no-print'
        }
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 lg:gap-8">
          <button
            type="button"
            data-tour="home"
            onClick={() => setRoute('home')}
            className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded-lg cursor-pointer"
            aria-label="Go to HILODUDE home"
          >
            <HilodudeLogo size="sm" />
          </button>

          {user && (
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              {PRIMARY_NAV.map((item) => {
                const isActive =
                  route === item.id ||
                  (item.id === 'interview' && route === 'report');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRoute(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-4 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                      isActive
                        ? 'text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="primary-nav-indicator"
                        transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700 dark:bg-blue-400"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {user && (
            <div className="flex items-center gap-2 shrink-0">
              <DayNightToggle />
              <div
                className="flex items-center gap-1 px-2 text-sm font-semibold font-mono-num text-slate-700 dark:text-slate-300 shrink-0"
                aria-label={`${user.streak} day streak`}
              >
                <Flame className={`w-4 h-4 ${user.streak > 0 ? 'fill-amber-500 text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                <span>{user.streak}</span>
              </div>

              <button
                type="button"
                data-tour="profile"
                onClick={() => setRoute('profile')}
                aria-label="Open profile and settings"
                className={`min-h-[40px] flex items-center gap-2 px-2 py-1 rounded-lg transition-colors shrink-0 cursor-pointer ${
                  route === 'profile'
                    ? 'bg-blue-50 dark:bg-blue-950/60 ring-1 ring-blue-300 dark:ring-blue-700'
                    : 'hover:bg-slate-200/60 dark:hover:bg-slate-800'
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
                <span className="hidden sm:inline text-sm font-medium max-w-[96px] truncate">
                  {user.displayName}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Real scroll progress indicator */}
        <div className="h-[2px] w-full bg-transparent overflow-hidden" aria-hidden="true">
          <div
            className="h-full w-full bg-blue-700 dark:bg-blue-400 origin-left"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      {/* Main Content */}
      <main
        className={
          hideChrome
            ? 'flex-1 w-full min-h-[100dvh]'
            : 'flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-14'
        }
      >
        {route !== 'home' && !hideChrome && (
          <div className="mb-5 flex items-center gap-4 text-sm no-print">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => setRoute('home')}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
          </div>
        )}
        <motion.div
          key={route}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </main>

      {/* Mobile bottom compact nav (<= 15% viewport height cap) */}
      {user && !hideChrome && (
        <nav
          aria-label="Mobile primary navigation"
          className="md:hidden sticky bottom-0 z-30 safe-pb bg-[#f7f6f3]/95 dark:bg-[#0b0f17]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 no-print"
        >
          <div className="grid grid-cols-5">
            {PRIMARY_NAV.map((item) => {
              const isActive = route === item.id || (item.id === 'interview' && route === 'report');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[48px] text-xs font-medium transition-colors cursor-pointer relative ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isActive && (
                    <span className="absolute inset-x-4 top-0 h-0.5 bg-blue-700 dark:bg-blue-400" />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Badge Unlocked Celebration */}
      {celebrateBadge && !hideChrome && (
        <div className="fixed inset-0 z-[65] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-2xl p-8 text-center shadow-2xl border border-slate-200 dark:border-slate-700 level-up-pop">
            <div className="flex justify-center mb-3">
              <BadgeArtwork badge={celebrateBadge} earned size={96} />
            </div>
            <p className="text-xs font-mono-num font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-1">
              {celebrateBadge.tier} Badge Earned
            </p>
            <h3 className="font-display font-bold text-2xl mb-2">{celebrateBadge.name}</h3>
            <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">
              {isKids ? celebrateBadge.kidsDescription : celebrateBadge.description}
            </p>
            <button
              type="button"
              onClick={dismissBadge}
              className="w-full py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold cursor-pointer"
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
