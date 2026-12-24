import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { BuddyId, InstituteGoal, StudentLevel } from '@/src/types';
import { BUDDIES, INSTITUTE_GOALS, LEVEL_META } from '@/src/constants/config';
import { BuddyCarousel } from '@/src/components/Avatar/BuddyCarousel';
import { ReadAloudButton } from '@/src/components/Common/ReadAloudButton';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';

export function OnboardingPage() {
  const { user, settings, setUser, setRoute, pushToast } = useAppStore();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [level, setLevel] = useState<StudentLevel>(user?.level || 'college');
  const [goal, setGoal] = useState<InstituteGoal>(user?.goal || 'IIT');
  const [buddyId, setBuddyId] = useState<BuddyId>(() => {
    try {
      const saved = localStorage.getItem('hilodude_starter_buddy') as BuddyId | null;
      if (saved && saved in BUDDIES) return saved;
    } catch {
      // ignore storage errors
    }
    return user?.buddyId || 'balu';
  });
  const [saving, setSaving] = useState(false);

  const selectedBuddy = BUDDIES[buddyId] || BUDDIES.balu;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  function handleSelectLevel(lv: StudentLevel) {
    setLevel(lv);
    setStep(2);
    void DataService.updateProfile({ level: lv })
      .then((res) => {
        if (res.user) setUser(res.user);
      })
      .catch(() => {});
  }

  function handleSelectGoal(g: InstituteGoal) {
    setGoal(g);
    setStep(3);
    void DataService.updateProfile({ level, goal: g })
      .then((res) => {
        if (res.user) setUser(res.user);
      })
      .catch(() => {});
  }

  async function finishOnboarding(chosenBuddyId: BuddyId) {
    setSaving(true);
    try {
      const res = await DataService.updateProfile({
        level,
        goal,
        buddyId: chosenBuddyId,
        onboardingDone: true,
      });
      setUser(res.user);
      pushToast(`You and ${selectedBuddy.name} are ready!`, 'success');
      setRoute('home');
    } catch {
      pushToast('Could not save your setup. Please try again.', 'warning');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#EEF2FF] via-[#F8FAFC] to-[#FEF3C7]/40 dark:from-[#0B1120] dark:via-[#0F172A] dark:to-[#111827] px-4 py-8">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[32px] shadow-2xl border border-slate-200/80 dark:border-slate-800 p-7 sm:p-10">
        {/* Clean 3-step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-2 rounded-full transition-all duration-300 ${
                step === n ? 'w-10 bg-indigo-600' : step > n ? 'w-5 bg-indigo-300' : 'w-5 bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-6 text-center">
            <div>
              <h1 className="font-display font-bold text-3xl mb-2">
                Hi {user?.displayName || 'friend'}! Pick your level
              </h1>
              <p className="text-slate-500 dark:text-slate-400">
                We match questions and quizzes to your level.
              </p>
              <div className="mt-3 flex justify-center">
                <ReadAloudButton text={`Hi ${user?.displayName || 'friend'}! Pick your level.`} />
              </div>
            </div>
            <div className="grid gap-3.5 text-left">
              {(['junior', 'school', 'college'] as StudentLevel[]).map((lv) => {
                const m = LEVEL_META[lv];
                return (
                  <button
                    key={lv}
                    onClick={() => handleSelectLevel(lv)}
                    className={`p-5 rounded-2xl border-2 flex items-center justify-between transition-all hover:scale-[1.01] ${
                      level === lv
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    <div>
                      <span className="font-display font-bold text-xl block">{m.label}</span>
                      <span className="text-sm text-slate-600 dark:text-slate-400">{m.description}</span>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 ml-3">
                      {m.ages}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 text-center">
            <div>
              <h1 className="font-display font-bold text-3xl mb-2">What are you aiming for?</h1>
              <p className="text-slate-500 dark:text-slate-400">
                You can change this anytime in Profile.
              </p>
              <div className="mt-3 flex justify-center">
                <ReadAloudButton text="What are you aiming for? You can change this anytime in Profile." />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {INSTITUTE_GOALS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => handleSelectGoal(g.id)}
                  className={`p-4 rounded-2xl border-2 text-center transition-all hover:scale-[1.02] ${
                    goal === g.id
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50'
                      : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <span className="font-display font-bold text-lg block">{g.label}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{g.subtitle}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setStep(1)}
              className="min-h-[48px] px-6 rounded-2xl border border-slate-300 dark:border-slate-700 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Back
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 text-center">
            <div>
              <h1 className="font-display font-bold text-3xl mb-1.5">Choose your Practice Buddy</h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Tap the arrows to meet your friends.
              </p>
              <div className="mt-3 flex justify-center">
                <ReadAloudButton text="Choose your Practice Buddy. Tap the arrows to meet your friends." />
              </div>
            </div>

            <BuddyCarousel
              selectedId={buddyId}
              onSelect={setBuddyId}
              customBuddies={settings.customBuddies}
            />

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold"
              >
                Back
              </button>
              <button
                disabled={saving}
                onClick={() => void finishOnboarding(selectedBuddy.id)}
                className="flex-1 max-w-xs inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-lg font-bold shadow-lg shadow-indigo-500/25 transition-all active:scale-[0.98]"
              >
                <Sparkles className="w-5 h-5" />
                {saving ? 'Saving...' : 'Choose me!'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
