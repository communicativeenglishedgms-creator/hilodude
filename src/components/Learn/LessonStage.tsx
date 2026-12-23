import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { GrammarLesson, LessonScene, WordRole } from '@/src/constants/grammarLessons';
import { GrammarSceneArt } from '@/src/components/Learn/GrammarSceneArt';
import { Buddy3DGuide, type BuddyExpression } from '@/src/components/Avatar/Buddy3DGuide';
import { TamilHelpButton } from '@/src/components/TamilHelp/TamilHelpButton';

const ROLE_STYLES: Record<WordRole, string> = {
  noun: 'bg-blue-100 text-blue-900 border-blue-400 dark:bg-blue-950/70 dark:text-blue-100 dark:border-blue-600',
  pronoun: 'bg-cyan-100 text-cyan-900 border-cyan-400 dark:bg-cyan-950/70 dark:text-cyan-100 dark:border-cyan-600',
  verb: 'bg-orange-100 text-orange-950 border-orange-400 dark:bg-orange-950/70 dark:text-orange-100 dark:border-orange-600',
  adj: 'bg-purple-100 text-purple-950 border-purple-400 dark:bg-purple-950/70 dark:text-purple-100 dark:border-purple-600',
  article: 'bg-emerald-100 text-emerald-950 border-emerald-400 dark:bg-emerald-950/70 dark:text-emerald-100 dark:border-emerald-600',
  prep: 'bg-amber-100 text-amber-950 border-amber-400 dark:bg-amber-950/70 dark:text-amber-100 dark:border-amber-600',
  conj: 'bg-pink-100 text-pink-950 border-pink-400 dark:bg-pink-950/70 dark:text-pink-100 dark:border-pink-600',
  modal: 'bg-indigo-100 text-indigo-950 border-indigo-400 dark:bg-indigo-950/70 dark:text-indigo-100 dark:border-indigo-600',
  wrong: 'bg-rose-100 text-rose-800 border-rose-400 line-through decoration-2 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700',
  right: 'bg-emerald-100 text-emerald-950 border-emerald-500 ring-2 ring-emerald-300/60 dark:bg-emerald-950/80 dark:text-emerald-100 dark:border-emerald-500',
  neutral: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
};

interface LessonStageProps {
  lesson: GrammarLesson;
  sceneIdx: number;
  onSelectScene: (idx: number) => void;
  speaking: boolean;
  buddyExpression: BuddyExpression;
  narrationWords: string[];
  activeWordIdx: number;
}

export function LessonStage({
  lesson,
  sceneIdx,
  onSelectScene,
  speaking,
  buddyExpression,
  narrationWords,
  activeWordIdx,
}: LessonStageProps) {
  const scene: LessonScene = lesson.scenes[sceneIdx] || lesson.scenes[0];
  const tensePos = scene.kind === 'timeline' ? scene.active : 'now';

  return (
    <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/50 dark:from-slate-900 dark:via-[#0e1b33] dark:to-[#0f172a] shadow-lg">
      {/* Top visual bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-slate-200/70 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#0c1a3a] text-sky-200 shrink-0">
            Scene {sceneIdx + 1}/{lesson.scenes.length}
          </span>
          <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate">
            {scene.title}
          </h3>
        </div>
        <TamilHelpButton
          compact
          englishText={`${lesson.title}: ${lesson.ruleSummary}`}
          tamilExplanation={lesson.tamilExplanation}
          tamilExample={lesson.tamilExample}
          highlights={lesson.highlights}
        />
      </div>

      {/* Animated scene illustration + interactive visual demo */}
      <div className="p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center">
          <div className="space-y-4">
            <GrammarSceneArt visual={lesson.visual} tensePosition={tensePos} />

            {/* Interactive Grammar Visual Demonstration */}
            {scene.kind === 'tiles' && (
              <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center">
                  {scene.caption}
                </p>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                  {scene.tiles.map((t, i) => (
                    <div
                      key={`${t.word}-${i}`}
                      style={{ animationDelay: `${i * 0.08}s` }}
                      className={`quiz-pop-yes px-3.5 py-2 rounded-xl border-2 text-center shadow-sm transition-transform hover:-translate-y-0.5 ${ROLE_STYLES[t.role]}`}
                    >
                      <div className="font-display font-bold text-base sm:text-lg leading-tight">
                        {t.word}
                      </div>
                      {t.label && (
                        <div className="text-[10px] font-black uppercase tracking-wider opacity-75 mt-0.5">
                          {t.label}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {scene.kind === 'timeline' && (
              <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 p-4 space-y-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center">
                  {scene.caption}
                </p>
                <div className="relative pt-2 pb-1">
                  <div className="h-2 rounded-full bg-gradient-to-r from-amber-300 via-sky-400 to-indigo-500" />
                  <div className="grid grid-cols-3 gap-2 -mt-4">
                    {(
                      [
                        { id: 'past', label: 'PAST', text: scene.past, color: 'bg-amber-500' },
                        { id: 'now', label: 'PRESENT', text: scene.now, color: 'bg-sky-500' },
                        { id: 'future', label: 'FUTURE', text: scene.future, color: 'bg-indigo-600' },
                      ] as const
                    ).map((node) => {
                      const isActive =
                        scene.active === node.id ||
                        (scene.active === 'continuous' && node.id === 'now');
                      return (
                        <div key={node.id} className="flex flex-col items-center text-center">
                          <span
                            className={`w-6 h-6 rounded-full border-4 border-white dark:border-slate-900 shadow-md transition-all ${node.color} ${
                              isActive ? 'scale-125 ring-4 ring-sky-300/60 gram-pulse' : 'opacity-65'
                            }`}
                          />
                          <span className="mt-2 text-[10px] font-black tracking-wider text-slate-500 dark:text-slate-400">
                            {node.label}
                          </span>
                          <span
                            className={`mt-1 text-xs sm:text-sm font-bold leading-snug px-2 py-1 rounded-lg ${
                              isActive
                                ? 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-100'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {node.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {scene.kind === 'fix' && (
              <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center">
                  {scene.caption}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-center">
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3 flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-300">
                        Before
                      </p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {scene.wrong}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <ArrowRight className="w-5 h-5 text-blue-600 rotate-90 sm:rotate-0" />
                  </div>
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700 p-3 flex items-start gap-2 quiz-pop-yes">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300">
                        Fixed
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {scene.right}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-center text-xs bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200">
                  <span className="line-through text-rose-600 dark:text-rose-300 font-bold mr-1.5">
                    {scene.changedFrom}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-extrabold mr-1.5">
                    {scene.changedTo}
                  </span>
                  <span>— {scene.why}</span>
                </div>
              </div>
            )}
          </div>

          {/* Buddy 3D-Hybrid animated guide */}
          <div className="flex md:flex-col items-center justify-center gap-3 md:w-36 shrink-0 bg-gradient-to-b from-[#0b1736] to-[#132a5e] rounded-2xl p-3 text-white shadow-md">
            <Buddy3DGuide expression={buddyExpression} speaking={speaking} size="lg" />
            <div className="text-left md:text-center min-w-0">
              <p className="text-xs font-black tracking-wide text-sky-300 uppercase">Buddy</p>
              <p className="text-[11px] text-slate-200 leading-snug">
                {speaking ? 'Listening along with you…' : lesson.intro}
              </p>
            </div>
          </div>
        </div>

        {/* Scene dots */}
        <div className="flex items-center justify-center gap-2">
          {lesson.scenes.map((s, i) => (
            <button
              key={s.title}
              type="button"
              onClick={() => onSelectScene(i)}
              className={`h-2.5 rounded-full transition-all ${
                i === sceneIdx
                  ? 'w-8 bg-blue-600 dark:bg-sky-400'
                  : 'w-2.5 bg-slate-300 dark:bg-slate-600 hover:bg-blue-400'
              }`}
              aria-label={`View scene ${i + 1}: ${s.title}`}
            />
          ))}
        </div>

        {/* Synchronized Word-by-Word Caption Strip */}
        <div className="rounded-2xl bg-white/95 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-4 py-3">
          <p className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-sky-400 mb-1.5">
            Buddy Narration Script
          </p>
          <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-slate-800 dark:text-slate-100">
            {narrationWords.map((w, i) => {
              const isCurrent = speaking && i === activeWordIdx;
              const isPast = activeWordIdx > i && activeWordIdx >= 0;
              return (
                <span
                  key={`${w}-${i}`}
                  className={`inline-block mr-1 px-0.5 rounded transition-colors ${
                    isCurrent
                      ? 'bg-amber-300 text-slate-950 font-extrabold scale-105'
                      : isPast
                        ? 'text-blue-700 dark:text-sky-300'
                        : ''
                  }`}
                >
                  {w}
                </span>
              );
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
