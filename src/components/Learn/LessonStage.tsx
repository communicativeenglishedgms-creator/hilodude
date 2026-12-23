import { useState } from 'react';
import { CheckCircle2, Lightbulb, Sparkles, XCircle } from 'lucide-react';
import type { BuddyId } from '@/src/types';
import {
  TILE_STYLES,
  type GrammarCourse,
  type LessonScene,
} from '@/src/constants/grammarLessons';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { GrammarSceneArt, resolveGrammarVisual } from '@/src/components/Learn/GrammarSceneArt';

interface LessonStageProps {
  course: GrammarCourse;
  lessonId: string;
  scene: LessonScene;
  sceneIndex: number;
  totalScenes: number;
  progress: number; // 0..1 within current scene
  isPlaying: boolean;
  activeWordIndex: number;
  buddyId: BuddyId;
}

export function LessonStage({
  course,
  lessonId,
  scene,
  sceneIndex,
  totalScenes,
  progress,
  isPlaying,
  activeWordIndex,
  buddyId,
}: LessonStageProps) {
  const [tipOpen, setTipOpen] = useState(false);
  const wordsEn = scene.narrationEn.split(/\s+/);
  const visualKind = resolveGrammarVisual(lessonId);

  const revealFix = scene.mode === 'fix' && progress >= 0.35;
  const revealMorph = scene.mode === 'morph' && progress >= 0.35;

  // Timeline marker position
  const timelineX =
    scene.timeline?.position === 'past'
      ? 18
      : scene.timeline?.position === 'future'
        ? 82
        : scene.timeline?.position === 'past-to-now'
          ? 20 + Math.min(1, progress * 1.15) * 32
          : scene.timeline?.position === 'continuous'
            ? 44 + Math.sin(progress * Math.PI * 2) * 8
            : 50;

  return (
    <div
      className="relative w-full min-h-[380px] sm:aspect-video rounded-[28px] overflow-hidden border-2 border-slate-900 dark:border-slate-600 shadow-[4px_4px_0_#0f172a] bg-gradient-to-br from-[#FFFDF7] via-[#F4F7FF] to-[#EEFDF7] dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/80 flex flex-col justify-between p-4 sm:p-5 select-none gap-3"
      aria-live="polite"
    >
      {/* Subtle board dot texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-15"
        style={{
          backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Top scene header */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 mb-1"
            style={{ color: course.accent }}
          >
            <Sparkles className="w-3 h-3" />
            <span>Scene {sceneIndex + 1} / {totalScenes}</span>
          </div>
          <h3 className="font-display font-extrabold text-xl sm:text-2xl leading-tight text-slate-900 dark:text-white">
            {scene.heading}
          </h3>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTipOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/70 dark:hover:bg-amber-900/70 border border-amber-300 dark:border-amber-700 text-[11px] font-extrabold text-amber-900 dark:text-amber-200 transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {tipOpen ? 'Hide Hint' : 'Reveal Hint'}
          </button>
          <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 dark:bg-slate-800/85 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: isPlaying ? '#10B981' : '#94A3B8' }}
            />
            {isPlaying ? 'Playing' : 'Paused'}
          </div>
        </div>
      </div>

      {/* Click-to-reveal quick explanation */}
      {tipOpen && (
        <div className="relative z-10 rounded-2xl bg-amber-50/95 dark:bg-amber-950/75 border border-amber-300 dark:border-amber-700 px-3.5 py-2 text-xs font-bold text-amber-950 dark:text-amber-100 flex items-start gap-2 quiz-pop-yes">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {scene.fix?.whyEn || scene.morph?.rule || scene.timeline?.label || course.description}
          </span>
        </div>
      )}

      {/* Animated Topic Visual Illustration */}
      <div className="relative z-10 pr-0 sm:pr-20">
        <GrammarSceneArt
          visual={visualKind}
          compact
          tensePosition={scene.timeline?.position}
        />
      </div>

      {/* Center Animated Concept Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center py-1 pr-0 sm:pr-20">
        {scene.mode === 'tiles' && scene.tiles && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-2xl">
            {scene.tiles.map((tile, idx) => {
              const st = TILE_STYLES[tile.kind];
              const appearAt = idx * 0.12;
              const visible = progress >= appearAt || !isPlaying;
              return (
                <div
                  key={`${scene.id}-${idx}`}
                  className="transition-all duration-500 ease-out"
                  style={{
                    opacity: visible ? 1 : 0.2,
                    transform: visible ? 'translateY(0) scale(1)' : 'translateY(12px) scale(0.9)',
                  }}
                >
                  <div
                    className="rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 border-2 shadow-[2px_3px_0_rgba(15,23,42,0.18)] flex flex-col items-center text-center"
                    style={{
                      backgroundColor: st.bg,
                      borderColor: st.border,
                      color: st.text,
                    }}
                  >
                    <span className="font-display font-extrabold text-sm sm:text-lg leading-none">
                      {tile.text}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider mt-1 opacity-85">
                      {tile.label || st.badge}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {scene.mode === 'timeline' && scene.timeline && (
          <div className="w-full max-w-xl px-2">
            <div className="relative pt-8 pb-4">
              <div
                className="absolute top-0 -translate-x-1/2 transition-all duration-500 ease-out"
                style={{ left: `${timelineX}%` }}
              >
                <div
                  className="px-3 py-1 rounded-full text-[11px] font-extrabold text-white shadow-md whitespace-nowrap"
                  style={{ backgroundColor: course.accent }}
                >
                  {scene.timeline.markerText}
                </div>
                <div
                  className="w-2.5 h-2.5 rotate-45 mx-auto -mt-1.5"
                  style={{ backgroundColor: course.accent }}
                />
              </div>

              <div className="relative h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                {scene.timeline.position === 'past-to-now' && (
                  <div
                    className="absolute inset-y-0 left-[18%] rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(8, timelineX - 18)}%`,
                      backgroundColor: course.accent,
                    }}
                  />
                )}
              </div>

              <div className="flex items-center justify-between mt-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className={scene.timeline.position === 'past' || scene.timeline.position === 'past-to-now' ? 'text-violet-700 dark:text-violet-300' : ''}>
                  Past
                </span>
                <span className={scene.timeline.position === 'now' || scene.timeline.position === 'continuous' ? 'text-violet-700 dark:text-violet-300' : ''}>
                  Now
                </span>
                <span className={scene.timeline.position === 'future' ? 'text-violet-700 dark:text-violet-300' : ''}>
                  Future
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/95 dark:bg-slate-800/95 border-2 border-violet-300 dark:border-violet-700 px-4 py-2.5 text-center shadow-sm">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-300">
                {scene.timeline.label}
              </p>
              <p className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                “{scene.timeline.example}”
              </p>
            </div>
          </div>
        )}

        {scene.mode === 'fix' && scene.fix && (
          <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex items-start gap-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-700 p-3 transition-all duration-500">
              <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                  Common slip
                </p>
                <p className={`font-display font-bold text-sm sm:text-base text-rose-900 dark:text-rose-100 ${revealFix ? 'line-through opacity-75' : ''}`}>
                  {scene.fix.wrong}
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-700 p-3 shadow-sm transition-all duration-500"
              style={{
                opacity: revealFix || !isPlaying ? 1 : 0.25,
                transform: revealFix || !isPlaying ? 'translateY(0) scale(1)' : 'translateY(8px) scale(0.96)',
              }}
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Clean English
                </p>
                <p className="font-display font-extrabold text-sm sm:text-base text-emerald-950 dark:text-emerald-50">
                  {scene.fix.right}
                </p>
                <p className="text-[11px] font-semibold text-emerald-800/90 dark:text-emerald-200/90 mt-0.5">
                  {scene.fix.whyEn}
                </p>
              </div>
            </div>
          </div>
        )}

        {scene.mode === 'morph' && scene.morph && (
          <div className="w-full max-w-xl text-center space-y-2">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700 px-3.5 py-2 text-amber-900 dark:text-amber-100 font-display font-bold text-sm sm:text-base">
                {scene.morph.from}
              </div>
              <span className="font-display font-extrabold text-xl text-indigo-600 dark:text-indigo-400 rotate-90 sm:rotate-0">
                →
              </span>
              <div
                className="rounded-2xl bg-indigo-600 text-white border-2 border-indigo-900 px-4 py-2 font-display font-extrabold text-base sm:text-lg shadow-md transition-all duration-500"
                style={{
                  opacity: revealMorph || !isPlaying ? 1 : 0.3,
                  transform: revealMorph || !isPlaying ? 'scale(1)' : 'scale(0.92)',
                }}
              >
                {scene.morph.to}
              </div>
            </div>
            <div className="inline-block rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 px-3 py-0.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
              {scene.morph.rule}
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Example: <span className="text-slate-900 dark:text-white font-bold">{scene.morph.example}</span>
            </p>
          </div>
        )}
      </div>

      {/* Corner Buddy Presenter */}
      <div className="hidden sm:flex absolute right-4 bottom-20 z-10 pointer-events-none flex-col items-center">
        <div className="rounded-full bg-white/95 dark:bg-slate-800/95 border-2 border-slate-900/15 dark:border-slate-600 p-1 shadow-md gram-bob">
          <BuddyAvatar
            buddyId={buddyId}
            size="md"
            interactive={false}
            activity={isPlaying ? 'speaking' : 'idle'}
            emotion={revealFix || revealMorph ? 'happy' : 'interested'}
            className="!w-14 !h-14"
          />
        </div>
      </div>

      {/* Live English Caption Strip */}
      <div className="relative z-10 rounded-2xl bg-slate-900/92 text-white px-4 py-2.5 shadow-lg">
        <p className="text-xs sm:text-sm font-semibold leading-snug text-center">
          {wordsEn.map((w, i) => (
            <span
              key={i}
              className={
                i === activeWordIndex
                  ? 'bg-amber-400 text-slate-950 rounded px-1 py-0.5 font-extrabold transition-colors'
                  : 'transition-colors'
              }
            >
              {w}{' '}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
