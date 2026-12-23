import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Delete,
  Flame,
  Loader2,
  Lock,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';
import {
  findClosestRecentProfile,
  loadRecentProfiles,
  removeRecentProfile,
  saveRecentProfile,
  type RecentProfile,
} from '@/src/utils/recentProfiles';

const isDev = Boolean(import.meta.env?.DEV);

export function LoginPage() {
  const { applyLoginSuccess, applyAdminLoginSuccess, hydrateMe } = useAppStore();
  const [recentProfiles, setRecentProfiles] = useState<RecentProfile[]>(() => loadRecentProfiles());
  const [mode, setMode] = useState<'returning' | 'new'>(() =>
    loadRecentProfiles().length > 0 ? 'returning' : 'returning'
  );
  const [username, setUsername] = useState(() => loadRecentProfiles()[0]?.displayName || '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [adminOpen, setAdminOpen] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [adminErr, setAdminErr] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  useEffect(() => {
    setRecentProfiles(loadRecentProfiles());
  }, []);

  const closestMatch = useMemo(
    () => (mode === 'returning' || username.trim().length >= 2 ? findClosestRecentProfile(username, recentProfiles) : null),
    [username, recentProfiles, mode]
  );

  const canSubmit = !busy && username.trim().length >= 2 && pin.length === 4;

  function pickProfile(p: RecentProfile) {
    setMode('returning');
    setUsername(p.displayName);
    setPin('');
    setError('');
  }

  function forgetProfile(e: React.MouseEvent, nameKey: string) {
    e.stopPropagation();
    removeRecentProfile(nameKey);
    const updated = loadRecentProfiles();
    setRecentProfiles(updated);
    if (username.trim().toLowerCase() === nameKey) {
      setUsername(updated[0]?.displayName || '');
    }
  }

  function pushDigit(d: string) {
    if (busy) return;
    setError('');
    if (pin.length < 4) setPin((p) => p + d);
  }

  function popDigit() {
    if (busy) return;
    setError('');
    setPin((p) => p.slice(0, -1));
  }

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    setError('');

    const trimmed = username.trim();
    if (trimmed.length < 2) {
      setError('Please enter your name (at least 2 letters).');
      return;
    }
    if (pin.length !== 4) {
      setError('Tap your 4-digit PIN.');
      return;
    }

    setBusy(true);
    try {
      const res = await DataService.continueAuth(trimmed, pin);
      if (isDev) {
        // eslint-disable-next-line no-console
        console.debug('[HILODUDE Auth] login response received', {
          ok: res.ok,
          hasToken: Boolean(res.token),
          isNewUser: res.isNewUser,
          profileComplete: res.profileComplete,
          userId: res.user?.id,
        });
      }

      if (!res.ok || !res.token || !res.user) {
        const detail = res.message || res.error || '';
        if (res.stage && detail) {
          setError(`${res.stage}: ${detail}`);
        } else if (res.stage) {
          setError(`${res.stage}: Login response was incomplete`);
        } else if (detail) {
          setError(detail);
        } else {
          setError('Something went wrong, tap Continue again');
        }
        return;
      }

      // Save profile name (NEVER the PIN!) so next time they continue in 1 tap instead of starting over
      saveRecentProfile({
        displayName: res.user.displayName,
        level: res.user.level,
        levelNumber: res.user.levelNumber,
        streak: res.user.streak,
        lastRoute: 'home',
      });

      setBusy(false);
      applyLoginSuccess({
        token: res.token,
        user: res.user,
        isNewUser: res.isNewUser,
        profileComplete: res.profileComplete,
      });
    } catch (err) {
      const typedErr = err as Error & { code?: string; status?: number; stage?: string };
      const msg = String(typedErr?.message || '').trim();
      const stage = String(typedErr?.stage || '').trim();
      const isWrongPin =
        typedErr?.status === 401 ||
        typedErr?.code === 'WRONG_PIN' ||
        /wrong pin/i.test(msg);
      const isNetwork =
        !stage &&
        (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(msg));

      if (isWrongPin) {
        setError('Wrong PIN for this name — try again or pick your saved profile above.');
        setPin('');
      } else if (stage) {
        setError(`${stage}: ${msg || typedErr?.code || 'Server error'}`);
      } else if (isNetwork) {
        setError("Can't reach the server, retrying...");
      } else if (msg) {
        setError(msg);
      } else {
        setError('Something went wrong, tap Continue again');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminSubmit(e: FormEvent) {
    e.preventDefault();
    if (adminBusy) return;
    setAdminErr('');
    setAdminBusy(true);
    try {
      const res = await DataService.adminLogin(passcode);
      setAdminOpen(false);
      setPasscode('');
      applyAdminLoginSuccess(res.token);
      void hydrateMe({ preserveCurrentViewOnFail: true });
    } catch (err) {
      setAdminErr((err as Error)?.message || 'Wrong admin passcode, try again.');
    } finally {
      setAdminBusy(false);
    }
  }

  return (
    <div className="min-h-[var(--app-height,100dvh)] flex flex-col justify-between bg-gradient-to-br from-[#EEF2FF] via-[#F8FAFC] to-[#E0F2FE] dark:from-[#0B1120] dark:via-[#0F172A] dark:to-[#111827] px-4 py-6 sm:py-8">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[28px] shadow-[0_24px_60px_rgba(15,23,42,0.1)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-5">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <HilodudeLogo size="lg" className="mb-2" />
            <p className="font-display font-bold text-base text-indigo-600 dark:text-indigo-400">
              {mode === 'returning' && recentProfiles.length > 0
                ? 'Welcome back! Keep your streak alive.'
                : 'Say hi to your next interview.'}
            </p>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
              {mode === 'returning'
                ? 'Continue right where you left off — your badges, XP & interviews are safe.'
                : 'Pick a unique name and 4-digit PIN once. We will remember you next time!'}
            </p>
          </div>

          {/* Returning vs New Student Segmented Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setMode('returning');
                setError('');
                if (!username && recentProfiles[0]) setUsername(recentProfiles[0].displayName);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'returning'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Users className="w-4 h-4" />
              Continue Saved
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('new');
                setError('');
                setUsername('');
                setPin('');
              }}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${
                mode === 'new'
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              New Student
            </button>
          </div>

          {/* One-Tap Saved Profiles Strip (prevents starting over from scratch!) */}
          {mode === 'returning' && recentProfiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Continue as a saved student on this device:
              </p>
              <div className="flex flex-col gap-2">
                {recentProfiles.slice(0, 3).map((p) => {
                  const selected = username.trim().toLowerCase() === p.nameKey;
                  return (
                    <div
                      key={p.nameKey}
                      role="button"
                      tabIndex={0}
                      onClick={() => pickProfile(p)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') pickProfile(p);
                      }}
                      className={`group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border-2 cursor-pointer transition-all ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-display font-bold flex items-center justify-center shrink-0">
                          {p.displayName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                            {p.displayName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                            <span className="capitalize">{p.level}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">Lv {p.levelNumber}</span>
                            {p.streak > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-bold">
                                  <Flame className="w-3 h-3 fill-amber-500" />
                                  {p.streak}d
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${p.displayName} from this device`}
                        onClick={(e) => forgetProfile(e, p.nameKey)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {mode === 'returning' ? 'Your Saved Name' : 'Choose Your Student Name'}
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                disabled={busy}
                placeholder={mode === 'returning' ? 'Type your exact saved name' : 'e.g. Aarav Kumar'}
                value={username}
                onChange={(e) => {
                  setError('');
                  setUsername(e.target.value);
                }}
                className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-base font-medium placeholder:text-slate-400 focus:border-indigo-500 transition-colors disabled:opacity-60"
              />

              {/* Mistype Duplicate-Account Guard */}
              {closestMatch && (
                <button
                  type="button"
                  onClick={() => pickProfile(closestMatch)}
                  className="mt-2 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-left text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100"
                >
                  <span>
                    Did you mean <strong>{closestMatch.displayName}</strong>? Continue saved progress instead of starting over.
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  4-Digit PIN
                </label>
                <span className="text-[11px] text-slate-400">
                  {mode === 'returning' ? 'Unlocks your saved journey' : 'Easy to remember 4 digits'}
                </span>
              </div>

              {/* PIN dots */}
              <div className="flex justify-center gap-4 mb-3">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all ${
                      pin.length > i
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                    }`}
                  >
                    {pin.length > i && (
                      <div className="w-3.5 h-3.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    )}
                  </div>
                ))}
              </div>

              {/* Big touch-friendly number pad (48px+ targets) */}
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={busy}
                    onClick={() => pushDigit(digit)}
                    className="h-12 sm:h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 text-xl sm:text-2xl font-bold font-mono-num text-slate-800 dark:text-slate-100 transition-all disabled:opacity-50"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setError('');
                    setPin('');
                  }}
                  className="h-12 sm:h-14 rounded-2xl text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => pushDigit('0')}
                  className="h-12 sm:h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 text-xl sm:text-2xl font-bold font-mono-num text-slate-800 dark:text-slate-100 transition-all disabled:opacity-50"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={popDigit}
                  aria-label="Backspace"
                  className="h-12 sm:h-14 rounded-2xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-center text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl py-2.5 px-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-3.5 sm:py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white text-base sm:text-lg font-bold shadow-lg shadow-indigo-500/20 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
            >
              {busy ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Resuming...
                </>
              ) : mode === 'returning' && username.trim().length >= 2 ? (
                <>
                  Continue as {username.trim().split(' ')[0]}
                  <ArrowRight className="w-5 h-5" />
                </>
              ) : (
                'Create Account & Start'
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Public guides + subtle Teacher / Admin entry at bottom */}
      <footer className="text-center pt-5 space-y-2.5">
        <nav aria-label="Public guides" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <a href="/about/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">About</a>
          <a href="/real-life-talk/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Real-Life Talk</a>
          <a href="/interview-practice/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Interviews</a>
          <a href="/learn-english-through-tamil/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">English via Tamil</a>
          <a href="/vocabulary-and-games/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Vocabulary &amp; Games</a>
          <a href="/privacy/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Privacy</a>
          <a href="/terms/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Terms</a>
        </nav>
        <div>
          <button
            onClick={() => setAdminOpen(true)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            Teacher / Admin
          </button>
        </div>
      </footer>

      {/* Admin Passcode Modal */}
      {adminOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-xl flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                Teacher / Admin
              </h2>
              <button onClick={() => setAdminOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <input
                type="password"
                placeholder="Enter admin passcode"
                autoFocus
                disabled={adminBusy}
                value={passcode}
                onChange={(e) => {
                  setAdminErr('');
                  setPasscode(e.target.value);
                }}
                className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium text-base"
              />
              {adminErr && <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{adminErr}</p>}
              <button
                type="submit"
                disabled={adminBusy || !passcode}
                className="w-full py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold inline-flex items-center justify-center gap-2"
              >
                {adminBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Open Teacher Dashboard'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
