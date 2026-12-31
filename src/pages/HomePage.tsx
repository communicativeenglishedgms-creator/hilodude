import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/src/store/useAppStore';
import { FilmSetCanvas, type FilmSetHandle } from '@/src/components/HomeFilmSet/FilmSetCanvas';

/**
 * Redesigned HILO DUDE home page — one continuous golden-hour animated 3D film set.
 * Scrolling glides a single camera through four places:
 *   Welcome -> Real-Life Talk -> Interview practice -> Learn English through Tamil.
 * Fonts: Baloo 2 (headings) and Nunito (body). Accent: #1D4ED8.
 * Text sits directly over open sunlit space with zero cards, borders, tags, or pills.
 */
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
  const sceneRef = useRef<FilmSetHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [glbStatus, setGlbStatus] = useState<string | null>(null);
  const [draggingGlb, setDraggingGlb] = useState(false);

  const handleGlbStatus = useCallback((msg: string | null) => {
    setGlbStatus(msg);
  }, []);

  useEffect(() => {
    const updateScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / totalScroll));
      scrollProgressRef.current = progress;
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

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

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    await sceneRef.current?.loadBearGlb(file);
  }

  const sections = [
    {
      id: 'welcome',
      heading: 'Speak English with confidence',
      body: `Hi ${user.displayName}. Meet your bear coach beside the mic and practise everyday speaking at your own pace.`,
      actionLabel: 'Start speaking',
      onAction: openRealLifeTalk,
    },
    {
      id: 'real-life-talk',
      heading: 'Real-Life Talk',
      body: 'Step into familiar places like a tea stall, bus stop, clinic, and grocery shop with natural replies.',
      actionLabel: 'Open Real-Life Talk',
      onAction: openRealLifeTalk,
    },
    {
      id: 'interview-practice',
      heading: 'Interview practice',
      body: 'Sit at the desk and answer job, college, and HR questions out loud or by typing.',
      actionLabel: 'Enter interview',
      onAction: openInterviewPractice,
    },
    {
      id: 'tamil-zone',
      heading: 'Learn English through Tamil',
      body: 'Build clear English sentences starting from familiar Tamil phrases, with slow audio whenever you need it.',
      actionLabel: 'Open Tamil zone',
      onAction: openTamilZone,
    },
  ];

  return (
    <div
      ref={trackRef}
      className="home-film-scope relative w-full"
      onDragOver={(e) => {
        e.preventDefault();
        if (!draggingGlb) setDraggingGlb(true);
      }}
      onDragLeave={() => setDraggingGlb(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDraggingGlb(false);
        const file = e.dataTransfer.files?.[0];
        if (file && /\.(glb|gltf)$/i.test(file.name)) {
          void handleFileSelect(file);
        }
      }}
    >
      {/* Full-bleed sticky 3D animated film-set canvas (or golden-hour still image if WebGL is unavailable) */}
      <div className="fixed inset-0 w-full h-[100svh] z-0 pointer-events-none bg-[#F6E7CF]">
        <FilmSetCanvas
          ref={sceneRef}
          scrollProgressRef={scrollProgressRef}
          reducedMotion={reducedMotion}
          onGlbStatus={handleGlbStatus}
        />
      </div>

      {/* Subtle screen-reader drag notice when dropping a GLB bear model */}
      {draggingGlb && (
        <div
          aria-live="polite"
          className="fixed inset-x-0 bottom-20 lg:bottom-8 z-30 flex justify-center pointer-events-none px-4"
        >
          <p className="home-film-text-read text-base font-bold text-[#1D4ED8]">
            Drop your rigged bear GLB file to place it beside the mic
          </p>
        </div>
      )}

      {/* Four full-viewport scroll story sections sitting directly on the sunlit scene */}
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
                  className="home-film-text-read font-extrabold text-[2.6rem] sm:text-[3.5rem] lg:text-[4rem] leading-[1.06] text-[#261810]"
                >
                  {section.heading}
                </h1>
              ) : (
                <h2
                  id={`${section.id}-title`}
                  className="home-film-text-read font-extrabold text-[2.35rem] sm:text-[3.1rem] lg:text-[3.5rem] leading-[1.08] text-[#261810]"
                >
                  {section.heading}
                </h2>
              )}

              <p className="home-film-text-read text-[1.05rem] sm:text-[1.18rem] font-semibold leading-[1.55] text-[#352318]">
                {section.body}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={section.onAction}
                  className="home-film-btn min-h-[52px] px-7 text-[1rem] sm:text-[1.05rem]"
                >
                  {section.actionLabel}
                </button>
              </div>
            </div>

            {/* Quiet footer links on the final stop so every route stays reachable without clutter */}
            {idx === sections.length - 1 && (
              <footer className="mt-16 md:mt-24 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-bold text-[#352318] home-film-text-read pb-8 lg:pb-0">
                <button
                  type="button"
                  onClick={() => setRoute('learn')}
                  className="hover:text-[#1D4ED8] cursor-pointer"
                >
                  Learn
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('practice')}
                  className="hover:text-[#1D4ED8] cursor-pointer"
                >
                  Practice
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('scene-typing')}
                  className="hover:text-[#1D4ED8] cursor-pointer"
                >
                  Cinema
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('progress')}
                  className="hover:text-[#1D4ED8] cursor-pointer"
                >
                  Progress
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="hover:text-[#1D4ED8] cursor-pointer"
                >
                  Load bear GLB
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  className="sr-only"
                  aria-label="Upload a rigged bear GLB model"
                  onChange={(e) => {
                    void handleFileSelect(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {glbStatus && (
                  <span role="status" className="text-[#1D4ED8]">
                    {glbStatus}
                  </span>
                )}
              </footer>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
