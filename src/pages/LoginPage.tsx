import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Delete,
  Flame,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';
import { Buddy3DGuide } from '@/src/components/Avatar/Buddy3DGuide';
import {
  findMatchingSavedProfile,
  loadSavedProfileCards,
  removeProfileCard,
  saveProfileCard,
  type SavedProfileCard,
} from '@/src/utils/recentProfiles';

const isDev = Boolean(import.meta.env?.DEV);

export function LoginPage() {
  const { applyLoginSuccess, applyAdminLoginSuccess, hydrateMe } = useAppStore();
  const [savedCards, setSavedCards] = useState<SavedProfileCard[]>(() => loadSavedProfileCards());
  const [mode, setMode] = useState<'saved' | 'new'>(() =>
    loadSavedProfileCards().length > 0 ? 'saved' : 'new'
  );
  const [selectedCard, setSelectedCard] = useState<SavedProfileCard | null>(null);
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Typo guard state when a student registers with an existing/similar name
  const [typoMatch, setTypoMatch] = useState<SavedProfileCard | null>(null);
  const [bypassTypoGuard, setBypassTypoGuard] = useState(false);

  const [adminOpen, setAdminOpen] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [adminErr, setAdminErr] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  const activeName = mode === 'saved' && selectedCard ? selectedCard.name : username.trim();
  const canSubmit = !busy && activeName.length >= 2 && pin.length === 4;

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

  function pickSavedCard(card: SavedProfileCard) {
    setSelectedCard(card);
    setUsername(card.name);
    setPin('');
    setError('');
    setTypoMatch(null);
  }

  function forgetSavedCard(id: string) {
    const next = removeProfileCard(id);
    setSavedCards(next);
    if (selectedCard?.id === id) setSelectedCard(null);
    if (next.length === 0) setMode('new');
  }

  async function executeLogin(targetName: string) {
    setBusy(true);
    try {
      const res = await DataService.continueAuth(targetName, pin);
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
        setError(detail || 'Something went wrong, tap Continue again.');
        return;
      }

      // Save non-sensitive profile card ONLY (zero PINs!)
      const cardList = saveProfileCard({
        id: res.user.id,
        name: res.user.displayName || targetName,
        level: res.user.level || 'school',
        completedLessons: 0,
        totalLessons: 24,
        streak: res.user.streak || 0,
        xp: res.user.xp || 0,
        progressPct: Math.min(100, Math.round(((res.user.levelNumber || 1) / 10) * 100)),
      });
      setSavedCards(cardList);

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
        setError('Wrong PIN, try again.');
        setPin('');
      } else if (stage) {
        setError(`${stage}: ${msg || typedErr?.code || 'Server error'}`);
      } else if (isNetwork) {
        setError("Can't reach the server, please retry.");
      } else {
        setError(msg || 'Something went wrong, tap Continue again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    setError('');

    const trimmed = activeName.trim();
    if (trimmed.length < 2) {
      setError(mode === 'saved' ? 'Select your saved profile first.' : 'Please enter your name (at least 2 letters).');
      return;
    }
    if (pin.length !== 4) {
      setError('Tap your 4-digit PIN.');
      return;
    }

    // Typo Guard for New Student registration
    if (mode === 'new' && !bypassTypoGuard && savedCards.length > 0) {
      const match = findMatchingSavedProfile(trimmed, savedCards);
      if (match) {
        setTypoMatch(match);
        return;
      }
    }

    await executeLogin(trimmed);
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
    <div className="min-h-[100dvh] flex flex-col justify-between bg-gradient-to-br from-[#0B1739] via-[#112255] to-[#0F172A] px-4 py-6 sm:py-8 overflow-x-hidden">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Desktop Brand & Buddy Showcase */}
          <div className="hidden lg:flex lg:col-span-5 flex-col items-center text-center text-white space-y-5 p-4">
            <Buddy3DGuide expression="waving" size="xl" />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                Meet Buddy, your personal guide
              </div>
              <h1 className="font-display font-extrabold text-3xl leading-tight">
                Speak English with real confidence.
              </h1>
              <p className="text-sm text-blue-100/85 leading-relaxed">
                24 animated grammar lessons, real-life conversations, interactive mock interviews, and verified exam practice — built for Windows and Android.
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-7 w-full max-w-md mx-auto bg-white dark:bg-slate-900 rounded-[28px] shadow-[0_28px_70px_rgba(0,0,0,0.42)] border border-slate-200/80 dark:border-slate-700/80 p-5 sm:p-8 space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="flex items-center gap-3 mb-2">
                <div className="lg:hidden">
                  <Buddy3DGuide expression="waving" size="sm" />
                </div>
                <HilodudeLogo size="md" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                Pick your saved profile or start fresh below.
              </p>
            </div>

            {/* Two Clear Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setMode('saved');
                  setError('');
                  setTypoMatch(null);
                  setBypassTypoGuard(false);
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                  mode === 'saved'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                }`}
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                Continue Saved
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('new');
                  setSelectedCard(null);
                  setError('');
                  setTypoMatch(null);
                  setBypassTypoGuard(false);
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${
                  mode === 'new'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                New Student
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'saved' ? (
                <div className="space-y-2.5">
                  {savedCards.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700 p-5 text-center space-y-2">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        No saved profiles on this device yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => setMode('new')}
                        className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Create your student profile →
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                      {savedCards.map((card) => {
                        const active = selectedCard?.id === card.id;
                        return (
                          <div
                            key={card.id}
                            className={`rounded-2xl border-2 p-3 flex items-center justify-between gap-2 transition-all ${
                              active
                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 shadow-sm'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-indigo-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => pickSavedCard(card)}
                              className="flex-1 text-left min-w-0 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                                  {card.name}
                                </span>
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 font-mono-num shrink-0">
                                  <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  {card.streak}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 capitalize">
                                <span>{card.level}</span>
                                <span>·</span>
                                <span>{card.completedLessons}/{card.totalLessons} lessons</span>
                                <span>·</span>
                                <span className="font-mono-num text-indigo-600 dark:text-indigo-400">{card.progressPct}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div
                                  className="h-full bg-indigo-600 rounded-full transition-all"
                                  style={{ width: `${Math.max(4, card.progressPct)}%` }}
                                />
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => forgetSavedCard(card.id)}
                              aria-label={`Remove ${card.name} from this device`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label htmlFor="username" className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                    Student Name
                  </label>
                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    disabled={busy}
                    placeholder="e.g. Aarav Kumar"
                    value={username}
                    onChange={(e) => {
                      setError('');
                      setTypoMatch(null);
                      setBypassTypoGuard(false);
                      setUsername(e.target.value);
                    }}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-semibold placeholder:text-slate-400 focus:border-indigo-500 transition-colors"
                  />
                </div>
              )}

              {/* Typo Guard Alert */}
              {typoMatch && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/55 border-2 border-amber-400 dark:border-amber-700 p-4 space-y-3 quiz-pop-yes">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100 leading-snug">
                      You already have a saved learning profile. Would you like to continue your previous progress instead?
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('saved');
                        pickSavedCard(typoMatch);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold"
                    >
                      Continue Saved Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTypoMatch(null);
                        setBypassTypoGuard(true);
                        void executeLogin(username.trim());
                      }}
                      className="flex-1 py-2 px-3 rounded-xl border border-amber-500/70 text-amber-900 dark:text-amber-200 text-xs font-extrabold hover:bg-amber-100 dark:hover:bg-amber-900/40"
                    >
                      Create Another Profile
                    </button>
                  </div>
                </div>
              )}

              {/* 4-Digit PIN Pad (Never saved to localStorage!) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    4-Digit PIN
                  </label>
                  <span className="text-[11px] text-slate-400">Never saved on device</span>
                </div>

                <div className="flex justify-center gap-3 mb-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center transition-all ${
                        pin.length > i
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'
                      }`}
                    >
                      {pin.length > i && (
                        <div className="w-3 h-3 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      disabled={busy}
                      onClick={() => pushDigit(digit)}
                      className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 text-xl font-bold font-mono-num text-slate-800 dark:text-slate-100 transition-all"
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
                    className="h-12 rounded-2xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => pushDigit('0')}
                    className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 text-xl font-bold font-mono-num text-slate-800 dark:text-slate-100 transition-all"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={popDigit}
                    aria-label="Backspace"
                    className="h-12 rounded-2xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-center text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-xl py-2.5 px-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white text-base font-extrabold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Signing in...
                  </>
                ) : mode === 'saved' ? (
                  'Continue Learning'
                ) : (
                  'Create Profile & Start'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Preserved Public SEO Guides + Admin Entry */}
      <footer className="text-center pt-6 space-y-3 safe-pb">
        <nav aria-label="Public guides" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-semibold text-blue-100/75">
          <a href="/about/" className="hover:text-white transition-colors">About</a>
          <a href="/real-life-talk/" className="hover:text-white transition-colors">Real-Life Talk</a>
          <a href="/interview-practice/" className="hover:text-white transition-colors">Interviews</a>
          <a href="/learn-english-through-tamil/" className="hover:text-white transition-colors">English via Tamil</a>
          <a href="/vocabulary-and-games/" className="hover:text-white transition-colors">Vocabulary &amp; Games</a>
          <a href="/privacy/" className="hover:text-white transition-colors">Privacy</a>
          <a href="/terms/" className="hover:text-white transition-colors">Terms</a>
        </nav>
        <div>
          <button
            onClick={() => setAdminOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-100/75 hover:text-white transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            Teacher / Admin
          </button>
        </div>
      </footer>

      {/* Admin Passcode Modal */}
      {adminOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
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
                className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium"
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
