import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, FileText, SkipForward, Sparkles } from 'lucide-react';
import type { InterviewTrack, JudgeId } from '@/src/types';
import { JUDGES } from '@/src/constants/config';
import { SpeechService } from '@/src/services/SpeechService';
import { KokoroTtsService } from '@/src/services/KokoroTtsService';

export interface CandidateResume {
  firstName: string;
  classOrGoal: string;
  strengthOne: string;
  strengthTwo: string;
  hobby: string;
  proudMoment: string;
  dream: string;
}

export function sanitizeResumeField(raw: string, maxLen = 80): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Builds a concise plain-text summary using ONLY non-empty fields the learner entered.
 * Never includes phone, address, or birth date.
 */
export function buildResumeSummary(resume: CandidateResume | null): string {
  if (!resume) return '';
  const parts: string[] = [];
  const fn = sanitizeResumeField(resume.firstName, 32);
  const role = sanitizeResumeField(resume.classOrGoal, 60);
  const strengths = [sanitizeResumeField(resume.strengthOne, 40), sanitizeResumeField(resume.strengthTwo, 40)].filter(Boolean);
  const hobby = sanitizeResumeField(resume.hobby, 50);
  const proud = sanitizeResumeField(resume.proudMoment, 80);
  const dream = sanitizeResumeField(resume.dream, 80);

  if (fn) parts.push(`Name: ${fn}`);
  if (role) parts.push(`Class/Goal: ${role}`);
  if (strengths.length > 0) parts.push(`Strengths: ${strengths.join(', ')}`);
  if (hobby) parts.push(`Hobby: ${hobby}`);
  if (proud) parts.push(`Proud moment: ${proud}`);
  if (dream) parts.push(`Dream: ${dream}`);
  return parts.join(' | ');
}

/**
 * Generates grounded interview questions referencing ONLY facts from the learner's resume.
 * Never invents details or adds fake praise.
 */
export function buildResumeQuestions(resume: CandidateResume | null): string[] {
  if (!resume) return [];
  const qs: string[] = [];
  const role = sanitizeResumeField(resume.classOrGoal, 60);
  const s1 = sanitizeResumeField(resume.strengthOne, 40);
  const s2 = sanitizeResumeField(resume.strengthTwo, 40);
  const hobby = sanitizeResumeField(resume.hobby, 50);
  const proud = sanitizeResumeField(resume.proudMoment, 80);
  const dream = sanitizeResumeField(resume.dream, 80);

  if (role) {
    qs.push(`I see on your sheet you wrote "${role}". What do you enjoy most about it so far?`);
  }
  if (s1 && s2) {
    qs.push(`You listed "${s1}" and "${s2}" as your strengths. Can you tell me about a time you used ${s1}?`);
  } else if (s1 || s2) {
    const one = s1 || s2;
    qs.push(`You listed "${one}" as a strength. Can you share an example of when it helped you?`);
  }
  if (hobby) {
    qs.push(`You wrote that your hobby is "${hobby}". How did you first get started with it?`);
  }
  if (proud) {
    qs.push(`On your sheet you mentioned feeling proud of "${proud}". What was the hardest part of that moment?`);
  }
  if (dream) {
    qs.push(`You wrote that your dream is "${dream}". What is one small step you can take next?`);
  }
  return qs;
}

/**
 * Plain, warm opening greeting strictly using resume data (no fake praise).
 */
export function buildResumeOpeningGreeting(
  resume: CandidateResume | null,
  fallbackName: string,
  hour = new Date().getHours()
): string {
  const salutation = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = sanitizeResumeField(resume?.firstName || '', 32) || sanitizeResumeField(fallbackName.split(' ')[0] || '', 32) || 'there';
  const role = sanitizeResumeField(resume?.classOrGoal || '', 60);
  const hobby = sanitizeResumeField(resume?.hobby || '', 50);

  if (role && hobby) {
    return `${salutation}, ${name}. Thank you for sharing your sheet. I read about ${role} and your interest in ${hobby}. Please have a seat, and let us begin.`;
  }
  if (role) {
    return `${salutation}, ${name}. Thank you for sharing your sheet. I noted ${role}. Please have a seat, and let us begin.`;
  }
  if (hobby) {
    return `${salutation}, ${name}. Thank you for sharing your sheet. I saw that you enjoy ${hobby}. Please have a seat, and let us begin.`;
  }
  return `${salutation}, ${name}. Please have a seat. Take your time and let us begin.`;
}

interface ResumeIntroProps {
  defaultFirstName: string;
  track: InterviewTrack;
  judgeId: JudgeId;
  reducedMotion?: boolean;
  onComplete: (resume: CandidateResume | null) => void;
}

const STRENGTH_CHIPS = ['Listening', 'Kindness', 'Teamwork', 'Patience', 'Curiosity', 'Hard work', 'Creativity', 'Honesty'];
const HOBBY_CHIPS = ['Drawing', 'Reading', 'Cricket', 'Music', 'Cooking', 'Chess', 'Cycling', 'Gardening'];

function getClassOrGoalPrompt(track: InterviewTrack): { question: string; placeholder: string } {
  switch (track) {
    case 'school':
      return { question: 'Which class are you in?', placeholder: 'For example: Class 6' };
    case 'college':
      return { question: 'Which course or college goal are you aiming for?', placeholder: 'For example: B.Sc Computer Science' };
    case 'job':
      return { question: 'What job are you hoping for?', placeholder: 'For example: Junior Designer' };
    default:
      return { question: 'What do you study or do right now?', placeholder: 'For example: High school student' };
  }
}

type StepId = 'name' | 'goal' | 'strengths' | 'hobby' | 'proud' | 'dream';
const STEP_ORDER: StepId[] = ['name', 'goal', 'strengths', 'hobby', 'proud', 'dream'];

export function ResumeIntro({
  defaultFirstName,
  track,
  judgeId,
  reducedMotion = false,
  onComplete,
}: ResumeIntroProps) {
  const judge = JUDGES[judgeId] || JUDGES.judge_female;
  const judgeFirstName = judge.name.split(' ')[0];

  const [mode, setMode] = useState<'form' | 'anim'>('form');
  const [stepIdx, setStepIdx] = useState(0);
  const [animStage, setAnimStage] = useState<'print' | 'handoff' | 'read' | 'greet'>('print');
  const doneRef = useRef(false);

  const [resume, setResume] = useState<CandidateResume>({
    firstName: sanitizeResumeField(defaultFirstName.split(' ')[0] || '', 32),
    classOrGoal: '',
    strengthOne: '',
    strengthTwo: '',
    hobby: '',
    proudMoment: '',
    dream: '',
  });

  const goalMeta = useMemo(() => getClassOrGoalPrompt(track), [track]);
  const currentStep = STEP_ORDER[stepIdx];

  const finishWith = (payload: CandidateResume | null) => {
    if (doneRef.current) return;
    doneRef.current = true;
    SpeechService.unlockAudio();
    SpeechService.stopSpeaking();
    if (judgeId === 'judge_female') {
      KokoroTtsService.unlockAudio();
      void KokoroTtsService.ensureLoaded();
    }
    onComplete(payload);
  };

  const normalizedResume: CandidateResume = {
    firstName: sanitizeResumeField(resume.firstName, 32) || sanitizeResumeField(defaultFirstName.split(' ')[0] || '', 32),
    classOrGoal: sanitizeResumeField(resume.classOrGoal, 60),
    strengthOne: sanitizeResumeField(resume.strengthOne, 40),
    strengthTwo: sanitizeResumeField(resume.strengthTwo, 40),
    hobby: sanitizeResumeField(resume.hobby, 50),
    proudMoment: sanitizeResumeField(resume.proudMoment, 80),
    dream: sanitizeResumeField(resume.dream, 80),
  };

  // Run the print -> handoff -> read -> greet desk animation
  useEffect(() => {
    if (mode !== 'anim') return;
    const greeting = buildResumeOpeningGreeting(normalizedResume, defaultFirstName);

    if (reducedMotion) {
      setAnimStage('greet');
      const t = window.setTimeout(() => finishWith(normalizedResume), 1800);
      return () => window.clearTimeout(t);
    }

    const t1 = window.setTimeout(() => setAnimStage('handoff'), 1100);
    const t2 = window.setTimeout(() => setAnimStage('read'), 2400);
    const t3 = window.setTimeout(() => {
      setAnimStage('greet');
      SpeechService.speak(greeting, {
        voiceProfileId: judgeId,
        pitch: judge.voicePitch,
        rate: judge.voiceRate || 1.0,
        preferFemale: judgeId === 'judge_female' || judgeId === 'judge_prof',
      });
    }, 3600);
    const t4 = window.setTimeout(() => finishWith(normalizedResume), 6800);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      SpeechService.stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, reducedMotion]);

  const handleChipStrength = (chip: string) => {
    setResume((prev) => {
      if (prev.strengthOne.toLowerCase() === chip.toLowerCase()) return { ...prev, strengthOne: '' };
      if (prev.strengthTwo.toLowerCase() === chip.toLowerCase()) return { ...prev, strengthTwo: '' };
      if (!prev.strengthOne.trim()) return { ...prev, strengthOne: chip };
      if (!prev.strengthTwo.trim()) return { ...prev, strengthTwo: chip };
      return { ...prev, strengthTwo: chip };
    });
  };

  const canAdvance = () => {
    if (currentStep === 'name') return resume.firstName.trim().length > 0;
    return true;
  };

  const handleNext = () => {
    if (stepIdx < STEP_ORDER.length - 1) {
      setStepIdx((i) => i + 1);
    } else {
      setAnimStage('print');
      setMode('anim');
    }
  };

  if (mode === 'anim') {
    const displayName = normalizedResume.firstName || 'Friend';
    const strengthsList = [normalizedResume.strengthOne, normalizedResume.strengthTwo].filter(Boolean);
    const stageCaption =
      animStage === 'print'
        ? 'Printing your mini resume into the folder...'
        : animStage === 'handoff'
          ? 'Passing your folder across the desk...'
          : animStage === 'read'
            ? `${judgeFirstName} is reading your sheet...`
            : `${judgeFirstName}: "${buildResumeOpeningGreeting(normalizedResume, defaultFirstName)}"`;

    return (
      <div
        className="fixed inset-0 z-50 bg-[#1F1712] text-amber-50 flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden select-none"
        role="dialog"
        aria-label="Handing over your resume"
      >
        <button
          type="button"
          onClick={() => finishWith(normalizedResume)}
          aria-label="Skip intro"
          className="absolute top-4 right-4 z-40 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black/55 hover:bg-black/75 border border-white/20 text-amber-100 text-xs sm:text-sm font-semibold cursor-pointer"
        >
          <span>Skip</span>
          <SkipForward className="w-4 h-4" />
        </button>

        {/* Illustrated desk handoff stage */}
        <div className="relative w-full max-w-2xl aspect-[16/10] rounded-3xl bg-gradient-to-b from-[#3B2A1F] via-[#2C1F17] to-[#1A120D] border border-amber-200/20 shadow-2xl overflow-hidden flex flex-col justify-between p-5 sm:p-8">
          {/* Interviewer side (top) */}
          <div className="flex flex-col items-center gap-2 z-10">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#3A2E25] border-2 border-amber-300/60 flex items-center justify-center text-2xl font-display font-bold text-amber-200 shadow-lg">
              {judgeFirstName.charAt(0).toUpperCase()}
            </div>
            <p className="text-sm font-display font-bold text-amber-100">{judgeFirstName}</p>
            <span className="text-[11px] text-amber-200/70">{judge.title}</span>
          </div>

          {/* Warm desk surface */}
          <div
            className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-b from-[#7B4F2E] to-[#4A2D18] border-t-4 border-[#9C6B43]"
            aria-hidden="true"
          />

          {/* Printing / sliding folder with resume card */}
          <div
            className="relative z-20 mx-auto w-[260px] sm:w-[300px]"
            style={{
              transform: reducedMotion
                ? 'translateY(-12px) scale(1)'
                : animStage === 'print'
                  ? 'translateY(38px) scale(0.95)'
                  : animStage === 'handoff'
                    ? 'translateY(-18px) scale(0.92)'
                    : animStage === 'read'
                      ? 'translateY(-42px) scale(0.98)'
                      : 'translateY(-36px) scale(1)',
              transition: reducedMotion ? 'none' : 'transform 950ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Kraft folder back */}
            <div className="rounded-xl bg-[#D2A368] border-2 border-[#8F6532] shadow-2xl p-2.5 sm:p-3">
              {/* Folder tab */}
              <div className="w-24 h-3.5 -mt-5 mb-1.5 rounded-t-lg bg-[#D2A368] border-t-2 border-x-2 border-[#8F6532] flex items-center justify-center">
                <span className="text-[8px] font-bold uppercase tracking-wider text-[#4A2D12]">Profile</span>
              </div>

              {/* Printed resume sheet */}
              <div
                className="rounded-lg bg-[#FFFDF7] text-slate-900 p-3 sm:p-3.5 shadow-inner border border-amber-900/15 space-y-1.5"
                style={{
                  opacity: animStage === 'print' && !reducedMotion ? 0.92 : 1,
                  transform: animStage === 'print' && !reducedMotion ? 'translateY(10px)' : 'translateY(0)',
                  transition: reducedMotion ? 'none' : 'transform 700ms ease, opacity 500ms ease',
                }}
              >
                <div className="flex items-center justify-between border-b border-amber-900/15 pb-1">
                  <span className="font-display font-bold text-sm sm:text-base">{displayName}</span>
                  <FileText className="w-3.5 h-3.5 text-amber-700" />
                </div>
                {normalizedResume.classOrGoal && (
                  <p className="text-[11px] text-slate-700">
                    <strong>Goal:</strong> {normalizedResume.classOrGoal}
                  </p>
                )}
                {strengthsList.length > 0 && (
                  <p className="text-[11px] text-slate-700">
                    <strong>Strengths:</strong> {strengthsList.join(', ')}
                  </p>
                )}
                {normalizedResume.hobby && (
                  <p className="text-[11px] text-slate-700">
                    <strong>Hobby:</strong> {normalizedResume.hobby}
                  </p>
                )}
                {normalizedResume.proudMoment && (
                  <p className="text-[11px] text-slate-700 line-clamp-1">
                    <strong>Proud of:</strong> {normalizedResume.proudMoment}
                  </p>
                )}
                {normalizedResume.dream && (
                  <p className="text-[11px] text-slate-700 line-clamp-1">
                    <strong>Dream:</strong> {normalizedResume.dream}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="h-3" aria-hidden="true" />
        </div>

        <p
          aria-live="polite"
          className="mt-5 max-w-xl text-center text-sm sm:text-base font-medium text-amber-100 leading-relaxed"
        >
          {stageCaption}
        </p>

        {animStage === 'greet' && (
          <button
            type="button"
            onClick={() => finishWith(normalizedResume)}
            className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Start Interview
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F9FC] dark:bg-[#0B101B] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-label="Build your quick resume"
    >
      {/* Top bar with progress dots and Skip */}
      <div className="w-full max-w-lg flex items-center justify-between mb-6">
        <div className="flex items-center gap-1.5" aria-label={`Step ${stepIdx + 1} of ${STEP_ORDER.length}`}>
          {STEP_ORDER.map((id, i) => (
            <span
              key={id}
              className={`h-2 rounded-full transition-all ${
                i === stepIdx
                  ? 'w-6 bg-indigo-600 dark:bg-indigo-400'
                  : i < stepIdx
                    ? 'w-2 bg-teal-500'
                    : 'w-2 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => finishWith(null)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span>Skip</span>
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Single focused question per screen */}
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 space-y-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Quick Sheet · {stepIdx + 1} of {STEP_ORDER.length}
        </p>

        {currentStep === 'name' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">What is your first name?</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">First name only — no phone, address, or birthday needed.</p>
            <input
              type="text"
              autoFocus
              maxLength={32}
              value={resume.firstName}
              onChange={(e) => setResume((p) => ({ ...p, firstName: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canAdvance()) handleNext();
              }}
              placeholder="Your first name"
              className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-lg font-medium focus:outline-none focus:border-indigo-500"
            />
          </div>
        )}

        {currentStep === 'goal' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">{goalMeta.question}</h2>
            <input
              type="text"
              autoFocus
              maxLength={60}
              value={resume.classOrGoal}
              onChange={(e) => setResume((p) => ({ ...p, classOrGoal: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNext();
              }}
              placeholder={goalMeta.placeholder}
              className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-lg font-medium focus:outline-none focus:border-indigo-500"
            />
          </div>
        )}

        {currentStep === 'strengths' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">Pick or type two strengths</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                maxLength={40}
                value={resume.strengthOne}
                onChange={(e) => setResume((p) => ({ ...p, strengthOne: e.target.value }))}
                placeholder="Strength 1"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-medium focus:outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                maxLength={40}
                value={resume.strengthTwo}
                onChange={(e) => setResume((p) => ({ ...p, strengthTwo: e.target.value }))}
                placeholder="Strength 2"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-medium focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {STRENGTH_CHIPS.map((chip) => {
                const picked =
                  resume.strengthOne.toLowerCase() === chip.toLowerCase() ||
                  resume.strengthTwo.toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChipStrength(chip)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      picked
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {currentStep === 'hobby' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">What is one hobby you enjoy?</h2>
            <input
              type="text"
              autoFocus
              maxLength={50}
              value={resume.hobby}
              onChange={(e) => setResume((p) => ({ ...p, hobby: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNext();
              }}
              placeholder="For example: Drawing or cricket"
              className="w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-lg font-medium focus:outline-none focus:border-indigo-500"
            />
            <div className="flex flex-wrap gap-2">
              {HOBBY_CHIPS.map((chip) => {
                const picked = resume.hobby.toLowerCase() === chip.toLowerCase();
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setResume((p) => ({ ...p, hobby: chip }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      picked
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {currentStep === 'proud' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">Share one moment you felt proud of</h2>
            <textarea
              rows={3}
              autoFocus
              maxLength={80}
              value={resume.proudMoment}
              onChange={(e) => setResume((p) => ({ ...p, proudMoment: e.target.value }))}
              placeholder="For example: Finishing my science project on time"
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-medium focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>
        )}

        {currentStep === 'dream' && (
          <div className="space-y-4">
            <h2 className="font-display font-bold text-2xl sm:text-3xl leading-tight">What is one dream for your future?</h2>
            <textarea
              rows={3}
              autoFocus
              maxLength={80}
              value={resume.dream}
              onChange={(e) => setResume((p) => ({ ...p, dream: e.target.value }))}
              placeholder="For example: Become a teacher or build helpful apps"
              className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-base font-medium focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <button
            type="button"
            disabled={!canAdvance()}
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-sm sm:text-base shadow-sm cursor-pointer"
          >
            <span>{stepIdx === STEP_ORDER.length - 1 ? 'Hand to ' + judgeFirstName : 'Next'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
