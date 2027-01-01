import { lazy, Suspense, useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { AppShell } from '@/src/components/Layout/AppShell';
import { HomePage } from '@/src/pages/HomePage';
import { useKeyboardShortcuts } from '@/src/hooks/useKeyboardShortcuts';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';
import { GameLoadingScreen } from '@/src/components/Common/GameLoadingScreen';

// Route-level code splitting so initial home visit stays tiny on slow networks
const LoginPage = lazy(() => import('@/src/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const OnboardingPage = lazy(() => import('@/src/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const InterviewSetupPage = lazy(() => import('@/src/pages/InterviewSetupPage').then((m) => ({ default: m.InterviewSetupPage })));
const InterviewLivePage = lazy(() => import('@/src/pages/InterviewLivePage').then((m) => ({ default: m.InterviewLivePage })));
const ReportPage = lazy(() => import('@/src/pages/ReportPage').then((m) => ({ default: m.ReportPage })));
const PracticePage = lazy(() => import('@/src/pages/PracticePage').then((m) => ({ default: m.PracticePage })));
const SceneTypingPage = lazy(() => import('@/src/pages/SceneTypingPage').then((m) => ({ default: m.SceneTypingPage })));
const GrammarFixPage = lazy(() => import('@/src/pages/GrammarFixPage').then((m) => ({ default: m.GrammarFixPage })));
const ProgressPage = lazy(() => import('@/src/pages/ProgressPage').then((m) => ({ default: m.ProgressPage })));
const ProfilePage = lazy(() => import('@/src/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminPage = lazy(() => import('@/src/pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const LearnHub = lazy(() => import('@/src/components/Learn/LearnHub').then((m) => ({ default: m.LearnHub })));
const TamilEnglishZone = lazy(() => import('@/src/components/TamilZone/TamilEnglishZone'));
const ServerSetupScreen = lazy(() =>
  import('@/src/components/Setup/ServerSetupScreen').then((m) => ({ default: m.ServerSetupScreen })),
);
const LevelUpModal = lazy(() =>
  import('@/src/components/Progression/LevelUpModal').then((m) => ({ default: m.LevelUpModal })),
);
const ShortcutHelpModal = lazy(() =>
  import('@/src/components/Common/ShortcutHelpModal').then((m) => ({ default: m.ShortcutHelpModal })),
);

function PageLoadingFallback({ label }: { label: string }) {
  return <GameLoadingScreen compact progress={65} label={`Opening ${label}`} />;
}

export default function App() {
  const {
    authReady,
    authError,
    serverSetupIssue,
    checkServerHealth,
    clearAuthError,
    boot,
    route,
    role,
    user,
    toasts,
    xpToast,
    dismissToast,
    dismissXpToast,
    setRoute,
  } = useAppStore();

  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [bootProgress, setBootProgress] = useState(20);
  const [doorsOpening, setDoorsOpening] = useState(false);

  useEffect(() => {
    document.documentElement.classList.remove('lite-mode');
  }, []);

  // Track real loading progress (never adds a forced wait)
  useEffect(() => {
    if (authReady) {
      setBootProgress(100);
      setDoorsOpening(true);
      const t = window.setTimeout(() => setDoorsOpening(false), 380);
      return () => window.clearTimeout(t);
    }
    const p1 = window.setTimeout(() => setBootProgress((p) => Math.max(p, 42)), 120);
    const p2 = window.setTimeout(() => setBootProgress((p) => Math.max(p, 68)), 420);
    const p3 = window.setTimeout(() => setBootProgress((p) => Math.max(p, 84)), 950);
    return () => {
      window.clearTimeout(p1);
      window.clearTimeout(p2);
      window.clearTimeout(p3);
    };
  }, [authReady]);

  useKeyboardShortcuts([
    { key: '?', handler: () => setShortcutsOpen((prev) => !prev) },
    {
      key: '1',
      alt: true,
      handler: () => {
        if (user && role !== 'admin') setRoute('home');
      },
    },
    {
      key: '2',
      alt: true,
      handler: () => {
        if (user && role !== 'admin') setRoute('interview');
      },
    },
    {
      key: '3',
      alt: true,
      handler: () => {
        if (user && role !== 'admin') setRoute('learn');
      },
    },
    {
      key: '4',
      alt: true,
      handler: () => {
        if (user && role !== 'admin') setRoute('practice');
      },
    },
    {
      key: '5',
      alt: true,
      handler: () => {
        if (user && role !== 'admin') setRoute('progress');
      },
    },
  ]);

  useEffect(() => {
    void boot();
  }, [boot]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  let view = null;
  if (!authReady) {
    view = (
      <GameLoadingScreen
        progress={bootProgress}
        label="Assembling your study building"
        doorsOpen={doorsOpening}
      />
    );
  } else if (serverSetupIssue) {
    view = (
      <Suspense fallback={<PageLoadingFallback label="setup" />}>
        <ServerSetupScreen
          health={serverSetupIssue}
          onRetry={async () => {
            const ok = await checkServerHealth();
            if (ok) await boot();
            return ok;
          }}
        />
      </Suspense>
    );
  } else if (role === 'admin') {
    view = (
      <Suspense fallback={<PageLoadingFallback label="admin" />}>
        <AdminPage />
      </Suspense>
    );
  } else if (!user) {
    view = (
      <Suspense fallback={<PageLoadingFallback label="sign in" />}>
        <LoginPage />
      </Suspense>
    );
  } else if (!user.onboardingDone || route === 'onboarding') {
    view = (
      <Suspense fallback={<PageLoadingFallback label="welcome" />}>
        <OnboardingPage />
      </Suspense>
    );
  } else if (route === 'interview-live') {
    view = (
      <Suspense fallback={<PageLoadingFallback label="interview room" />}>
        <InterviewLivePage />
      </Suspense>
    );
  } else {
    const pageAnimClass = isLowEndDevice() ? '' : 'hd-page-enter';
    view = (
      <AppShell>
        <div key={route} className={pageAnimClass}>
          {route === 'interview' ? (
            <Suspense fallback={<PageLoadingFallback label="interviews" />}>
              <InterviewSetupPage />
            </Suspense>
          ) : route === 'learn' ? (
            <Suspense fallback={<PageLoadingFallback label="learning library" />}>
              <LearnHub />
            </Suspense>
          ) : route === 'report' ? (
            <Suspense fallback={<PageLoadingFallback label="report" />}>
              <ReportPage />
            </Suspense>
          ) : route === 'practice' ? (
            <Suspense fallback={<PageLoadingFallback label="practice" />}>
              <PracticePage />
            </Suspense>
          ) : route === 'scene-typing' ? (
            <Suspense fallback={<PageLoadingFallback label="cinema" />}>
              <SceneTypingPage />
            </Suspense>
          ) : route === 'grammar-fix' ? (
            <Suspense fallback={<PageLoadingFallback label="grammar fix" />}>
              <GrammarFixPage />
            </Suspense>
          ) : route === 'progress' ? (
            <Suspense fallback={<PageLoadingFallback label="progress" />}>
              <ProgressPage />
            </Suspense>
          ) : route === 'profile' ? (
            <Suspense fallback={<PageLoadingFallback label="profile" />}>
              <ProfilePage />
            </Suspense>
          ) : route === 'tamil-zone' ? (
            <Suspense fallback={<PageLoadingFallback label="Tamil zone" />}>
              <TamilEnglishZone embedded onClose={() => setRoute('home')} />
            </Suspense>
          ) : (
            <HomePage />
          )}
        </div>
      </AppShell>
    );
  }

  return (
    <>
      {authError && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] max-w-lg w-[calc(100%-2rem)] flex items-center gap-2.5 px-4 py-2.5 rounded-[8px] bg-[#F2DFB6] dark:bg-[#3A3020] border border-[#D9931E] text-[#16243E] dark:text-[#F6F0E4] text-sm font-bold no-print"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#C83A28]" />
          <span className="flex-1">{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            aria-label="Dismiss alert"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[6px] hover:bg-black/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {view}

      {doorsOpening && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[130] flex">
          <div className="w-1/2 h-full bg-[#3B2316] gl-curtain-exit-l" />
          <div className="w-1/2 h-full bg-[#3B2316] gl-curtain-exit-r" />
        </div>
      )}

      <Suspense fallback={null}>
        <LevelUpModal />
      </Suspense>

      {xpToast && (
        <div className="fixed top-20 right-4 z-[62] max-w-xs w-[calc(100%-2rem)] rounded-[8px] bg-[#16243E] text-[#F6F0E4] border border-[#D9931E] p-4 no-print">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-display font-bold text-base text-[#F2DFB6] font-mono-num">
              +{xpToast.total} XP
            </span>
            <button
              type="button"
              onClick={dismissXpToast}
              aria-label="Close XP note"
              className="text-[#F6F0E4]/80 hover:text-[#F6F0E4] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-0.5 text-xs text-[#F6F0E4]/90">
            {xpToast.breakdown.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3">
                <span className="truncate">{item.label}</span>
                <span className="font-mono-num text-[#F2DFB6] shrink-0">+{item.xp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="fixed bottom-20 lg:bottom-5 right-4 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-[8px] text-sm font-bold border ${
              t.tone === 'success'
                ? 'bg-[#2A6049] text-[#FFFBF3] border-[#1F4B38]'
                : t.tone === 'error'
                  ? 'bg-[#C83A28] text-[#FFFBF3] border-[#A62C1C]'
                  : t.tone === 'warning'
                    ? 'bg-[#F2DFB6] text-[#16243E] border-[#D9931E]'
                    : 'bg-[#16243E] text-[#F6F0E4] border-[#263959]'
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss message"
              className="opacity-85 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {shortcutsOpen && (
        <Suspense fallback={null}>
          <ShortcutHelpModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
