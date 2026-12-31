import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/src/store/useAppStore';
import studyRoomStill from '@/src/assets/images/study_room_still_1798705543766.jpg';

const LazyStudyRoomCanvas = lazy(() =>
  import('@/src/components/HomeStudyRoom/StudyRoomCanvas').then((m) => ({
    default: m.StudyRoomCanvas,
  })),
);

function shouldStartWithStillImage(reducedMotion: boolean): boolean {
  if (typeof window === 'undefined') return true;
  if (reducedMotion) return true;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;

  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return true;
  }

  return false;
}

export function HomePage() {
  const {
    user,
    reducedMotion,
    setRoute,
    setInterviewStartPhase,
    setWorldMode,
  } = useAppStore();

  const scrollProgressRef = useRef(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [mount3d, setMount3d] = useState(false);
  const [forceStill, setForceStill] = useState(false);

  const handleFallbackToStill = useCallback(() => {
    setForceStill(true);
    setMount3d(false);
  }, []);

  useEffect(() => {
    const updateScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      scrollProgressRef.current = Math.max(0, Math.min(1, -rect.top / totalScroll));
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  // Paint headings and buttons first; lazily mount 3D only when device conditions allow.
  useEffect(() => {
    if (forceStill || shouldStartWithStillImage(reducedMotion)) {
      setMount3d(false);
      return;
    }

    let cancelled = false;
    const start = () => {
      if (!cancelled) setMount3d(true);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(start, { timeout: 600 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timer = window.setTimeout(start, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reducedMotion, forceStill]);

  if (!user) return null;

  function openRealLifeTalk() {
    setWorldMode('talk');
    setInterviewStartPhase('reallife');
    setRoute('interview');
  }

  function openInterviewPractice() {
    setWorldMode('interview');
    setInterviewStartPhase('setup');
    setRoute('interview');
  }

  function openTamilZone() {
    setWorldMode('tamil');
    setRoute('tamil-zone');
  }

  const sections = [
    {
      id: 'introduction',
      heading: 'Clear English for study and work',
      body: 'Practise calm, structured speaking in a quiet environment designed for daily progress.',
      actionLabel: 'Start speaking',
      onAction: openRealLifeTalk,
    },
    {
      id: 'real-life-talk',
      heading: 'Real-Life Talk',
      body: 'Rehearse everyday conversations across workplaces, travel, clinics, and public offices.',
      actionLabel: 'Explore scenarios',
      onAction: openRealLifeTalk,
    },
    {
      id: 'interview-practice',
      heading: 'Interview practice',
      body: 'Answer formal academic and job interview questions by speaking aloud or typing.',
      actionLabel: 'Enter interview',
      onAction: openInterviewPractice,
    },
    {
      id: 'tamil-zone',
      heading: 'Learn English through Tamil',
      body: 'Move steadily from familiar Tamil expressions to natural English sentences.',
      tamilLine: 'தமிழ் வழியாக ஆங்கிலம் கற்றுக்கொள்ளுங்கள்',
      actionLabel: 'Open Tamil zone',
      onAction: openTamilZone,
    },
  ];

  return (
    <div ref={trackRef} className="home-study-scope relative w-full">
      {/* Calm golden-hour still image shown immediately; lazy 3D study room mounts over it when supported */}
      <div className="fixed inset-0 w-full h-[100svh] z-0 pointer-events-none bg-[#F7F3EC]">
        <img
          src={studyRoomStill}
          alt="Quiet study room with a wooden desk, closed book, open notebook, and fountain pen in soft evening sunlight"
          className="w-full h-full object-cover object-center"
          referrerPolicy="no-referrer"
          decoding="async"
        />
        {mount3d && !forceStill && (
          <div className="absolute inset-0 w-full h-full">
            <Suspense fallback={null}>
              <LazyStudyRoomCanvas
                scrollProgressRef={scrollProgressRef}
                reducedMotion={reducedMotion}
                onFallbackToStill={handleFallbackToStill}
              />
            </Suspense>
          </div>
        )}
      </div>

      {/* Four calm full-viewport sections: rendered immediately, plain formal English, one button each */}
      <div className="relative z-10 w-full">
        {sections.map((section, idx) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="min-h-[100svh] w-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-14 flex flex-col justify-start pt-24 sm:pt-28 md:justify-center md:pt-16 pb-20"
          >
            <div className="max-w-[27rem] sm:max-w-[30rem] space-y-5 text-left">
              {idx === 0 ? (
                <h1
                  id={`${section.id}-title`}
                  className="font-semibold text-[2.25rem] sm:text-[3rem] lg:text-[3.5rem] leading-[1.12] text-[#142640]"
                >
                  {section.heading}
                </h1>
              ) : (
                <h2
                  id={`${section.id}-title`}
                  className="font-semibold text-[2rem] sm:text-[2.65rem] lg:text-[3.1rem] leading-[1.14] text-[#142640]"
                >
                  {section.heading}
                </h2>
              )}

              <p className="text-[1.05rem] sm:text-[1.15rem] font-normal leading-[1.6] text-[#24364F]">
                {section.body}
              </p>

              {section.tamilLine && (
                <p className="font-tamil text-[1.02rem] sm:text-[1.1rem] font-medium leading-[1.6] text-[#24364F]">
                  {section.tamilLine}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={section.onAction}
                  className="home-study-btn min-h-[48px] px-7 text-[1rem]"
                >
                  {section.actionLabel}
                </button>
              </div>
            </div>

            {idx === sections.length - 1 && (
              <footer className="mt-16 md:mt-24 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-[#24364F] pb-8 lg:pb-0">
                <button
                  type="button"
                  onClick={() => setRoute('learn')}
                  className="hover:text-[#142640] underline-offset-4 hover:underline cursor-pointer"
                >
                  Learn
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('practice')}
                  className="hover:text-[#142640] underline-offset-4 hover:underline cursor-pointer"
                >
                  Practice
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('scene-typing')}
                  className="hover:text-[#142640] underline-offset-4 hover:underline cursor-pointer"
                >
                  Cinema
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('progress')}
                  className="hover:text-[#142640] underline-offset-4 hover:underline cursor-pointer"
                >
                  Progress
                </button>
              </footer>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
