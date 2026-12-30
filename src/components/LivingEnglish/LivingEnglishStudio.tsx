import { useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Languages,
  RotateCcw,
  Volume2,
  Wrench,
} from 'lucide-react';
import {
  BREAK_AND_FIX_ITEMS,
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
import { SpeechService } from '@/src/services/SpeechService';
import { useAppStore } from '@/src/store/useAppStore';

const TENSE_ORDER: TimeTense[] = ['past', 'now', 'future'];

function ActionRow({
  sentence,
  tamilText,
  onTry,
  tryLabel = 'Try another',
}: {
  sentence: string;
  tamilText: string;
  onTry: () => void;
  tryLabel?: string;
}) {
  const [showTamil, setShowTamil] = useState(false);

  return (
    <div className="space-y-3 pt-1">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTry}
          className="min-h-[44px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          {tryLabel}
        </button>
        <button
          type="button"
          onClick={() => SpeechService.speak(sentence, { englishOnly: true, rate: 0.92 })}
          className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 dark:hover:border-blue-400 text-slate-900 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Volume2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          Say it aloud
        </button>
        <button
          type="button"
          onClick={() => setShowTamil((v) => !v)}
          aria-expanded={showTamil}
          className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
            showTamil
              ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:border-blue-400 text-blue-800 dark:text-blue-200'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-blue-600'
          }`}
        >
          <Languages className="w-4 h-4" />
          Tamil help
        </button>
      </div>

      {showTamil && (
        <p className="font-tamil text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-100 bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-900 rounded-xl px-4 py-3">
          {tamilText}
        </p>
      )}
    </div>
  );
}

/**
 * Full Living English Interactive Sentence Studio (5 playable rule-based labs, zero AI, zero quizzes).
 */
export default function LivingEnglishStudio() {
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  // 1. Time Slider
  const [timeScenarioIdx, setTimeScenarioIdx] = useState(0);
  const [timeStep, setTimeStep] = useState(1);
  const timeScenario = TIME_SCENARIOS[timeScenarioIdx];
  const timeKey = TENSE_ORDER[timeStep];
  const timeState = timeScenario.states[timeKey];
  const timeSentence = `${timeState.sentenceBefore}${timeState.verb}${timeState.sentenceAfter}`;

  // 2. Place It
  const [prepIdx, setPrepIdx] = useState(0);
  const prepOption = PLACE_OPTIONS[prepIdx];

  // 3. Who Did What
  const [pairIdx, setPairIdx] = useState(0);
  const [swapped, setSwapped] = useState(false);
  const pair = WHO_DID_WHAT_PAIRS[pairIdx];
  const whoSubject = swapped ? pair.actorB.articleName : pair.actorA.articleName;
  const whoObject = swapped ? pair.actorA.articleName.toLowerCase() : pair.actorB.articleName;
  const whoSentence = `${whoSubject} ${pair.verb} ${whoObject}.`;

  // 4. Politeness Dial
  const [politeness, setPoliteness] = useState<PolitenessLevel>(0);
  const politeStep = POLITENESS_STEPS[politeness];

  // 5. Break and Fix
  const [bfIdx, setBfIdx] = useState(0);
  const [bfFixed, setBfFixed] = useState(false);
  const [bfPickedWrong, setBfPickedWrong] = useState(false);
  const bfItem = BREAK_AND_FIX_ITEMS[bfIdx];
  const bfActiveWord = bfFixed ? bfItem.correctWord : bfItem.wrongWord;
  const bfSentence = [
    ...bfItem.beforeWords,
    bfActiveWord,
    ...bfItem.afterWords,
  ]
    .join(' ')
    .replace(/\s+\./g, '.');

  function handleSelectBfChoice(word: string) {
    if (word === bfItem.correctWord) {
      setBfFixed(true);
      setBfPickedWrong(false);
    } else {
      setBfPickedWrong(true);
      setBfFixed(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Studio intro */}
      <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <p className="text-xs font-mono-num font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
          Living English
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[2.75rem] tracking-tight leading-[1.1] text-slate-900 dark:text-white max-w-2xl">
          Move the words. Watch the scene change.
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          Five direct sentence experiments built with prepared rules and illustrations. Use your mouse, touch, or keyboard arrow keys on every control.
        </p>
      </header>

      {/* 1. TIME SLIDER */}
      <section
        id="lab-time-slider"
        aria-labelledby="time-slider-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start pb-12 border-b border-slate-200 dark:border-slate-800"
      >
        <div className="lg:col-span-5 space-y-4">
          <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">01</p>
          <h2 id="time-slider-heading" className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Time Slider
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Drag between past, now, and future. The verb and the scene shift together so you can see why tense changes.
          </p>

          <div className="space-y-2 pt-2">
            <label htmlFor="time-range" className="sr-only">
              Time position: past, now, or future
            </label>
            <input
              id="time-range"
              type="range"
              min={0}
              max={2}
              step={1}
              value={timeStep}
              onChange={(e) => setTimeStep(Number(e.target.value))}
              className="w-full h-2 accent-blue-700 dark:accent-blue-400 cursor-pointer"
            />
            <div className="grid grid-cols-3 gap-2">
              {TENSE_ORDER.map((k, idx) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTimeStep(idx)}
                  className={`min-h-[42px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                    timeStep === idx
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:border-blue-400 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {timeScenario.states[k].timeLabel}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 pt-1">
            <strong className="font-semibold text-slate-900 dark:text-white">Why it changes: </strong>
            {timeState.reason}
          </p>

          <ActionRow
            sentence={timeSentence}
            tamilText={timeState.tamil}
            tryLabel={timeScenarioIdx === 0 ? 'Try bus scene' : 'Try park scene'}
            onTry={() => setTimeScenarioIdx((i) => (i + 1) % TIME_SCENARIOS.length)}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <TimeSliderScene tense={timeKey} scenarioId={timeScenario.id} reducedMotion={reducedMotion} />
          <p className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            {timeState.sentenceBefore}
            <span className="text-blue-700 dark:text-blue-400 underline decoration-2 underline-offset-4">
              {timeState.verb}
            </span>
            {timeState.sentenceAfter}
          </p>
        </div>
      </section>

      {/* 2. PLACE IT */}
      <section
        id="lab-place-it"
        aria-labelledby="place-it-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start pb-12 border-b border-slate-200 dark:border-slate-800"
      >
        <div className="lg:col-span-7 space-y-4 order-2 lg:order-1">
          <PlaceItScene preposition={prepOption.key} reducedMotion={reducedMotion} />
          <p className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            The cat is{' '}
            <span className="text-blue-700 dark:text-blue-400 underline decoration-2 underline-offset-4">
              {prepOption.label}
            </span>{' '}
            the box.
          </p>
        </div>

        <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
          <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">02</p>
          <h2 id="place-it-heading" className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Place It
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Move the cat in, on, under, or behind the box. Notice how one short preposition tells the whole position.
          </p>

          <div
            role="radiogroup"
            aria-label="Choose cat position"
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 pt-2"
          >
            {PLACE_OPTIONS.map((opt, idx) => (
              <button
                key={opt.key}
                type="button"
                role="radio"
                aria-checked={prepIdx === idx}
                onClick={() => setPrepIdx(idx)}
                className={`min-h-[46px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  prepIdx === idx
                    ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:border-blue-400 text-blue-800 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 pt-1">
            {prepOption.reason}
          </p>

          <ActionRow
            sentence={prepOption.sentence}
            tamilText={prepOption.tamil}
            tryLabel="Try next spot"
            onTry={() => setPrepIdx((i) => (i + 1) % PLACE_OPTIONS.length)}
          />
        </div>
      </section>

      {/* 3. WHO DID WHAT */}
      <section
        id="lab-who-did-what"
        aria-labelledby="who-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start pb-12 border-b border-slate-200 dark:border-slate-800"
      >
        <div className="lg:col-span-5 space-y-4">
          <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">03</p>
          <h2 id="who-heading" className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Who Did What
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Swap the subject and object. English depends on word order, so moving two names flips the whole story.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {WHO_DID_WHAT_PAIRS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPairIdx(idx);
                  setSwapped(false);
                }}
                className={`min-h-[42px] px-3.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  pairIdx === idx
                    ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:border-blue-400 text-blue-800 dark:text-blue-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSwapped((s) => !s)}
            className="min-h-[46px] px-5 rounded-xl border border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Swap subject & object
          </button>

          <p className="text-sm text-slate-700 dark:text-slate-200">
            {swapped ? pair.reasonFlipped : pair.reasonNormal}
          </p>

          <ActionRow
            sentence={whoSentence}
            tamilText={pair.tamil}
            tryLabel="Try another pair"
            onTry={() => {
              setPairIdx((i) => (i + 1) % WHO_DID_WHAT_PAIRS.length);
              setSwapped(false);
            }}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <WhoDidWhatScene pair={pair} swapped={swapped} reducedMotion={reducedMotion} />
          <p className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
            <span className="text-blue-700 dark:text-blue-400">{whoSubject}</span>{' '}
            {pair.verb}{' '}
            <span className="underline decoration-slate-400 decoration-2 underline-offset-4">
              {whoObject}
            </span>
            .
          </p>
        </div>
      </section>

      {/* 4. POLITENESS DIAL */}
      <section
        id="lab-politeness"
        aria-labelledby="politeness-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start pb-12 border-b border-slate-200 dark:border-slate-800"
      >
        <div className="lg:col-span-7 space-y-4 order-2 lg:order-1">
          <PolitenessScene level={politeness} reducedMotion={reducedMotion} />
          <div className="space-y-1">
            <p className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
              “{politeStep.sentence}”
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white font-semibold">{politeStep.reactionTitle}:</strong>{' '}
              {politeStep.reactionNote}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
          <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">04</p>
          <h2 id="politeness-heading" className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Politeness Dial
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Same request, four tones. Slide from a blunt order to a formal question and watch how the listener responds.
          </p>

          <div className="space-y-2 pt-2">
            <label htmlFor="politeness-range" className="flex justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400">
              <span>Direct</span>
              <span className="text-blue-700 dark:text-blue-400 font-semibold">{politeStep.toneLabel}</span>
              <span>Formal</span>
            </label>
            <input
              id="politeness-range"
              type="range"
              min={0}
              max={3}
              step={1}
              value={politeness}
              onChange={(e) => setPoliteness(Number(e.target.value) as PolitenessLevel)}
              className="w-full h-2 accent-blue-700 dark:accent-blue-400 cursor-pointer"
            />
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200">
            {politeStep.context}
          </p>

          <ActionRow
            sentence={politeStep.sentence}
            tamilText={politeStep.tamil}
            tryLabel="Try next tone"
            onTry={() => setPoliteness((p) => ((p + 1) % 4) as PolitenessLevel)}
          />
        </div>
      </section>

      {/* 5. BREAK AND FIX */}
      <section
        id="lab-break-fix"
        aria-labelledby="break-fix-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start"
      >
        <div className="lg:col-span-5 space-y-4">
          <p className="font-mono-num text-xs font-semibold text-blue-700 dark:text-blue-400">05</p>
          <h2 id="break-fix-heading" className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Break and Fix
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            A wrong word breaks the scene in front of you. Pick the word that restores balance and read the one-line reason.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {[bfItem.wrongWord, bfItem.correctWord, bfItem.distractorWord]
              .sort()
              .map((word) => {
                const isSelected = bfFixed && word === bfItem.correctWord;
                return (
                  <button
                    key={word}
                    type="button"
                    onClick={() => handleSelectBfChoice(word)}
                    className={`min-h-[46px] px-5 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:border-blue-600'
                    }`}
                  >
                    {isSelected && <Check className="w-4 h-4" />}
                    {word}
                  </button>
                );
              })}
          </div>

          <div className="min-h-[3.5rem]">
            {bfFixed ? (
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{bfItem.reason}</span>
              </p>
            ) : bfPickedWrong ? (
              <p className="text-sm font-medium text-rose-800 dark:text-rose-300 flex items-start gap-2">
                <Wrench className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Still broken. {bfItem.reason}</span>
              </p>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Choose a replacement word above to repair the sentence.
              </p>
            )}
          </div>

          <ActionRow
            sentence={bfSentence}
            tamilText={bfItem.tamil}
            tryLabel="Try next sentence"
            onTry={() => {
              setBfIdx((i) => (i + 1) % BREAK_AND_FIX_ITEMS.length);
              setBfFixed(false);
              setBfPickedWrong(false);
            }}
          />
        </div>

        <div className="lg:col-span-7 space-y-4">
          <BreakAndFixScene item={bfItem} fixed={bfFixed} reducedMotion={reducedMotion} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white tracking-tight">
              {bfItem.beforeWords.join(' ')}{' '}
              <span
                className={`underline decoration-2 underline-offset-4 ${
                  bfFixed
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {bfActiveWord}
              </span>{' '}
              {bfItem.afterWords.join(' ').replace(/\s+\./g, '.')}
            </p>
            {bfFixed && (
              <button
                type="button"
                onClick={() => {
                  setBfFixed(false);
                  setBfPickedWrong(false);
                }}
                className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Break again
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
