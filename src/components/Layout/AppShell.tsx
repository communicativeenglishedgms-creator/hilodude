import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Clapperboard,
  Languages,
  Menu,
  MessageSquare,
  Mic,
  User,
  X,
} from 'lucide-react';
import type { AppRoute } from '@/src/types';
import { useAppStore } from '@/src/store/useAppStore';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';

const GuidedTour = lazy(() =>
  import('@/src/components/Tour/GuidedTour').then((m) => ({ default: m.GuidedTour })),
);
const BadgeArtwork = lazy(() =>
  import('@/src/components/Badges/BadgeArtwork').then((m) => ({ default: m.BadgeArtwork })),
);
import { BreakReminder } from '@/src/components/Common/BreakReminder';
import { DayNightToggle } from '@/src/components/Common/DayNightToggle';
import { OfflineBar } from '@/src/components/Common/OfflineBar';
import {
  HandUnderline,
  HomeLineIcon,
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
  Icon: typeof HomeLineIcon | typeof BookOpen;
}> = [
  { key: 'home', label: 'Home', route: 'home', Icon: HomeLineIcon },
  { key: 'learn', label: 'Learn', route: 'learn', Icon: BookOpen },
  { key: 'practice', label: 'Practice', route: 'practice', Icon: WordsLineIcon },
  { key: 'progress', label: 'Progress', route: 'progress', Icon: BarChart3 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    setRoute,
    user,
    worldMode,
    liteMode,
    toggleLiteMode,
    setInterviewStartPhase,
    celebrateBadge,
    dismissBadge,
    scenePlayerOpen,
  } = useAppStore();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled((window.scrollY || 0) > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const isKids = user?.level === 'junior';
  const skin = user?.level || 'school';

  function navigateTo(targetRoute: AppRoute, phase?: 'setup' | 'reallife') {
    if (phase) setInterviewStartPhase(phase);
    setRoute(targetRoute);
    setMenuOpen(false);
  }

  const hideChrome = route === 'scene-typing' && scenePlayerOpen;
  const userInitial = (user?.displayName || 'U').trim().charAt(0).toUpperCase();

  return (
    <div
      data-skin={skin}
      data-world={route}
      data-mode={worldMode}
      className="min-h-[100dvh] w-full overflow-x-clip flex flex-col relative bg-[var(--nb-paper)] text-[var(--nb-ink)]"
    >
      {/* Unified responsive header */}
      <header
        aria-hidden={hideChrome || undefined}
        className={
          hideChrome
            ? 'hidden'
            : `sticky top-0 z-30 safe-pt transition-colors duration-200 no-print border-b border-[var(--hd-rule)] ${
                scrolled ? 'bg-[var(--nb-paper-card)]' : 'bg-[var(--nb-paper)]'
              }`
        }
      >
        <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 min-h-[64px] flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            data-tour="home"
            onClick={() => navigateTo('home')}
            className="flex items-center shrink-0 rounded-[8px] cursor-pointer min-h-[48px] px-1"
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
                    className={`relative py-2 min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'text-[var(--nb-ink)]'
                        : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        className="absolute inset-x-[-2px] -bottom-0.5 h-2.5 text-[#C83A28] dark:text-[#EC6956] pointer-events-none transition-opacity duration-150"
                      >
                        <HandUnderline className="w-full h-full" />
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {user && (
            <div className="flex items-center gap-2 shrink-0">
              {/* Desktop controls */}
              <div className="hidden lg:flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleLiteMode}
                  aria-pressed={liteMode}
                  title="Lite Mode keeps all pages still and 2D"
                  className={`inline-flex items-center justify-center px-3.5 min-h-[48px] text-xs font-bold nb-btn whitespace-nowrap ${
                    liteMode ? 'nb-btn-turmeric' : 'btn-secondary'
                  }`}
                >
                  {liteMode ? 'Lite on' : 'Lite'}
                </button>

                <DayNightToggle />

                <button
                  type="button"
                  data-tour="profile"
                  onClick={() => navigateTo('profile')}
                  aria-label="Open profile and settings"
                  className={`min-h-[48px] flex items-center gap-2 px-3 rounded-[8px] cursor-pointer transition-colors shrink-0 ${
                    route === 'profile'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'btn-secondary'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-6 h-6 rounded-[6px] flex items-center justify-center text-xs font-bold ${
                      route === 'profile'
                        ? 'bg-white text-[#1D4ED8]'
                        : 'bg-[#1C1B19] text-[#F6F0E4] dark:bg-[#F6F0E4] dark:text-[#1C1B19]'
                    }`}
                  >
                    {userInitial}
                  </span>
                  <span className="hidden xl:inline text-sm font-bold max-w-[96px] truncate">
                    {user.displayName}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('interview', 'reallife')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 text-sm font-bold btn-secondary whitespace-nowrap shrink-0"
                >
                  <span>Speak now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Compact phone & tablet Menu button */}
              <div className="flex lg:hidden items-center gap-2">
                <DayNightToggle />
                <button
                  type="button"
                  aria-expanded={menuOpen}
                  aria-controls="mobile-nav-drawer"
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  onClick={() => setMenuOpen((o) => !o)}
                  className="min-w-[48px] min-h-[48px] px-3 rounded-[8px] btn-secondary inline-flex items-center justify-center gap-1.5 text-sm font-bold shrink-0"
                >
                  {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  <span className="hidden sm:inline">Menu</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {user && !hideChrome && <OfflineBar />}

      {/* Slide-over menu drawer for phone & tablet holding all secondary links & settings */}
      {user && menuOpen && !hideChrome && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#1C1B19]/60 flex justify-end no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={() => setMenuOpen(false)}
        >
          <div
            id="mobile-nav-drawer"
            className="w-full max-w-[320px] h-full bg-[var(--nb-paper-card)] border-l border-[var(--hd-rule)] flex flex-col justify-between overflow-y-auto p-4 safe-pt safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--hd-rule)]">
                <span className="font-display font-bold text-lg text-[var(--nb-ink)]">Menu</span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="min-w-[48px] min-h-[48px] rounded-[8px] btn-secondary inline-flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => navigateTo('interview', 'setup')}
                  className="w-full min-h-[52px] px-4 btn-primary inline-flex items-center justify-center gap-2 text-base font-bold"
                >
                  <Mic className="w-5 h-5 shrink-0" />
                  <span>Start mock interview</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('interview', 'reallife')}
                  className="w-full min-h-[48px] px-4 btn-secondary inline-flex items-center justify-between gap-2 text-base font-bold"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageSquare className="w-5 h-5 shrink-0" />
                    Real-Life Talk
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('scene-typing')}
                  className="w-full min-h-[48px] px-4 btn-secondary inline-flex items-center justify-between gap-2 text-base font-bold"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Clapperboard className="w-5 h-5 shrink-0" />
                    Cinema
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('tamil-zone')}
                  className="w-full min-h-[48px] px-4 btn-secondary inline-flex items-center justify-between gap-2 text-base font-bold"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Languages className="w-5 h-5 shrink-0" />
                    Tamil zone
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('profile')}
                  className="w-full min-h-[48px] px-4 btn-secondary inline-flex items-center justify-between gap-2 text-base font-bold"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <User className="w-5 h-5 shrink-0" />
                    Profile & settings
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[var(--hd-rule)] space-y-2.5">
              <button
                type="button"
                onClick={toggleLiteMode}
                aria-pressed={liteMode}
                className={`w-full min-h-[48px] px-4 nb-btn text-sm font-bold inline-flex items-center justify-between ${
                  liteMode ? 'nb-btn-turmeric' : 'btn-secondary'
                }`}
              >
                <span>Lite mode (still 2D view)</span>
                <span>{liteMode ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('interview', 'reallife')}
                className="w-full min-h-[48px] px-4 nb-btn nb-btn-red text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <span>Speak now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content — fluid spacing for phone, tablet, and desktop */}
      <main
        className={
          hideChrome
            ? 'flex-1 w-full min-h-[100dvh] relative z-10'
            : 'flex-1 max-w-[1320px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 lg:pb-16 relative z-10 min-w-0'
        }
      >
        {children}
      </main>

      {/* Mobile & tablet bottom bar: exact 4 tabs — Home, Learn, Practice, Progress */}
      {user && !hideChrome && (
        <nav
          aria-label="Mobile primary navigation"
          className="lg:hidden sticky bottom-0 z-30 safe-pb no-print bg-[var(--nb-paper-card)] border-t border-[var(--hd-rule)]"
        >
          <div className="grid grid-cols-4">
            {MOBILE_TABS.map(({ key, label, route: tabRoute, Icon }) => {
              const isActive =
                route === tabRoute ||
                (key === 'practice' && route === 'grammar-fix') ||
                (key === 'progress' && route === 'report');
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateTo(tabRoute)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[56px] flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-[var(--nb-ink-soft)] hover:text-[var(--nb-ink)]'
                  }`}
                >
                  <Icon size={20} className="w-5 h-5" />
                  <span className="leading-none">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Badge Unlocked Notification */}
      {celebrateBadge && !hideChrome && (
        <div className="fixed inset-0 z-[65] bg-[#1C1B19]/75 flex items-center justify-center p-4">
          <div className="nb-surface max-w-sm w-full p-8 text-center level-up-pop space-y-3 border border-[var(--hd-rule)]">
            <div className="flex justify-center">
              <Suspense fallback={null}>
                <BadgeArtwork badge={celebrateBadge} earned size={96} />
              </Suspense>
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
              className="w-full min-h-[48px] btn-primary font-bold"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {user && !hideChrome && (
        <Suspense fallback={null}>
          <GuidedTour />
        </Suspense>
      )}
      {user && !hideChrome && <BreakReminder />}
    </div>
  );
}
