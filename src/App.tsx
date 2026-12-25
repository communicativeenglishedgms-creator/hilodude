import { lazy, Suspense, useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useAppStore } from '@/src/store/useAppStore';
import { AppShell } from '@/src/components/Layout/AppShell';
import { LoginPage } from '@/src/pages/LoginPage';
import { OnboardingPage } from '@/src/pages/OnboardingPage';
import { HomePage } from '@/src/pages/HomePage';
import { InterviewSetupPage } from '@/src/pages/InterviewSetupPage';
import { InterviewLivePage } from '@/src/pages/InterviewLivePage';
import { ReportPage } from '@/src/pages/ReportPage';
import { PracticePage } from '@/src/pages/PracticePage';
import { SceneTypingPage } from '@/src/pages/SceneTypingPage';
import { GrammarFixPage } from '@/src/pages/GrammarFixPage';
import { ProgressPage } from '@/src/pages/ProgressPage';
import { ProfilePage } from '@/src/pages/ProfilePage';
import { AdminPage } from '@/src/pages/AdminPage';
import { JudgeTestPage } from '@/src/pages/JudgeTestPage';
import { LearnHub } from '@/src/components/Learn/LearnHub';
import { ServerSetupScreen } from '@/src/components/Setup/ServerSetupScreen';
import { LevelUpModal } from '@/src/components/Progression/LevelUpModal';
import { HatTrickDanceModal } from '@/src/components/Celebration/HatTrickDanceModal';
import { ShortcutHelpModal } from '@/src/components/Common/ShortcutHelpModal';
import { useKeyboardShortcuts } from '@/src/hooks/useKeyboardShortcuts';

const TamilEnglishZone = lazy(() => import('@/src/components/TamilZone/TamilEnglishZone'));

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
    scenePlayerOpen,
  } = useAppStore();

  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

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
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  let view = null;
  if (!authReady) {
    view = (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FC] dark:bg-[#0B1120]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-500">Loading HILODUDE...</p>
        </div>
      </div>
    );
  } else if (serverSetupIssue) {
    view = (
      <ServerSetupScreen
        health={serverSetupIssue}
        onRetry={async () => {
          const ok = await checkServerHealth();
          if (ok) await boot();
          return ok;
        }}
      />
    );
  } else if (role === 'admin') {
    view =
      hash === '#judge-test' ? (
        <JudgeTestPage
          onExit={() => {
            window.location.hash = '';
            setHash('');
          }}
        />
      ) : (
        <AdminPage />
      );
  } else if (!user) {
    view = <LoginPage />;
  } else if (!user.onboardingDone || route === 'onboarding') {
    view = <OnboardingPage />;
  } else if (route === 'interview-live') {
    view = <InterviewLivePage />;
  } else if (route === 'scene-typing' && scenePlayerOpen) {
    view = <SceneTypingPage />;
  } else {
    view = (
      <AppShell>
        {route === 'interview' ? (
          <InterviewSetupPage />
        ) : route === 'learn' ? (
          <LearnHub />
        ) : route === 'report' ? (
          <ReportPage />
        ) : route === 'practice' ? (
          <PracticePage />
        ) : route === 'scene-typing' ? (
          <SceneTypingPage />
        ) : route === 'grammar-fix' ? (
          <GrammarFixPage />
        ) : route === 'progress' ? (
          <ProgressPage />
        ) : route === 'profile' ? (
          <ProfilePage />
        ) : route === 'tamil-zone' ? (
          <Suspense
            fallback={
              <div className="py-20 text-center text-sm font-semibold text-slate-500">
                Loading English via Tamil Space...
              </div>
            }
          >
            <TamilEnglishZone embedded onClose={() => setRoute('home')} />
          </Suspense>
        ) : (
          <HomePage />
        )}
      </AppShell>
    );
  }

  return (
    <>
      {authError && (
        <div
          role="alert"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] max-w-lg w-[calc(100%-2rem)] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100 text-xs sm:text-sm font-semibold shadow-lg no-print"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="flex-1">{authError}</span>
          <button
            onClick={clearAuthError}
            aria-label="Dismiss alert"
            className="p-0.5 rounded hover:bg-amber-200/60 dark:hover:bg-amber-800/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {view}

      {/* Level-Up Celebration Modal */}
      <LevelUpModal />

      {/* Hat-Trick Continuous 3-Win Celebration Dance */}
      <HatTrickDanceModal />

      {/* XP Breakdown Toast */}
      {xpToast && (
        <div className="fixed top-20 right-4 z-[62] max-w-xs w-[calc(100%-2rem)] rounded-2xl bg-slate-900/95 text-white border border-amber-400/40 p-4 shadow-2xl no-print">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-display font-bold text-base text-amber-300 font-mono-num">
              +{xpToast.total} XP Earned!
            </span>
            <button onClick={dismissXpToast} className="text-white/60 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-0.5 text-xs text-slate-200">
            {xpToast.breakdown.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3">
                <span className="truncate">{item.label}</span>
                <span className="font-mono-num text-emerald-300 shrink-0">+{item.xp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Global Toast Host */}
      <div className="fixed bottom-20 md:bottom-5 right-4 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold border ${
              t.tone === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : t.tone === 'error'
                  ? 'bg-rose-600 text-white border-rose-500'
                  : t.tone === 'warning'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            <span>{t.message}</span>
            <button onClick={() => dismissToast(t.id)} className="opacity-80 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      {/* Global Keyboard Shortcuts Help (?) */}
      <ShortcutHelpModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
}
