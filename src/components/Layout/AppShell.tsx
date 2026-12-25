import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clapperboard,
  Flame,
  GraduationCap,
  Home,
  LogOut,
  Mic,
  Moon,
  Sparkles,
  Sun,
  TrendingUp,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { todayISO, xpIntoLevel } from '@/src/utils/helpers';
import { getWordForDate } from '@/src/constants/wordBank';
import { UiSoundService } from '@/src/services/UiSoundService';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { RoamingHelper } from '@/src/components/Avatar/RoamingHelper';
import { GuidedTour } from '@/src/components/Tour/GuidedTour';
import { BadgeArtwork } from '@/src/components/Badges/BadgeArtwork';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';

const DESKTOP_NAV_ITEMS: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'interview', label: 'Interview', icon: Mic },
  { route: 'learn', label: 'Learn', icon: GraduationCap },
  { route: 'practice', label: 'Practice', icon: BookOpen },
  { route: 'scene-typing', label: 'Scenes', icon: Clapperboard },
  { route: 'progress', label: 'Progress', icon: TrendingUp },
];

const MOBILE_NAV_ITEMS: Array<{ route: AppRoute; label: string; icon: typeof Home }> = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'interview', label: 'Interview', icon: Mic },
  { route: 'learn', label: 'Learn', icon: GraduationCap },
  { route: 'practice', label: 'Practice', icon: BookOpen },
  { route: 'profile', label: 'Me', icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    setRoute,
    user,
    settings,
    prefs,
    theme,
    toggleTheme,
    logout,
    celebrateBadge,
    dismissBadge,
  } = useAppStore();

  const [sfxMuted, setSfxMuted] = useState(() => UiSoundService.isMuted());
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
  const xpInfo = xpIntoLevel(user?.xp || 0);
  const wotd = getWordForDate(skin, todayISO());

  function handleBack() {
    const prev = routeHistoryRef.current.pop();
    if (prev && prev !== 'login' && prev !== 'onboarding' && prev !== 'interview-live' && prev !== route) {
      prevRouteRef.current = prev;
      setRoute(prev);
    } else {
      setRoute('home');
    }
  }

  function handleToggleSfx() {
    const next = UiSoundService.toggleMute();
    setSfxMuted(next);
    if (!next) UiSoundService.play('pop');
  }

  return (
    <div
      data-skin={skin}
      data-world={route}
      className="min-h-[100dvh] overflow-x-clip flex flex-col text-slate-900 dark:text-slate-100"
    >
      {/* Clean top bar — ZERO demo banners */}
      <header className="sticky top-0 z-30 safe-pt bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 no-print">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            onClick={() => setRoute('home')}
            className="flex items-center gap-2.5 text-left group shrink-0"
          >
            <HilodudeLogo size="sm" className="hidden sm:inline-flex" showTagline />
            <HilodudeLogo size="sm" className="sm:hidden" />
          </button>

          {/* Desktop 5-item navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {DESKTOP_NAV_ITEMS.map(({ route: r, label, icon: Icon }) => {
              const active = route === r || (r === 'practice' && route === 'grammar-fix') || (r === 'interview' && route === 'report');
              return (
                <button
                  key={r}
                  data-tour={r}
                  onClick={() => setRoute(r)}
                  className={`min-h-[48px] flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0c1a3a] text-sky-300 dark:bg-blue-950/90 dark:text-sky-200'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right compact stats + controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    UiSoundService.play('pop');
                    setRoute('practice');
                  }}
                  title={`Word of the Day: ${wotd.word}`}
                  className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 text-xs font-extrabold hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>{wotd.word}</span>
                </button>
                <button
                  onClick={() => setRoute('profile')}
                  className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="text-indigo-600 dark:text-indigo-400 font-mono-num">Lv {user.levelNumber}</span>
                  <div className="w-16 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-500 liquid-bar"
                      style={{ width: `${xpInfo.pct}%` }}
                    />
                  </div>
                </button>
                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-sm font-bold font-mono-num shrink-0">
                  <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {user.streak}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={handleToggleSfx}
              aria-label={sfxMuted ? 'Unmute UI sounds' : 'Mute UI sounds'}
              title={sfxMuted ? 'Enable sound effects' : 'Mute sound effects'}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>

            {user && (
              <>
                <button
                  data-tour="profile"
                  onClick={() => setRoute('profile')}
                  aria-label="Open profile"
                  className={`min-h-[48px] flex items-center gap-2 p-1.5 pr-2.5 rounded-xl transition-colors shrink-0 ${
                    route === 'profile'
                      ? 'bg-indigo-50 dark:bg-indigo-950/70 ring-1 ring-indigo-300 dark:ring-indigo-700'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center overflow-hidden">
                    <BuddyAvatar
                      buddyId={user.buddyId}
                      size="sm"
                      interactive={false}
                      accessory={String(prefs?.buddyAccessory || 'none')}
                      customBuddies={settings.customBuddies}
                      className="!w-8 !h-8"
                    />
                  </div>
                  <span className="hidden sm:inline text-sm font-semibold max-w-[96px] truncate">{user.displayName}</span>
                </button>
                <button
                  onClick={() => void logout()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="hidden sm:inline-flex p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-28 md:pb-10">
        {route !== 'home' && (
          <div className="mb-4 flex items-center gap-2.5 no-print">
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
              <span>Home</span>
            </button>
          </div>
        )}
        {children}
      </main>

      {/* Mobile 5-icon bottom nav (Home, Interview, Learn, Practice, Me) */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 dark:bg-[#0a142c]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] no-print"
      >
        {MOBILE_NAV_ITEMS.map(({ route: r, label, icon: Icon }) => {
          const active = route === r || (r === 'practice' && route === 'grammar-fix');
          return (
            <button
              key={r}
              data-tour={r}
              onClick={() => setRoute(r)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl font-bold transition-colors ${
                isKids ? 'text-[12px]' : 'text-[11px]'
              } ${
                active
                  ? 'text-blue-700 dark:text-sky-300 bg-blue-50/90 dark:bg-blue-950/70'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="leading-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Badge Unlocked Celebration with layered SVG artwork */}
      {celebrateBadge && (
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
      {/* Side-Docked Helper Buddy (hidden during interviews and real-life scenarios) */}
      {user && <RoamingHelper onOpenTamilZone={() => setRoute('tamil-zone')} />}
      {/* First-Login Spoken Guided Tour */}
      {user && <GuidedTour />}
    </div>
  );
}
