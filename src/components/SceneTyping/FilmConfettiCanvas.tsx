import { useEffect, useRef } from 'react';
import { isLowEndDevice, prefersReducedMotion } from '@/src/utils/deviceCapabilities';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  isFilm: boolean;
}

const COLORS = ['#F2DFB6', '#D9931E', '#C83A28', '#2A6049', '#1D4ED8', '#F6F0E4'];

export function FilmConfettiCanvas({ burstKey }: { burstKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (burstKey <= 0 || prefersReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);
    const count = isLowEndDevice() ? 22 : 42;
    const startTime = performance.now();
    const durationMs = 1500;

    const pieces: ConfettiPiece[] = Array.from({ length: count }, (_, i) => {
      const fromLeft = i % 2 === 0;
      return {
        x: width * (fromLeft ? 0.25 + Math.random() * 0.2 : 0.55 + Math.random() * 0.2),
        y: height * (0.48 + Math.random() * 0.14),
        vx: (fromLeft ? 1 : -1) * (2.2 + Math.random() * 4.2) + (Math.random() - 0.5) * 3,
        vy: -(5.5 + Math.random() * 6.5),
        w: i % 4 === 0 ? 14 : 9,
        h: i % 4 === 0 ? 6 : 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        color: COLORS[i % COLORS.length],
        isFilm: i % 4 === 0,
      };
    });

    let rafId = 0;
    const draw = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      ctx.clearRect(0, 0, width, height);
      if (progress >= 1) return;

      const alpha = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;
      ctx.globalAlpha = alpha;

      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.rot += p.vrot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        if (p.isFilm) {
          ctx.fillStyle = '#121216';
          ctx.fillRect(-p.w / 2 + 2, -p.h / 2 + 1, 2, 1.5);
          ctx.fillRect(p.w / 2 - 4, -p.h / 2 + 1, 2, 1.5);
          ctx.fillRect(-p.w / 2 + 2, p.h / 2 - 2.5, 2, 1.5);
          ctx.fillRect(p.w / 2 - 4, p.h / 2 - 2.5, 2, 1.5);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [burstKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-40"
    />
  );
}
