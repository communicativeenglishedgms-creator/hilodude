import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  getScenarioDetails,
  getScenarioUnlockStatus,
  getStoredEntryStars,
  type ScenarioDef,
  type ScenarioProgressEntry,
} from '@/src/constants/scenarios';
import { loadBuddyMemory, saveBuddyMemory } from '@/src/constants/buddyPersonalities';
import type { ConversationMode } from '@/src/services/RealLifeConversationEngine';
import { AmbienceService } from '@/src/services/AmbienceService';
import { SideCharacterAvatar } from '@/src/components/Avatar/SideCharacters';
import { AnimatedSceneBackdrop } from './AnimatedSceneBackdrop';
import { SceneBadgeSvg, StarRow } from './RealLifeTalkHub';

interface ScenarioPreviewProps {
  scene: ScenarioDef;
  completedCount: number;
  progressMap?: Record<string, ScenarioProgressEntry>;
  userXp: number;
  bypassLock?: boolean;
  onBack: () => void;
  onStart: (mode: ConversationMode, lowPerf: boolean) => void;
}

export function ScenarioPreview({
  scene,
  progressMap = {},
  userXp,
  bypassLock = false,
  onBack,
  onStart,
}: ScenarioPreviewProps) {
  const details = getScenarioDetails(scene);
  const unlock = getScenarioUnlockStatus(scene, progressMap, userXp, bypassLock);
  const ownStars = getStoredEntryStars(progressMap[scene.id]);
  const buddyMem = loadBuddyMemory();

  const [lowPerf, setLowPerf] = useState<boolean>(buddyMem.lowPerfMode);
  const [muted, setMuted] = useState<boolean>(() => AmbienceService.isMuted());

  function toggleLowPerf() {
    const next = !lowPerf;
    setLowPerf(next);
    saveBuddyMemory({ lowPerfMode: next });
  }

  function toggleMute() {
    setMuted(AmbienceService.toggleMute());
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-2xl border-2 border-slate-800 dark:border-slate-300 bg-white dark:bg-slate-900 font-bold text-sm hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Places
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLowPerf}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl border-2 text-xs font-extrabold transition-colors ${
              lowPerf
                ? 'bg-amber-200 border-amber-700 text-amber-950'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            {lowPerf ? 'Lite ON' : 'Lite OFF'}
          </button>
        </div>
      </div>

      {/* Hero Animated Environment Preview */}
      <div className="rounded-3xl border-[3px] border-slate-900 overflow-hidden shadow-[6px_6px_0_#0f172a] bg-slate-900">
        <div className="relative h-60 sm:h-72 overflow-hidden">
          <svg
            viewBox="0 0 800 320"
            className="absolute inset-0 w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id={`prev_sky_${scene.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={scene.skyTop} />
                <stop offset="100%" stopColor={scene.skyBottom} />
              </linearGradient>
            </defs>
            <rect width="800" height="320" fill={`url(#prev_sky_${scene.id})`} />
            <AnimatedSceneBackdrop scene={scene} parallax={{ x: 0, y: 0 }} lowPerf={lowPerf} />
            <g transform="translate(290 66)">
              <foreignObject x="0" y="0" width="220" height="240">
                <SideCharacterAvatar id={scene.npcId} className="w-[220px] h-[240px]" />
              </foreignObject>
            </g>
            <rect x="0" y="232" width="800" height="88" fill={scene.counterColor} />
            <rect x="0" y="232" width="800" height="10" fill={scene.accentColor} opacity="0.88" />
          </svg>

          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-slate-950/80 text-white text-xs font-extrabold">
              Level {details.tier} · {details.tierTitle}
            </span>
            <span className="px-3 py-1 rounded-xl bg-orange-500 text-white text-xs font-extrabold">
              Challenge Mode Only
            </span>
            <span
              className={`px-3 py-1 rounded-xl text-xs font-extrabold ${
                details.difficulty === 'Easy'
                  ? 'bg-emerald-500 text-slate-950'
                  : details.difficulty === 'Medium'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {details.difficulty}
            </span>
          </div>

          <div className="absolute top-3 right-3 px-3 py-1 rounded-xl bg-slate-950/80 text-amber-300 text-xs font-bold inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> ~{details.estimatedMinutes} min
          </div>

          <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-slate-900/90 rounded-2xl p-1.5 border-2 border-slate-900 shadow-md">
            <SceneBadgeSvg scene={scene} size={52} />
          </div>
        </div>

        {/* Content Body */}
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold uppercase tracking-widest text-orange-600 dark:text-orange-400">
                Real-Life Place · Meet {scene.npcName}
              </p>
              <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight">
                {scene.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                {details.locationDescription}
              </p>
            </div>
            <div className="shrink-0 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-4 py-3 text-center space-y-1">
              <Award className="w-5 h-5 text-amber-600 mx-auto" />
              <div className="flex justify-center"><StarRow count={ownStars} size={15} /></div>
              <p className="font-display font-bold text-sm">{scene.badgeName}</p>
            </div>
          </div>

          {/* Lock Banner if not yet unlocked */}
          {!unlock.unlocked && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 p-4 space-y-2.5">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <p className="font-display font-bold text-base text-amber-950 dark:text-amber-100">
                    Place #{unlock.orderIndex} Locked — 2 Stars Required
                  </p>
                  <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                    {unlock.reason}. Earn 2 stars (65%+ score) on {unlock.prevScenarioTitle || 'the previous place'} to unlock this door.
                  </p>
                </div>
              </div>
              <div className="h-2.5 rounded-full bg-amber-200 dark:bg-amber-900 overflow-hidden">
                <div
                  className="h-full bg-amber-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(6, unlock.progressPct)}%` }}
                />
              </div>
            </div>
          )}

          {/* Rules Banner: Challenge Mode Only */}
          <div className="rounded-2xl bg-violet-50 dark:bg-violet-950/35 border border-violet-200 dark:border-violet-800 p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Real-World Challenge Rules
              </p>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                No hints, no tips, and no suggested replies during the talk. {scene.npcName} may throw a surprise twist — stay calm, answer naturally, and review full feedback at the end! <strong>2 stars unlocks the next place.</strong>
              </p>
            </div>
          </div>

          {/* Skills & Goals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Skills Practiced
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {details.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-orange-700 dark:text-orange-300 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Your Goals
              </h2>
              <ul className="space-y-1.5">
                {scene.tasks.map((task) => (
                  <li key={task.id} className="flex items-start gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{task.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-3 min-h-[48px] rounded-2xl border-2 border-slate-300 dark:border-slate-700 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Back
            </button>
            {unlock.unlocked ? (
              <button
                type="button"
                onClick={() => onStart('challenge', lowPerf)}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 min-h-[52px] rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-base border-2 border-slate-900 shadow-[4px_4px_0_#0f172a] transition-transform active:translate-y-[2px]"
              >
                <Play className="w-5 h-5 fill-current" />
                Start Challenge
              </button>
            ) : (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-900 shadow-[3px_3px_0_#0f172a]"
              >
                Explore Unlocked Places
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
