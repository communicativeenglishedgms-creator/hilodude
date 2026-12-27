import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Flame,
  Home,
} from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { RoamingHelper } from '@/src/components/Avatar/RoamingHelper';
import { GuidedTour } from '@/src/components/Tour/GuidedTour';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';
import { BreakReminder } from '@/src/components/Common/BreakReminder';
import { DayNightToggle } from '@/src/components/Common/DayNightToggle';

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    setRoute,
    user,
    settings,
    prefs,
    celebrateBadge,
    dismissBadge,
    scenePlayerOpen,
  } = useAppStore();

  const routeHistoryRef = useRef<AppRoute[]>([]);
  const prevRouteRef = useRef<AppRoute>(route);

  useEffect(() => {
    if (prevRouteRef.current !== route) {
      routeHistoryRef.current = [...routeHistoryRef.current.slice(-10), prevRouteRef.current];
      prevRouteRef.current = route;
    }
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
      {/* Slim Header: Logo · Streak · Profile (kept mounted/positioned stably; hidden during Cinema play to prevent unmounting children!) */}
      <header
        aria-hidden={hideChrome || undefined}
        className={
          hideChrome
            ? 'hidden'
            : 'sticky top-0 z-30 safe-pt bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 no-print'
        }
      >
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            data-tour="home"
            onClick={() => setRoute('home')}
            className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
            aria-label="Go to English Town home"
          >
            <HilodudeLogo size="sm" />
          </button>

          {user && (
            <div className="flex items-center gap-2 shrink-0">
              <DayNightToggle />
              <div
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-sm font-bold tabular-nums shrink-0"
                aria-label={`${user.streak} day streak`}
              >
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span>{user.streak}</span>
              </div>

              <button
                type="button"
                data-tour="profile"
                onClick={() => setRoute('profile')}
                aria-label="Open profile and settings"
                className={`min-h-[44px] flex items-center gap-2 px-2 py-1 rounded-xl transition-colors shrink-0 ${
                  route === 'profile'
                    ? 'bg-indigo-50 dark:bg-indigo-950/70 ring-1 ring-indigo-300 dark:ring-indigo-700'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <BuddyAvatar
                  buddyId={user.buddyId}
                  size="xs"
                  interactive={false}
                  accessory={String(prefs?.buddyAccessory || 'none')}
                  customBuddies={settings.customBuddies}
                  className="!w-8 !h-8"
                />
                <span className="hidden sm:inline text-sm font-semibold max-w-[100px] truncate">
                  {user.displayName}
                </span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content — exact same tree node in both Cinema list and Cinema play modes */}
      <main
        className={
          hideChrome
            ? 'flex-1 w-full min-h-[100dvh]'
            : 'flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-10'
        }
      >
        {route !== 'home' && !hideChrome && (
          <div className="mb-4 flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setRoute('home')}
              className="min-h-[48px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>English Town</span>
            </button>
          </div>
        )}
        {children}
      </main>

      {/* Badge Unlocked Celebration */}
      {celebrateBadge && !hideChrome && (
        <div className="fixed inset-0 z-[65] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full rounded-[32px] p-8 text-center shadow-2xl border border-amber-200 dark:border-amber-800 level-up-pop">
            <div className="flex justify-center mb-3">
              <BadgeArtwork badge={celebrateBadge} earned size={96} />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-1">
              {celebrateBadge.tier} Badge Earned!
            </p>
            <h3 className="font-display font-bold text-2xl mb-2">{celebrateBadge.name}</h3>
            <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">
              {isKids ? celebrateBadge.kidsDescription : celebrateBadge.description}
            </p>
            <button
              onClick={dismissBadge}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              Awesome!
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
