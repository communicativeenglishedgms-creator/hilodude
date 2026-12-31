import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Delete,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { BuddyId } from '@/src/types';
import { BUDDY_LIST } from '@/src/constants/config';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { useKeyboardShortcuts } from '@/src/hooks/useKeyboardShortcuts';
import { HilodudeLogo } from '@/src/components/Brand/HilodudeLogo';
import { Buddy3DGuide, type BuddyExpression } from '@/src/components/Avatar/Buddy3DGuide';
import { ReadAloudButton } from '@/src/components/Common/ReadAloudButton';
import { DayNightToggle } from '@/src/components/Common/DayNightToggle';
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
  const [showPin, setShowPin] = useState(false);
  const [wrongPinShake, setWrongPinShake] = useState(false);
  const [successJump, setSuccessJump] = useState(false);
  const [starterBuddyId, setStarterBuddyId] = useState<BuddyId>('balu');
  const [activeField, setActiveField] = useState<'idle' | 'name' | 'pin'>('idle');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Typo guard state when a student registers with an existing/similar name
  const [typoMatch, setTypoMatch] = useState<SavedProfileCard | null>(null);
  const [bypassTypoGuard, setBypassTypoGuard] = useState(false);

  const [adminOpen, setAdminOpen] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [adminErr, setAdminErr] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);

  useKeyboardShortcuts([
    {
      key: 'n',
      alt: true,
      handler: () => {
        setMode('new');
        setSelectedCard(null);
        setError('');
        setActiveField('name');
      },
    },
    {
      key: 'b',
      alt: true,
      handler: () => {
        setMode('saved');
        setError('');
        setActiveField('idle');
      },
    },
  ]);

  const activeName = mode === 'saved' && selectedCard ? selectedCard.name : username.trim();
  const canSubmit = !busy && activeName.length >= 2 && pin.length === 4;

  // Buddy live reaction based on what the user is doing
  let buddyExpression: BuddyExpression = 'waving';
  let buddyCaption = "Hi! Tap I'm new or I'm back.";
  if (successJump) {
    buddyExpression = 'celebrate';
    buddyCaption = 'Yay! Welcome in!';
  } else if (busy) {
    buddyExpression = 'happy';
    buddyCaption = 'Opening your world...';
  } else if (wrongPinShake) {
    buddyExpression = 'encourage';
    buddyCaption = 'Oops! Try your 4 numbers again.';
  } else if (error) {
    buddyExpression = 'encourage';
    buddyCaption = error;
  } else if (activeField === 'pin' || pin.length > 0) {
    buddyExpression = 'cover_eyes';
    buddyCaption = showPin ? 'Hey, I am peeking!' : 'No peeking! Your PIN is secret.';
  } else if (activeField === 'name') {
    buddyExpression = 'watching';
    buddyCaption = activeName.length >= 2 ? `Nice name, ${activeName}!` : 'Type your name below.';
  } else if (mode === 'saved' && selectedCard) {
    buddyExpression = 'happy';
    buddyCaption = `Welcome back, ${selectedCard.name}!`;
  } else if (mode === 'new') {
    buddyExpression = 'waving';
    buddyCaption = "Let's make your account!";
  }

  // Smoothly pan Buddy's gaze from left (-1) to right (+1) as the name is typed
  const lookX = Math.max(-1, Math.min(1, (username.length / 16) * 2 - 0.85));

  const readAloudText =
    error ||
    (mode === 'saved'
      ? "Tap your name, then tap your 4-number PIN to come back."
      : "Type your name and pick any 4-number PIN to start.");

  function pushDigit(d: string) {
    if (busy) return;
    setError('');
    setActiveField('pin');
    if (pin.length < 4) setPin((p) => p + d);
  }

  function popDigit() {
    if (busy) return;
    setError('');
    setActiveField('pin');
    setPin((p) => p.slice(0, -1));
  }

  function pickSavedCard(card: SavedProfileCard) {
    setSelectedCard(card);
    setUsername(card.name);
    setPin('');
    setError('');
    setTypoMatch(null);
    setActiveField('pin');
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
        setError(detail || 'Oops, something went wrong. Try again.');
        return;
      }

      // Save non-sensitive profile card ONLY (never saves PINs or tokens)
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

      setSuccessJump(true);
      setBusy(false);
      if (mode === 'new') {
        try {
          localStorage.setItem('hilodude_starter_buddy', starterBuddyId);
        } catch {
          // ignore storage errors
        }
      }
      await new Promise((r) => window.setTimeout(r, 420));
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

      if (typedErr?.status === 429 || typedErr?.code === 'TOO_MANY_ATTEMPTS') {
        setError(msg || 'Too many wrong tries. Please wait 15 minutes and try again.');
        setPin('');
        setWrongPinShake(true);
        window.setTimeout(() => setWrongPinShake(false), 620);
      } else if (isWrongPin) {
        setError('Wrong PIN. Try again.');
        setPin('');
        setWrongPinShake(true);
        window.setTimeout(() => setWrongPinShake(false), 620);
      } else if (stage) {
        setError(msg || 'Oops! The server had a hiccup. Please try again.');
      } else if (isNetwork) {
        setError('No internet right now. Check Wi-Fi and try again.');
      } else {
        setError(msg || 'Oops, something went wrong. Try again.');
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
      setError(mode === 'saved' ? 'Tap your name first.' : 'Type your name first.');
      return;
    }
    if (pin.length !== 4) {
      setError('Tap 4 numbers for your PIN.');
      setActiveField('pin');
      return;
    }

    // Typo Guard for new student registration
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
      setAdminErr((err as Error)?.message || 'Wrong passcode. Try again.');
    } finally {
      setAdminBusy(false);
    }
  }

  return (
    <div className="relative min-h-[100dvh] flex flex-col justify-between overflow-x-hidden">
      {/* Smooth 1.5s Day / Night Sky Backdrop (zero external images) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Day sky gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-sky-300 via-sky-100 to-amber-50 opacity-100 dark:opacity-0 transition-opacity duration-[1500ms] ease-in-out" />
        {/* Night sky gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#070B1E] via-[#0F1738] to-[#1D2554] opacity-0 dark:opacity-100 transition-opacity duration-[1500ms] ease-in-out" />

        {/* Twinkling Night Stars */}
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 top-0 w-full h-[65%] opacity-0 dark:opacity-100 transition-opacity duration-[1500ms] ease-in-out">
          <circle cx="95" cy="70" r="2.2" fill="#FEF9C3" className="daynight-star" />
          <circle cx="210" cy="140" r="1.6" fill="#E0E7FF" className="daynight-star-delay" />
          <circle cx="340" cy="58" r="2.0" fill="#FFFFFF" className="daynight-star" />
          <circle cx="480" cy="122" r="1.5" fill="#FEF08A" className="daynight-star-delay" />
          <circle cx="620" cy="48" r="2.4" fill="#FFFFFF" className="daynight-star" />
          <circle cx="760" cy="95" r="1.8" fill="#E0E7FF" className="daynight-star-delay" />
          <circle cx="890" cy="64" r="2.1" fill="#FEF9C3" className="daynight-star" />
          <circle cx="1015" cy="150" r="1.7" fill="#FFFFFF" className="daynight-star-delay" />
          <circle cx="1120" cy="82" r="2.0" fill="#FEF08A" className="daynight-star" />
          <circle cx="155" cy="210" r="1.4" fill="#E0E7FF" className="daynight-star" />
          <circle cx="545" cy="195" r="1.6" fill="#FFFFFF" className="daynight-star-delay" />
          <circle cx="945" cy="220" r="1.5" fill="#FEF9C3" className="daynight-star" />
        </svg>

        {/* Setting Sun */}
        <div className="absolute top-6 right-6 sm:top-10 sm:right-16 w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-amber-300 shadow-[0_0_55px_rgba(251,191,36,0.6)] opacity-100 translate-y-0 scale-100 dark:opacity-0 dark:translate-y-36 dark:scale-75 transition-all duration-[1500ms] ease-in-out" />
        {/* Rising Moon */}
        <div className="absolute top-6 right-6 sm:top-10 sm:right-16 w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-amber-50 shadow-[0_0_45px_rgba(224,231,255,0.45)] opacity-0 translate-y-36 scale-75 dark:opacity-100 dark:translate-y-0 dark:scale-100 transition-all duration-[1500ms] ease-in-out overflow-hidden">
          <div className="absolute -top-1 -right-2 w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-[#0D1533]" />
        </div>

        {/* Drifting Clouds */}
        <svg viewBox="0 0 220 70" className="cloud-drift absolute top-10 left-2 sm:left-16 w-32 sm:w-44 text-white/85 dark:text-slate-600/25 fill-current transition-colors duration-[1500ms] ease-in-out">
          <path d="M35 60h140a25 25 0 0 0 4-49.7A34 34 0 0 0 116 12a26 26 0 0 0-46 10A22 22 0 0 0 35 60Z" />
        </svg>
        <svg viewBox="0 0 220 70" className="cloud-drift-slow absolute top-28 right-8 sm:right-1/4 w-28 sm:w-40 text-white/75 dark:text-slate-600/20 fill-current transition-colors duration-[1500ms] ease-in-out">
          <path d="M35 60h140a25 25 0 0 0 4-49.7A34 34 0 0 0 116 12a26 26 0 0 0-46 10A22 22 0 0 0 35 60Z" />
        </svg>
        {/* Rolling Soft Hills */}
        <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute bottom-0 inset-x-0 w-full h-36 sm:h-48">
          <path d="M0 115 C260 40 520 175 840 95 C1120 25 1300 130 1440 85 L1440 220 L0 220 Z" className="fill-emerald-200/80 dark:fill-slate-800/80 transition-colors duration-[1500ms] ease-in-out" />
          <path d="M0 150 C340 80 680 205 1040 128 C1240 88 1360 155 1440 138 L1440 220 L0 220 Z" className="fill-teal-300/65 dark:fill-indigo-950/90 transition-colors duration-[1500ms] ease-in-out" />
        </svg>
      </div>

      {/* Sun / Moon Day-Night Toggle pinned cleanly at top-right */}
      <div className="relative z-20 flex justify-end px-4 pt-3 safe-pt">
        <DayNightToggle />
      </div>

      {/* Main Content — compact single-screen layout without scrolling */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-3 py-3 sm:px-6 sm:py-4">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center">
          {/* Interactive Buddy Stage */}
          <div className="lg:col-span-5 flex flex-col items-center text-center space-y-2">
            <HilodudeLogo size="sm" />
            <div className="relative flex flex-col items-center">
              <div className="mb-2 max-w-[260px] rounded-2xl bg-white dark:bg-slate-800 border-2 border-slate-900/15 dark:border-slate-700 px-4 py-2.5 shadow-md text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 leading-snug">
                {buddyCaption}
              </div>
              <Buddy3DGuide
                buddyId={mode === 'new' ? starterBuddyId : undefined}
                expression={buddyExpression}
                lookX={lookX}
                peekPin={showPin}
                errorShake={wrongPinShake}
                successJump={successJump}
                size="xl"
                label={
                  successJump
                    ? 'Buddy is jumping happily because you signed in'
                    : wrongPinShake
                      ? 'Buddy is shaking head gently for wrong PIN'
                      : buddyExpression === 'cover_eyes'
                        ? showPin
                          ? 'Buddy is peeking while your PIN is visible'
                          : 'Buddy is covering eyes while you enter your secret PIN'
                        : buddyExpression === 'watching'
                          ? 'Buddy is watching as you type your name'
                          : 'Buddy is waving hello'
                }
              />
            </div>
            <h1 className="hidden lg:block font-display font-extrabold text-3xl text-slate-900 dark:text-white leading-tight max-w-xs">
              Hello! Ready to speak English?
            </h1>
            <ReadAloudButton text={readAloudText} label="Listen" />
          </div>

          {/* Child-Friendly Login Card */}
          <div className="lg:col-span-7 w-full max-w-md mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm rounded-[26px] shadow-[0_18px_42px_rgba(15,23,42,0.14)] border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-3.5">
            {/* Two Big Clear Choices: "I'm new" and "I'm back" */}
            <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Choose how to sign in">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'new'}
                onClick={() => {
                  setMode('new');
                  setSelectedCard(null);
                  setError('');
                  setTypoMatch(null);
                  setBypassTypoGuard(false);
                  setActiveField('name');
                }}
                className={`min-h-[56px] flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border-2 text-sm sm:text-base font-extrabold transition-all active:scale-[0.98] ${
                  mode === 'new'
                    ? 'bg-indigo-600 border-indigo-700 text-white shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
                }`}
              >
                <UserPlus className="w-5 h-5 shrink-0" />
                <span>I&apos;m new</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'saved'}
                onClick={() => {
                  setMode('saved');
                  setError('');
                  setTypoMatch(null);
                  setBypassTypoGuard(false);
                  setActiveField('idle');
                }}
                className={`min-h-[56px] flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border-2 text-sm sm:text-base font-extrabold transition-all active:scale-[0.98] ${
                  mode === 'saved'
                    ? 'bg-indigo-600 border-indigo-700 text-white shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
                }`}
              >
                <UserCheck className="w-5 h-5 shrink-0" />
                <span>I&apos;m back</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'saved' ? (
                <div className="space-y-2.5">
                  {savedCards.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-600 p-4 space-y-3 text-center">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        Type your name to come back:
                      </p>
                      <input
                        id="saved-username"
                        type="text"
                        autoComplete="username"
                        disabled={busy}
                        placeholder="Your name"
                        value={username}
                        onFocus={() => setActiveField('name')}
                        onBlur={() => setActiveField(pin.length > 0 ? 'pin' : 'idle')}
                        onChange={(e) => {
                          setError('');
                          setUsername(e.target.value);
                          setActiveField('name');
                        }}
                        className="w-full min-h-[52px] px-4 py-3 rounded-2xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-lg font-bold placeholder:text-slate-400 focus:border-indigo-500 transition-colors"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {savedCards.map((card) => {
                        const active = selectedCard?.id === card.id;
                        return (
                          <div
                            key={card.id}
                            className={`rounded-2xl border-2 p-2.5 flex items-center justify-between gap-2 transition-all ${
                              active
                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 shadow-sm'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 hover:border-indigo-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => pickSavedCard(card)}
                              className="flex-1 min-h-[48px] text-left min-w-0 space-y-0.5 px-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">
                                  {card.name}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 font-mono-num shrink-0">
                                  <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                                  {card.streak}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 capitalize">
                                {card.level} · {card.xp} XP
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => forgetSavedCard(card.id)}
                              aria-label={`Remove ${card.name} from this device`}
                              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="username" className="block text-sm font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                      Your name
                    </label>
                    <input
                      id="username"
                      type="text"
                      autoComplete="username"
                      disabled={busy}
                      placeholder="Type your name"
                      value={username}
                      onFocus={() => setActiveField('name')}
                      onBlur={() => setActiveField(pin.length > 0 ? 'pin' : 'idle')}
                      onChange={(e) => {
                        setError('');
                        setTypoMatch(null);
                        setBypassTypoGuard(false);
                        setActiveField('name');
                        setUsername(e.target.value);
                      }}
                      className="w-full min-h-[54px] px-4 py-3 rounded-2xl border-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-lg font-bold placeholder:text-slate-400 focus:border-indigo-500 transition-colors"
                    />
                  </div>

                  {/* Compact horizontal swipe row for all 12 buddies */}
                  <div>
                    <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                      Pick your buddy (swipe →)
                    </span>
                    <div className="flex gap-1.5 overflow-x-auto snap-x snap-mandatory pb-1 -mx-0.5 px-0.5">
                      {BUDDY_LIST.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setStarterBuddyId(b.id)}
                          className={`snap-start shrink-0 px-3 py-1.5 min-h-[40px] rounded-xl text-xs font-bold border-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                            starterBuddyId === b.id
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-300'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: b.primaryColor }}
                          />
                          <span>{b.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Typo Guard Alert */}
              {typoMatch && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/55 border-2 border-amber-400 dark:border-amber-700 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-sm font-bold text-amber-950 dark:text-amber-100 leading-snug">
                      Is <strong>{typoMatch.name}</strong> already you?
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('saved');
                        pickSavedCard(typoMatch);
                      }}
                      className="min-h-[48px] py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold"
                    >
                      Yes, I&apos;m back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTypoMatch(null);
                        setBypassTypoGuard(true);
                        void executeLogin(username.trim());
                      }}
                      className="min-h-[48px] py-2 px-3 rounded-xl border border-amber-500 text-amber-900 dark:text-amber-200 text-sm font-extrabold hover:bg-amber-100 dark:hover:bg-amber-900/40"
                    >
                      No, make new
                    </button>
                  </div>
                </div>
              )}

              {/* 4-Digit Secret PIN Pad (any 4 digits allowed; never saved on device) */}
              <div
                onPointerDown={() => setActiveField('pin')}
                onFocus={() => setActiveField('pin')}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    Secret 4-number PIN
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPin((v) => !v);
                      setActiveField('pin');
                    }}
                    aria-pressed={showPin}
                    aria-label={showPin ? 'Hide PIN numbers' : 'Show PIN numbers'}
                    className="min-h-[38px] px-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 inline-flex items-center gap-1.5 transition-colors"
                  >
                    {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPin ? 'Hide PIN' : 'Show PIN'}</span>
                  </button>
                </div>

                <div className="flex justify-center gap-3 mb-3" aria-label={`${pin.length} of 4 digits entered`}>
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all ${
                        pin.length > i
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                          : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/60'
                      }`}
                    >
                      {pin.length > i && (
                        showPin ? (
                          <span className="text-xl font-extrabold font-mono-num text-indigo-700 dark:text-indigo-200">
                            {pin[i]}
                          </span>
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                        )
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      disabled={busy}
                      onClick={() => pushDigit(digit)}
                      className="min-h-[46px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 active:scale-95 text-xl font-extrabold font-mono-num text-slate-900 dark:text-slate-100 transition-all"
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
                      setActiveField('pin');
                    }}
                    className="min-h-[46px] rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => pushDigit('0')}
                    className="min-h-[46px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 active:scale-95 text-xl font-extrabold font-mono-num text-slate-900 dark:text-slate-100 transition-all"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={popDigit}
                    aria-label="Delete last number"
                    className="min-h-[46px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-center text-sm font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl py-3 px-4"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full min-h-[58px] py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white text-lg font-extrabold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98] inline-flex items-center justify-center gap-2"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Opening...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'saved' ? 'Go in' : 'Start learning'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Preserved Public SEO Guides + Admin Entry */}
      <footer className="relative z-10 text-center pt-4 pb-5 px-4 space-y-2.5 safe-pb">
        <nav aria-label="Public guides" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-bold text-slate-700 dark:text-blue-100/80">
          <a href="/about/" className="hover:underline">About</a>
          <a href="/real-life-talk/" className="hover:underline">Real-Life Talk</a>
          <a href="/interview-practice/" className="hover:underline">Interviews</a>
          <a href="/learn-english-through-tamil/" className="hover:underline">English via Tamil</a>
          <a href="/vocabulary-and-games/" className="hover:underline">Vocabulary &amp; Games</a>
          <a href="/privacy/" className="hover:underline">Privacy</a>
          <a href="/terms/" className="hover:underline">Terms</a>
        </nav>
        <p className="text-[11px] font-semibold text-slate-600 dark:text-blue-100/75">
          18+ adults only ·{' '}
          <a href="/privacy/" className="underline">Privacy Policy</a> ·{' '}
          <a href="/terms/" className="underline">Terms of Use</a>
        </p>
        <div>
          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="min-h-[44px] px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-blue-100/80 hover:underline"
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
              <button
                type="button"
                onClick={() => setAdminOpen(false)}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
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
                className="w-full min-h-[50px] px-4 py-3 rounded-[8px] border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-semibold"
              />
              {adminErr && (
                <p role="alert" className="text-sm font-bold text-rose-600 dark:text-rose-400">
                  {adminErr}
                </p>
              )}
              <button
                type="submit"
                disabled={adminBusy || !passcode}
                className="w-full min-h-[52px] py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-extrabold inline-flex items-center justify-center gap-2"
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
