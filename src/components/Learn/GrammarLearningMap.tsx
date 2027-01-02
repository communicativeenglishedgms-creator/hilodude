import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import {
  GRAMMAR_MAP_SECTIONS,
  type GrammarBubbleWord,
  type GrammarMapSection,
} from '@/src/data/grammarMapData';
import { DataService } from '@/src/services/DataService';
import { SELECTED_ANIMAL_KEY, useAppStore } from '@/src/store/useAppStore';
import { getAnimalById } from '@/src/constants/animalCast';
import { isLowEndDevice, prefersReducedMotion } from '@/src/utils/deviceCapabilities';
import { AnimalInterviewScene } from '@/src/components/Interview/AnimalInterviewScene';

export interface GrammarMapProgressEntry {
  sectionId: string;
  completed: boolean;
  bestStars: number;
  bestAccuracy: number;
  attemptsCount: number;
  completedAt: string;
  updatedAt: string;
}

const NODE_OFFSETS_PCT = [50, 26, 52, 74, 48, 24, 52, 75, 48, 26, 52, 74, 48, 50];
const NODE_SPACING_PX = 124;

function getProgressCacheKey(userId?: string): string {
  return `hilodude_grammar_map_v1_${userId || 'anon'}`;
}

function readLocalCache(userId?: string): Record<string, GrammarMapProgressEntry> {
  try {
    const raw = localStorage.getItem(getProgressCacheKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalCache(userId: string | undefined, map: Record<string, GrammarMapProgressEntry>): void {
  try {
    localStorage.setItem(getProgressCacheKey(userId), JSON.stringify(map));
  } catch {
    // ignore storage limits
  }
}

function highlightBubbleText(
  text: string,
  highlights: GrammarBubbleWord[],
  onPick: (item: GrammarBubbleWord) => void
) {
  if (!highlights.length) return <span>{text}</span>;
  const escaped = highlights
    .map((h) => h.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, idx) => {
        const hit = highlights.find((h) => h.word.toLowerCase() === part.toLowerCase());
        if (!hit) return <span key={idx}>{part}</span>;
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPick(hit);
            }}
            className="inline px-1 rounded-[4px] bg-[#0F766E] text-white font-bold underline decoration-white/60 underline-offset-2 cursor-pointer hover:bg-[#115E59] transition-colors"
          >
            {part}
          </button>
        );
      })}
    </>
  );
}

/** Light CSS confetti particles strictly respecting prefers-reduced-motion. */
function MiniConfetti({ active, reduced }: { active: boolean; reduced: boolean }) {
  if (!active || reduced) return null;
  const pieces = [
    { left: '16%', delay: '0ms', color: '#0F766E' },
    { left: '28%', delay: '60ms', color: '#1E3A8A' },
    { left: '42%', delay: '20ms', color: '#14B8A6' },
    { left: '56%', delay: '90ms', color: '#0F172A' },
    { left: '70%', delay: '40ms', color: '#2DD4BF' },
    { left: '84%', delay: '70ms', color: '#1E40AF' },
    { left: '34%', delay: '120ms', color: '#0D9488' },
    { left: '64%', delay: '100ms', color: '#38BDF8' },
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-[30%] w-2.5 h-2.5 rounded-[2px] animate-bounce opacity-90"
          style={{
            left: p.left,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: '700ms',
          }}
        />
      ))}
    </div>
  );
}

export function GrammarLearningMap() {
  const { user, reducedMotion, pushToast } = useAppStore();
  const still = reducedMotion || prefersReducedMotion() || isLowEndDevice();

  const chosenAnimal = useMemo(() => {
    try {
      const saved = localStorage.getItem(SELECTED_ANIMAL_KEY);
      return getAnimalById(saved);
    } catch {
      return getAnimalById(undefined);
    }
  }, []);

  const [progressMap, setProgressMap] = useState<Record<string, GrammarMapProgressEntry>>(() =>
    readLocalCache(user?.id)
  );
  const [loadedFromServer, setLoadedFromServer] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [pickedWord, setPickedWord] = useState<GrammarBubbleWord | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [completedResult, setCompletedResult] = useState<{
    sectionId: string;
    stars: number;
    accuracy: number;
    correct: number;
    total: number;
  } | null>(null);
  const [justUnlockedId, setJustUnlockedId] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasAutoScrolledRef = useRef(false);

  const hydrateProgress = useCallback(async () => {
    try {
      const res = await DataService.getGrammarMapProgress();
      if (res?.ok && Array.isArray(res.progress)) {
        const merged: Record<string, GrammarMapProgressEntry> = { ...readLocalCache(user?.id) };
        for (const row of res.progress) {
          const prev = merged[row.sectionId];
          merged[row.sectionId] = {
            sectionId: row.sectionId,
            completed: Boolean(prev?.completed) || Boolean(row.completed),
            bestStars: Math.max(prev?.bestStars || 0, row.bestStars || 0),
            bestAccuracy: Math.max(prev?.bestAccuracy || 0, row.bestAccuracy || 0),
            attemptsCount: Math.max(prev?.attemptsCount || 0, row.attemptsCount || 0),
            completedAt: prev?.completedAt || row.completedAt || '',
            updatedAt: row.updatedAt || prev?.updatedAt || '',
          };
        }
        setProgressMap(merged);
        writeLocalCache(user?.id, merged);
      }
    } catch {
      // Keep local cache silently if offline
    } finally {
      setLoadedFromServer(true);
    }
  }, [user?.id]);

  useEffect(() => {
    void hydrateProgress();
  }, [hydrateProgress]);

  const isSectionUnlocked = useCallback(
    (index: number): boolean => {
      if (index === 0) return true;
      const section = GRAMMAR_MAP_SECTIONS[index];
      // Completed lessons never re-lock
      if (progressMap[section.id]?.completed) return true;
      const prev = GRAMMAR_MAP_SECTIONS[index - 1];
      return Boolean(progressMap[prev.id]?.completed);
    },
    [progressMap]
  );

  const currentIndex = useMemo(() => {
    for (let i = 0; i < GRAMMAR_MAP_SECTIONS.length; i++) {
      if (!progressMap[GRAMMAR_MAP_SECTIONS[i].id]?.completed) return i;
    }
    return GRAMMAR_MAP_SECTIONS.length - 1;
  }, [progressMap]);

  const completedCount = useMemo(
    () => GRAMMAR_MAP_SECTIONS.filter((s) => progressMap[s.id]?.completed).length,
    [progressMap]
  );

  const totalStars = useMemo(
    () =>
      GRAMMAR_MAP_SECTIONS.reduce((sum, s) => sum + (progressMap[s.id]?.bestStars || 0), 0),
    [progressMap]
  );

  // Auto-scroll gently to the current unlocked node on initial map render
  useEffect(() => {
    if (activeSectionId || hasAutoScrolledRef.current || !loadedFromServer) return;
    const currentSec = GRAMMAR_MAP_SECTIONS[currentIndex];
    const el = currentSec ? nodeRefs.current[currentSec.id] : null;
    if (el) {
      hasAutoScrolledRef.current = true;
      el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    }
  }, [activeSectionId, currentIndex, loadedFromServer, still]);

  const activeSection: GrammarMapSection | null = useMemo(
    () => GRAMMAR_MAP_SECTIONS.find((s) => s.id === activeSectionId) || null,
    [activeSectionId]
  );

  const openSection = (sec: GrammarMapSection, index: number) => {
    if (!isSectionUnlocked(index)) {
      pushToast(`Finish ${GRAMMAR_MAP_SECTIONS[index - 1].shortLabel} first to unlock this lesson.`, 'info');
      return;
    }
    setActiveSectionId(sec.id);
    setPickedWord(null);
    setAnswers({});
    setCompletedResult(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleFinishLesson = async () => {
    if (!activeSection || savingCompletion) return;
    const total = activeSection.questions.length;
    const answered = activeSection.questions.filter((q) => Boolean(answers[q.id])).length;
    if (answered < total) {
      pushToast(`Answer all ${total} questions to finish this lesson.`, 'info');
      return;
    }
    const correct = activeSection.questions.filter((q) => answers[q.id] === q.answer).length;
    const accuracy = Math.round((correct / total) * 100);
    const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;

    setSavingCompletion(true);
    try {
      const idx = GRAMMAR_MAP_SECTIONS.findIndex((s) => s.id === activeSection.id);
      const nextSec = idx >= 0 && idx < GRAMMAR_MAP_SECTIONS.length - 1 ? GRAMMAR_MAP_SECTIONS[idx + 1] : null;
      const wasDone = Boolean(progressMap[activeSection.id]?.completed);

      // Update optimistically & preserve highest stars forever
      const localPrev = progressMap[activeSection.id];
      const nextMap: Record<string, GrammarMapProgressEntry> = {
        ...progressMap,
        [activeSection.id]: {
          sectionId: activeSection.id,
          completed: true,
          bestStars: Math.max(localPrev?.bestStars || 0, stars),
          bestAccuracy: Math.max(localPrev?.bestAccuracy || 0, accuracy),
          attemptsCount: (localPrev?.attemptsCount || 0) + 1,
          completedAt: localPrev?.completedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      setProgressMap(nextMap);
      writeLocalCache(user?.id, nextMap);

      try {
        const res = await DataService.saveGrammarMapProgress({
          sectionId: activeSection.id,
          accuracy,
          totalQuestions: total,
          answeredQuestions: answered,
        });
        if (res?.ok && Array.isArray(res.progress)) {
          const synced: Record<string, GrammarMapProgressEntry> = { ...nextMap };
          for (const row of res.progress) {
            const p = synced[row.sectionId];
            synced[row.sectionId] = {
              ...row,
              completed: Boolean(p?.completed) || Boolean(row.completed),
              bestStars: Math.max(p?.bestStars || 0, row.bestStars || 0),
              bestAccuracy: Math.max(p?.bestAccuracy || 0, row.bestAccuracy || 0),
            };
          }
          setProgressMap(synced);
          writeLocalCache(user?.id, synced);
        }
      } catch {
        pushToast('Saved on this device. Progress will sync when online.', 'info');
      }

      setCompletedResult({ sectionId: activeSection.id, stars, accuracy, correct, total });
      if (!wasDone && nextSec) setJustUnlockedId(nextSec.id);
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 2200);
    } finally {
      setSavingCompletion(false);
    }
  };

  /* =================== SINGLE SECTION LESSON VIEW =================== */
  if (activeSection) {
    const idx = GRAMMAR_MAP_SECTIONS.findIndex((s) => s.id === activeSection.id);
    const nextSec = idx >= 0 && idx < GRAMMAR_MAP_SECTIONS.length - 1 ? GRAMMAR_MAP_SECTIONS[idx + 1] : null;
    const totalQ = activeSection.questions.length;
    const answeredQ = activeSection.questions.filter((q) => Boolean(answers[q.id])).length;
    const allAnswered = answeredQ >= totalQ;

    return (
      <div className="w-full max-w-3xl mx-auto space-y-6">
        <MiniConfetti active={showConfetti} reduced={still} />

        {/* Back to map header */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveSectionId(null);
              setPickedWord(null);
            }}
            className="min-h-[44px] px-3.5 rounded-[8px] bg-[#E2E8F0] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-[#CBD5E1] dark:hover:bg-[#334155] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Map</span>
          </button>

          <span className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap">
            {activeSection.shortLabel} of {GRAMMAR_MAP_SECTIONS.length}
          </span>
        </div>

        {/* Section title */}
        <header className="space-y-1">
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#0F172A] dark:text-[#F8FAFC]">
            {activeSection.title}
          </h1>
          <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
            {activeSection.subtitle}
          </p>
        </header>

        {/* Single original 4:3 panel at top of section (hidden cleanly if ungenerated) */}
        {activeSection.panelSrc && (
          <figure className="relative rounded-[8px] overflow-hidden border border-[#CBD5E1] dark:border-[#334155] bg-[#0F172A]">
            <img
              src={activeSection.panelSrc}
              alt={activeSection.panelAlt}
              width={1600}
              height={1200}
              loading="eager"
              className={`w-full aspect-[4/3] object-cover block ${
                still ? '' : 'transition-transform duration-700 ease-out hover:scale-[1.02]'
              }`}
            />

            {/* 1–2 short HTML speech bubbles over the panel with tappable grammar words */}
            {activeSection.bubbles.map((bubble, bIdx) => (
              <div
                key={bIdx}
                className={`absolute z-10 ${bubble.positionClass} rounded-[8px] bg-white/95 dark:bg-[#0F172A]/95 text-[#0F172A] dark:text-[#F8FAFC] border border-[#0F172A] dark:border-[#2DD4BF] px-3 py-2 text-xs sm:text-sm font-semibold leading-snug`}
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF] mb-0.5">
                  {bubble.speaker}
                </span>
                <p>{highlightBubbleText(bubble.text, bubble.highlights, setPickedWord)}</p>
              </div>
            ))}
          </figure>
        )}

        {/* Word meaning popover when tapping a highlighted word inside a speech bubble */}
        {pickedWord && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[8px] border border-[#0F766E] bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-4 py-3 flex items-start justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="font-display font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                &ldquo;{pickedWord.word}&rdquo;
              </p>
              <p className="text-sm text-[#1E293B] dark:text-[#E2E8F0]">{pickedWord.meaning}</p>
              <p className="font-tamil text-sm font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
                {pickedWord.tamil}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close meaning"
              onClick={() => setPickedWord(null)}
              className="min-w-[36px] min-h-[36px] rounded-[6px] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-black/5 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeSection.panelSrc && (
          <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
            Tap the teal words inside the speech bubbles to see a simple meaning and Tamil translation.
          </p>
        )}

        {/* Rule Card */}
        <section className="rounded-[8px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#0F766E] dark:text-[#2DD4BF]">
            <BookOpen className="w-5 h-5 shrink-0" />
            <h2 className="font-display font-bold text-xl text-[#0F172A] dark:text-[#F8FAFC]">
              {activeSection.ruleTitle}
            </h2>
          </div>
          <p className="text-base text-[#1E293B] dark:text-[#E2E8F0] leading-relaxed">
            {activeSection.ruleSummary}
          </p>
          <p className="font-tamil text-sm text-[#0F766E] dark:text-[#5EEAD4] pt-1 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            {activeSection.tamilRule}
          </p>
        </section>

        {/* Examples */}
        <section className="space-y-3">
          <h3 className="font-display font-bold text-lg text-[#0F172A] dark:text-[#F8FAFC]">
            Examples
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {activeSection.examples.map((ex, i) => (
              <div
                key={i}
                className="rounded-[8px] border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] p-4 space-y-1.5"
              >
                <p className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">{ex.en}</p>
                <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  Focus: {ex.focus}
                </p>
                <p className="font-tamil text-xs text-[#475569] dark:text-[#CBD5E1]">{ex.ta}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Practice Quiz — must complete ALL questions */}
        <section className="rounded-[8px] border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="font-display font-bold text-xl text-[#0F172A] dark:text-[#F8FAFC]">
              Practice Quiz
            </h3>
            <span className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap font-mono-num">
              {answeredQ} / {totalQ} answered
            </span>
          </div>

          <div className="space-y-5">
            {activeSection.questions.map((q, qIdx) => {
              const chosen = answers[q.id];
              const isCorrect = chosen === q.answer;
              return (
                <div
                  key={q.id}
                  className="pt-4 first:pt-0 border-t first:border-t-0 border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5"
                >
                  <p className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  <p className="font-tamil text-xs text-[#475569] dark:text-[#94A3B8]">
                    {q.tamilHint}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const picked = chosen === opt;
                      const showRight = Boolean(completedResult) && opt === q.answer;
                      const showWrong = Boolean(completedResult) && picked && !isCorrect;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(completedResult)}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`min-h-[46px] px-3.5 py-2.5 rounded-[8px] border text-left text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                            showRight
                              ? 'border-[#0F766E] bg-[#CCFBF1] dark:bg-[#134E4A] text-[#0F172A] dark:text-white'
                              : showWrong
                                ? 'border-[#475569] bg-[#E2E8F0] dark:bg-[#334155] text-[#0F172A] dark:text-white line-through'
                                : picked
                                  ? 'border-[#0F172A] dark:border-[#2DD4BF] bg-[#0F172A] dark:bg-[#0F766E] text-white'
                                  : 'border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {completedResult && (
                    <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                      {isCorrect ? 'Correct — ' : `Answer: ${q.answer}. `}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!completedResult ? (
            <button
              type="button"
              disabled={!allAnswered || savingCompletion}
              onClick={() => void handleFinishLesson()}
              className="w-full min-h-[50px] rounded-[8px] bg-[#0F766E] hover:bg-[#115E59] disabled:bg-[#CBD5E1] dark:disabled:bg-[#334155] text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {allAnswered
                  ? 'Finish Lesson & Save Stars'
                  : `Answer ${totalQ - answeredQ} more to finish`}
              </span>
            </button>
          ) : (
            <div className="rounded-[8px] border border-[#0F766E] bg-[#F0FDFA] dark:bg-[#134E4A]/35 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="font-display font-bold text-xl text-[#0F172A] dark:text-[#F8FAFC]">
                    Lesson complete — {completedResult.accuracy}%
                  </p>
                  <p className="text-sm text-[#334155] dark:text-[#CBD5E1]">
                    {completedResult.correct} of {completedResult.total} right
                  </p>
                </div>
                <div className="flex items-center gap-1" aria-label={`${completedResult.stars} of 3 stars`}>
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-6 h-6 ${
                        n <= completedResult.stars
                          ? 'fill-[#0F766E] text-[#0F766E] dark:fill-[#2DD4BF] dark:text-[#2DD4BF]'
                          : 'text-[#CBD5E1] dark:text-[#475569]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setCompletedResult(null);
                  }}
                  className="min-h-[44px] px-4 rounded-[8px] bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSectionId(null);
                    setCompletedResult(null);
                  }}
                  className="min-h-[44px] px-4 rounded-[8px] bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-sm font-bold cursor-pointer"
                >
                  Back to Map
                </button>
                {nextSec && (
                  <button
                    type="button"
                    onClick={() => openSection(nextSec, idx + 1)}
                    className="min-h-[44px] px-4 rounded-[8px] bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next: {nextSec.shortLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  /* =================== WINDING 14-NODE LEARNING MAP =================== */
  const totalHeight = (GRAMMAR_MAP_SECTIONS.length - 1) * NODE_SPACING_PX + 120;
  const pathSegments = GRAMMAR_MAP_SECTIONS.slice(0, -1).map((sec, idx) => {
    const x1 = NODE_OFFSETS_PCT[idx] ?? 50;
    const y1 = 60 + idx * NODE_SPACING_PX;
    const x2 = NODE_OFFSETS_PCT[idx + 1] ?? 50;
    const y2 = 60 + (idx + 1) * NODE_SPACING_PX;
    const midY = (y1 + y2) / 2;
    const done = Boolean(progressMap[sec.id]?.completed);
    const animateNext = justUnlockedId === GRAMMAR_MAP_SECTIONS[idx + 1]?.id;
    return {
      key: sec.id,
      d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
      done,
      animateNext,
    };
  });

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <header className="flex items-end justify-between gap-4 border-b border-[#CBD5E1] dark:border-[#334155] pb-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#0F172A] dark:text-[#F8FAFC]">
            Grammar Path
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-1">
            Complete every practice quiz to unlock the next stop.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] font-mono-num whitespace-nowrap">
          <span>
            {completedCount}/{GRAMMAR_MAP_SECTIONS.length} done
          </span>
          <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF]">
            <Star className="w-4 h-4 fill-current" />
            {totalStars}/{GRAMMAR_MAP_SECTIONS.length * 3}
          </span>
        </div>
      </header>

      <div
        className="relative w-full mx-auto rounded-[8px] border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] overflow-hidden"
        style={{ height: totalHeight }}
        role="list"
        aria-label="Grammar lessons path"
      >
        {/* Winding SVG connector trail */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 100 ${totalHeight}`}
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {pathSegments.map((seg) => (
            <path
              key={seg.key}
              d={seg.d}
              fill="none"
              vectorEffect="non-scaling-stroke"
              strokeWidth={seg.done ? 6 : 4}
              strokeDasharray={seg.done ? 'none' : '8 8'}
              strokeLinecap="round"
              className={
                seg.done
                  ? `stroke-[#0F766E] dark:stroke-[#2DD4BF] ${
                      seg.animateNext && !still ? 'transition-all duration-700' : ''
                    }`
                  : 'stroke-[#CBD5E1] dark:stroke-[#334155]'
              }
            />
          ))}
        </svg>

        {/* 14 Milestone Nodes */}
        {GRAMMAR_MAP_SECTIONS.map((sec, idx) => {
          const entry = progressMap[sec.id];
          const done = Boolean(entry?.completed);
          const unlocked = isSectionUnlocked(idx);
          const isCurrent = unlocked && idx === currentIndex && !done;
          const xPct = NODE_OFFSETS_PCT[idx] ?? 50;
          const yPx = 60 + idx * NODE_SPACING_PX;
          const labelRight = xPct < 55;

          return (
            <div
              key={sec.id}
              role="listitem"
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center"
              style={{ left: `${xPct}%`, top: `${yPx}px` }}
            >
              {/* Small animal avatar standing on the current node */}
              {isCurrent && (
                <div
                  aria-hidden="true"
                  className="absolute -top-10 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full overflow-hidden border-2 border-[#0F766E] bg-white dark:bg-[#1E293B]"
                  title={`${chosenAnimal.name} is here`}
                >
                  <AnimalInterviewScene animalId={chosenAnimal.id} portraitBust className="w-full h-full" />
                </div>
              )}

              <button
                ref={(el) => {
                  nodeRefs.current[sec.id] = el;
                }}
                type="button"
                onClick={() => openSection(sec, idx)}
                aria-label={`${sec.shortLabel} ${sec.title} — ${
                  done ? `completed with ${entry?.bestStars || 1} stars` : unlocked ? 'current lesson' : 'locked'
                }`}
                className={`relative w-16 h-16 rounded-full border-4 flex flex-col items-center justify-center cursor-pointer transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] ${
                  still ? '' : 'active:scale-95 hover:scale-105'
                } ${
                  done
                    ? 'bg-[#0F172A] border-[#0F766E] text-white dark:bg-[#0F766E] dark:border-[#5EEAD4]'
                    : unlocked
                      ? 'bg-[#0F766E] border-[#0F172A] text-white dark:border-white'
                      : 'bg-[#E2E8F0] border-[#94A3B8] text-[#64748B] dark:bg-[#1E293B] dark:border-[#475569] dark:text-[#64748B]'
                }`}
              >
                {unlocked ? (
                  <>
                    <span className="font-mono-num font-extrabold text-base leading-none">
                      {String(sec.order).padStart(2, '0')}
                    </span>
                    {done && (
                      <span className="flex items-center gap-0.5 mt-0.5" aria-hidden="true">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-2.5 h-2.5 ${
                              n <= (entry?.bestStars || 1)
                                ? 'fill-[#5EEAD4] text-[#5EEAD4]'
                                : 'text-white/30'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </>
                ) : (
                  <Lock className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              {/* Node label placed cleanly beside circle */}
              <div
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap ${
                  labelRight ? 'left-[74px] text-left' : 'right-[74px] text-right'
                }`}
              >
                <span className="block font-display font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  {sec.title}
                </span>
                <span className="block text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  {done ? 'Replay' : unlocked ? 'Start' : 'Locked'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
