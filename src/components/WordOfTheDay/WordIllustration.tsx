import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { WordSceneChunk } from '@/src/constants/illustratedWordBank';
import { useAppStore } from '@/src/store/useAppStore';

interface SceneProps {
  sceneId: string;
}

const LazySceneA = lazy(() =>
  import('./wordScenesA').then((m) => ({
    default: ({ sceneId }: SceneProps) => <>{m.WORD_SCENES_A[sceneId]?.() ?? null}</>,
  }))
);

const LazySceneB = lazy(() =>
  import('./wordScenesB').then((m) => ({
    default: ({ sceneId }: SceneProps) => <>{m.WORD_SCENES_B[sceneId]?.() ?? null}</>,
  }))
);

const LazySceneC = lazy(() =>
  import('./wordScenesC').then((m) => ({
    default: ({ sceneId }: SceneProps) => <>{m.WORD_SCENES_C[sceneId]?.() ?? null}</>,
  }))
);

const LazySceneD = lazy(() =>
  import('./wordScenesD').then((m) => ({
    default: ({ sceneId }: SceneProps) => <>{m.WORD_SCENES_D[sceneId]?.() ?? null}</>,
  }))
);

interface WordIllustrationProps {
  sceneId: string;
  chunk: WordSceneChunk;
  label: string;
  bgDay: string;
  bgNight: string;
  className?: string;
  eager?: boolean;
}

/**
 * Lazy-loaded, day/night-aware frame for each checked Word of the Day SVG scene.
 * Splits all 64 scenes into 4 code-split chunks so Home loads fast and Admin scrolls smoothly.
 */
export function WordIllustration({
  sceneId,
  chunk,
  label,
  bgDay,
  bgNight,
  className = '',
  eager = false,
}: WordIllustrationProps) {
  const theme = useAppStore((s) => s.theme);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(eager);

  useEffect(() => {
    if (eager || visible) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [eager, visible]);

  const bg = theme === 'dark' ? bgNight : bgDay;

  const fallback = (
    <div
      className="w-full h-full flex items-center justify-center animate-pulse"
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      <div className="w-16 h-16 rounded-full bg-white/40 dark:bg-white/10" />
    </div>
  );

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={label}
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-slate-900/10 dark:border-white/10 shadow-inner ${className}`}
      style={{ backgroundColor: bg }}
    >
      {visible ? (
        <Suspense fallback={fallback}>
          {chunk === 'a' && <LazySceneA sceneId={sceneId} />}
          {chunk === 'b' && <LazySceneB sceneId={sceneId} />}
          {chunk === 'c' && <LazySceneC sceneId={sceneId} />}
          {chunk === 'd' && <LazySceneD sceneId={sceneId} />}
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  );
}
