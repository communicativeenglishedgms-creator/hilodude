import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, Check, RotateCcw, Wrench } from 'lucide-react';
import {
  BREAK_AND_FIX_ITEMS,
  PLACE_CHALLENGES,
  PLACE_OPTIONS,
  POLITENESS_STEPS,
  TIME_SCENARIOS,
  WHO_DID_WHAT_PAIRS,
  type PolitenessLevel,
  type PrepositionKey,
  type TimeTense,
} from './livingEnglishData';
import {
  BreakAndFixScene,
  PlaceItScene,
  PolitenessScene,
  TimeSliderScene,
  WhoDidWhatScene,
} from './LivingEnglishScenes';
import { LearningExplanation } from './LivingEnglishControls';
import { useAppStore } from '@/src/store/useAppStore';

const TENSE_ORDER: TimeTense[] = ['past', 'now', 'future'];

/* ==================== 01. TIME SLIDER ==================== */
export function TimeSliderExperiment({ onInteract }: { onInteract: () => void }) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [step, setStep] = useState<number>(1);
  const [showCompare, setShowCompare] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const scenario = TIME_SCENARIOS[scenarioIdx];
  const tense = TENSE_ORDER[step];
  const active = scenario.states[tense];
  const fullSentence = `${active.sentenceBefore}${active.verb}${active.sentenceAfter}`;

  function commitStep(next: number) {
    const clamped = Math.max(0, Math.min(2, next));
    setStep(clamped);
    onInteract();
  }

  function stepFromClientX(clientX: number) {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    if (ratio < 0.33) commitStep(0);
    else if (ratio < 0.67) commitStep(1);
    else commitStep(2);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* Main interactive stage (7 cols desktop) */}
      <div className="lg:col-span-7 space-y-5">
        <TimeSliderScene tense={tense} scenarioId={scenario.id} reducedMotion={reducedMotion} />

        {/* Sentence display with animated verb highlight */}
        <p className="font-display font-bold text-2xl sm:text-3xl lg:text-[2.15rem] tracking-tight text-slate-900 dark:text-white leading-snug">
          {active.sentenceBefore}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={`${scenario.id}-${tense}`}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="inline-block text-blue-700 dark:text-blue-400 underline decoration-2 underline-offset-4"
            >
              {active.verb}
            </motion.span>
          </AnimatePresence>
          {active.sentenceAfter}
        </p>

        {/* Accessible draggable visual timeline */}
        <div className="space-y-2 pt-1">
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Time position"
            aria-valuemin={0}
            aria-valuemax={2}
            aria-valuenow={step}
            aria-valuetext={active.timeLabel}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              stepFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) stepFromClientX(e.clientX);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                commitStep(step + 1);
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                commitStep(step - 1);
              } else if (e.key === 'Home') {
                e.preventDefault();
                commitStep(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                commitStep(2);
              }
            }}
            className="relative h-12 flex items-center cursor-pointer touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 rounded-lg"
          >
            {/* Base track line */}
            <div className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-full relative">
              <div
                className="h-full bg-blue-700 dark:bg-blue-400 rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${step * 50}%` }}
              />
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full ${
                    i <= step ? 'bg-blue-700 dark:bg-blue-400' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                  style={{ left: `${i * 50}%` }}
                />
              ))}
              {/* Active thumb */}
              <motion.span
                animate={{ left: `${step * 50}%` }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white dark:bg-slate-900 border-[3px] border-blue-700 dark:border-blue-400 shadow-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 text-sm font-medium">
            {TENSE_ORDER.map((k, idx) => (
              <button
                key={k}
                type="button"
                onClick={() => commitStep(idx)}
                className={`min-h-[36px] cursor-pointer transition-colors ${
                  idx === 0 ? 'text-left' : idx === 2 ? 'text-right' : 'text-center'
                } ${
                  step === idx
                    ? 'text-blue-700 dark:text-blue-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {scenario.states[k].timeLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Supporting explanation & controls (5 cols desktop) */}
      <div className="lg:col-span-5 space-y-5">
        <div className="space-y-1">
          <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
            {active.formLabel}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Drag the timeline or press left and right arrow keys to compare tenses.
          </p>
        </div>

        <LearningExplanation
          summary={active.reason}
          detail={active.whenToUse}
          sentence={fullSentence}
          tamilText={active.tamil}
          primaryActionLabel="Try another example"
          onPrimaryAction={() => {
            setScenarioIdx((i) => (i + 1) % TIME_SCENARIOS.length);
            onInteract();
          }}
        />

        {/* Optional compact verb comparison */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            aria-expanded={showCompare}
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 underline underline-offset-4 cursor-pointer"
          >
            {showCompare ? 'Hide verb comparison' : 'Compare all three forms'}
          </button>

          {showCompare && (
            <div className="mt-3 grid grid-cols-3 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
              {TENSE_ORDER.map((k, idx) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => commitStep(idx)}
                  className={`p-3 text-left transition-colors cursor-pointer ${
                    step === idx ? 'bg-blue-50/70 dark:bg-blue-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <p className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                    {scenario.states[k].timeLabel}
                  </p>
                  <p className={`text-sm font-semibold mt-0.5 ${step === idx ? 'text-blue-700 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'}`}>
                    {scenario.states[k].verb}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 02. PLACE IT ==================== */
export function PlaceItExperiment({ onInteract }: { onInteract: () => void }) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [idx, setIdx] = useState(0);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeStatus, setChallengeStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const opt = PLACE_OPTIONS[idx];
  const challenge = PLACE_CHALLENGES[challengeIdx];

  function selectPos(nextIdx: number) {
    setIdx(nextIdx);
    onInteract();
    if (challengeOpen) {
      const picked: PrepositionKey = PLACE_OPTIONS[nextIdx].key;
      setChallengeStatus(picked === challenge.target ? 'correct' : 'wrong');
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      <div className="lg:col-span-7 space-y-5">
        <PlaceItScene preposition={opt.key} reducedMotion={reducedMotion} />

        <p className="font-display font-bold text-2xl sm:text-3xl lg:text-[2.15rem] tracking-tight text-slate-900 dark:text-white leading-snug">
          The cat is{' '}
          <span className="text-blue-700 dark:text-blue-400 underline decoration-2 underline-offset-4">
            {opt.label}
          </span>{' '}
          the box.
        </p>

        {/* Accessible segmented preposition control */}
        <div
          role="radiogroup"
          aria-label="Choose where the cat goes"
          className="grid grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl p-1 bg-white dark:bg-slate-900 gap-1"
        >
          {PLACE_OPTIONS.map((item, i) => {
            const active = i === idx;
            return (
              <button
                key={item.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => selectPos(i)}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="space-y-1">
          <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
            Example in daily life
          </p>
          <p className="text-base text-slate-900 dark:text-slate-100 font-medium">
            “{opt.extraExample}”
          </p>
        </div>

        <LearningExplanation
          summary={opt.reason}
          sentence={opt.sentence}
          tamilText={opt.tamil}
          primaryActionLabel="Try next spot"
          onPrimaryAction={() => selectPos((idx + 1) % PLACE_OPTIONS.length)}
        />

        {/* Optional mini-challenge: "Where should the cat go?" */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          {!challengeOpen ? (
            <button
              type="button"
              onClick={() => {
                setChallengeOpen(true);
                setChallengeStatus('idle');
              }}
              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 underline underline-offset-4 cursor-pointer"
            >
              Try optional check: Where should the cat go?
            </button>
          ) : (
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-mono-num font-semibold text-blue-700 dark:text-blue-400">
                  Where should the cat go?
                </p>
                <button
                  type="button"
                  onClick={() => setChallengeOpen(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <p className="text-sm text-slate-900 dark:text-slate-100">{challenge.prompt}</p>
              {challengeStatus === 'correct' && (
                <div className="flex items-center justify-between gap-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" />
                    Correct: “{challenge.target}” matches the position.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setChallengeIdx((i) => (i + 1) % PLACE_CHALLENGES.length);
                      setChallengeStatus('idle');
                    }}
                    className="text-xs underline underline-offset-4 cursor-pointer shrink-0"
                  >
                    Next prompt
                  </button>
                </div>
              )}
              {challengeStatus === 'wrong' && (
                <p className="text-sm text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 shrink-0" />
                  <span>Not quite. {challenge.hint}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 03. WHO DID WHAT ==================== */
export function WhoDidWhatExperiment({ onInteract }: { onInteract: () => void }) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [pairIdx, setPairIdx] = useState(0);
  const [swapped, setSwapped] = useState(false);

  const pair = WHO_DID_WHAT_PAIRS[pairIdx];
  const sentence = swapped ? pair.flippedSentence : pair.normalSentence;
  const subjectText = swapped ? pair.actorB.subjectPhrase : pair.actorA.subjectPhrase;
  const objectText = swapped ? pair.actorA.objectPhrase : pair.actorB.objectPhrase;
  const reason = swapped ? pair.reasonFlipped : pair.reasonNormal;
  const tamil = swapped ? pair.tamilFlipped : pair.tamilNormal;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      <div className="lg:col-span-7 space-y-5">
        <WhoDidWhatScene pair={pair} swapped={swapped} reducedMotion={reducedMotion} />

        {/* Live annotated sentence */}
        <p className="font-display font-bold text-2xl sm:text-3xl lg:text-[2.15rem] tracking-tight text-slate-900 dark:text-white leading-snug">
          <motion.span
            key={`subj-${pair.id}-${swapped}`}
            initial={reducedMotion ? false : { opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="inline-block text-blue-700 dark:text-blue-400"
          >
            {subjectText}
          </motion.span>{' '}
          {pair.verb} {pair.objectNoun ? `${pair.objectNoun} ` : ''}
          <motion.span
            key={`obj-${pair.id}-${swapped}`}
            initial={reducedMotion ? false : { opacity: 0, x: 6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="inline-block underline decoration-slate-400 decoration-2 underline-offset-4"
          >
            {objectText}
          </motion.span>
          .
        </p>

        {/* Explicit role strip */}
        <div className="grid grid-cols-3 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-sm">
          <div>
            <p className="font-mono-num text-[11px] text-blue-700 dark:text-blue-400 font-semibold">Subject</p>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{subjectText}</p>
          </div>
          <div>
            <p className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Action</p>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{pair.verb}</p>
          </div>
          <div>
            <p className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
              {pair.objectNoun ? 'Recipient' : 'Object'}
            </p>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{objectText}</p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose pair">
          {WHO_DID_WHAT_PAIRS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={pairIdx === i}
              onClick={() => {
                setPairIdx(i);
                setSwapped(false);
                onInteract();
              }}
              className={`min-h-[40px] px-3.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                pairIdx === i
                  ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSwapped((s) => !s);
            onInteract();
          }}
          className="min-h-[44px] px-5 rounded-lg border border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" />
          <span>Swap subject and {pair.objectNoun ? 'recipient' : 'object'}</span>
        </button>

        <LearningExplanation
          summary={reason}
          detail="Sentences keep natural capitalization and articles when the roles switch."
          sentence={sentence}
          tamilText={tamil}
          primaryActionLabel="Try another pair"
          onPrimaryAction={() => {
            setPairIdx((i) => (i + 1) % WHO_DID_WHAT_PAIRS.length);
            setSwapped(false);
            onInteract();
          }}
        />
      </div>
    </div>
  );
}

/* ==================== 04. POLITENESS DIAL ==================== */
export function PolitenessDialExperiment({ onInteract }: { onInteract: () => void }) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [level, setLevel] = useState<PolitenessLevel>(0);
  const step = POLITENESS_STEPS[level];

  function commitLevel(next: PolitenessLevel) {
    setLevel(next);
    onInteract();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      <div className="lg:col-span-7 space-y-5">
        <PolitenessScene level={level} reducedMotion={reducedMotion} />

        <div className="space-y-2">
          <p className="font-display font-bold text-2xl sm:text-3xl lg:text-[2.15rem] tracking-tight text-slate-900 dark:text-white leading-snug">
            “{step.sentence}”
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">Listener reply: </span>
            {step.listenerReply}
            <span className="text-slate-400 dark:text-slate-500"> · {step.reactionTitle}</span>
          </p>
        </div>

        {/* 4-level tone dial */}
        <div className="space-y-2.5 pt-1">
          <label htmlFor="le-politeness-dial" className="flex items-center justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400">
            <span>Direct</span>
            <span className="text-blue-700 dark:text-blue-400 font-semibold">
              0{level + 1} · {step.toneLabel}
            </span>
            <span>Formal</span>
          </label>
          <input
            id="le-politeness-dial"
            type="range"
            min={0}
            max={3}
            step={1}
            value={level}
            onChange={(e) => commitLevel(Number(e.target.value) as PolitenessLevel)}
            aria-valuetext={`${step.toneLabel}: ${step.sentence}`}
            className="w-full h-2 accent-blue-700 dark:accent-blue-400 cursor-pointer"
          />
          <div className="grid grid-cols-4 gap-1.5">
            {POLITENESS_STEPS.map((st) => (
              <button
                key={st.level}
                type="button"
                onClick={() => commitLevel(st.level)}
                className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  level === st.level
                    ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                }`}
              >
                {st.toneLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="space-y-1">
          <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
            Best used with
          </p>
          <p className="text-base font-medium text-slate-900 dark:text-slate-100">
            {step.bestWith}
          </p>
        </div>

        <LearningExplanation
          summary={step.context}
          detail={step.reactionNote}
          sentence={step.sentence}
          tamilText={step.tamil}
          primaryActionLabel="Try next tone"
          onPrimaryAction={() => commitLevel(((level + 1) % 4) as PolitenessLevel)}
        />
      </div>
    </div>
  );
}

/* ==================== 05. BREAK AND FIX ==================== */
export function BreakAndFixExperiment({ onInteract }: { onInteract: () => void }) {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const item = BREAK_AND_FIX_ITEMS[idx];
  const fixed = selected === item.correctWord;
  const activeWord = fixed ? item.correctWord : selected || item.wrongWord;
  const fullSentence = [...item.beforeWords, fixed ? item.correctWord : item.wrongWord, ...item.afterWords]
    .join(' ')
    .replace(/\s+\./g, '.');

  function pick(word: string) {
    setSelected(word);
    onInteract();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      <div className="lg:col-span-7 space-y-5">
        <BreakAndFixScene item={item} fixed={fixed} reducedMotion={reducedMotion} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-display font-bold text-2xl sm:text-3xl lg:text-[2.15rem] tracking-tight text-slate-900 dark:text-white leading-snug">
            {item.beforeWords.join(' ')}{' '}
            <span
              className={`underline decoration-2 underline-offset-4 ${
                fixed
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {activeWord}
            </span>{' '}
            {item.afterWords.join(' ').replace(/\s+\./g, '.')}
          </p>

          {fixed && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              Reset
            </button>
          )}
        </div>

        {/* Word choice buttons */}
        <div className="flex flex-wrap gap-2.5" role="group" aria-label="Choose the correct word">
          {item.choices.map((word) => {
            const isCorrectPick = fixed && word === item.correctWord;
            const isWrongPick = selected === word && word !== item.correctWord;
            return (
              <button
                key={word}
                type="button"
                onClick={() => pick(word)}
                className={`min-h-[46px] px-6 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  isCorrectPick
                    ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                    : isWrongPick
                      ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:border-blue-600'
                }`}
              >
                {isCorrectPick && <Check className="w-4 h-4 shrink-0" />}
                {isWrongPick && <Wrench className="w-4 h-4 shrink-0" />}
                <span>{word}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="space-y-1">
          <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
            {item.category} · Sentence {String(idx + 1).padStart(2, '0')} of {String(BREAK_AND_FIX_ITEMS.length).padStart(2, '0')}
          </p>
          <div className="min-h-[2.75rem]">
            {fixed ? (
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Correct. {item.reason}</span>
              </p>
            ) : selected ? (
              <p className="text-sm font-medium text-rose-800 dark:text-rose-300 flex items-start gap-2">
                <Wrench className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{item.wrongFeedback[selected] || item.reason}</span>
              </p>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Select one word to repair the highlighted mistake.
              </p>
            )}
          </div>
        </div>

        <LearningExplanation
          summary={fixed ? 'The sentence now matches standard everyday English.' : 'Look closely at the highlighted word and test your fix.'}
          sentence={fullSentence}
          tamilText={item.tamil}
          primaryActionLabel="Next sentence"
          onPrimaryAction={() => {
            setIdx((i) => (i + 1) % BREAK_AND_FIX_ITEMS.length);
            setSelected(null);
            onInteract();
          }}
        />
      </div>
    </div>
  );
}
