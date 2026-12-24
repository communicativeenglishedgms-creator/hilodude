import { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import type { Report } from '@/src/types';
import { getStudioGardenContribution, loadStudioState } from '@/src/utils/speakingStudioStore';

interface SkillGardenProps {
  reports: Report[];
}

interface PlantSpec {
  id: string;
  label: string;
  valueText: string;
  growth: number; // 0..1
  petalColor: string;
  scored: boolean;
}

export function SkillGarden({ reports }: SkillGardenProps) {
  const [studio, setStudio] = useState(() => loadStudioState());

  useEffect(() => {
    const sync = () => setStudio(loadStudioState());
    window.addEventListener('hilodude:studio-updated', sync);
    return () => window.removeEventListener('hilodude:studio-updated', sync);
  }, []);

  const gardenBoost = getStudioGardenContribution(studio);
  const latest = reports[0];

  const avgNum = (getter: (r: Report) => number | null | undefined): number | null => {
    const vals = reports
      .slice(0, 5)
      .map(getter)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    if (vals.length === 0) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  };

  const hasLatestData = Boolean(latest && (latest.avgAnswerWords > 0 || latest.overallScore > 0));
  const fluency = hasLatestData ? avgNum((r) => r.scores.fluency) : null;
  const understanding = hasLatestData ? avgNum((r) => r.scores.relevance) : null;
  const vocabulary = hasLatestData ? avgNum((r) => r.scores.vocabulary) : null;
  const pausesAvg = hasLatestData ? avgNum((r) => r.pauses) : null;
  const fillersAvg = hasLatestData
    ? avgNum((r) => Object.values(r.fillerWords || {}).reduce((a, b) => a + b, 0))
    : null;

  const plants: PlantSpec[] = [
    {
      id: 'fluency',
      label: 'Fluency',
      valueText: fluency !== null ? `${fluency.toFixed(1)}/10` : gardenBoost.fluencySessions > 0 ? `${gardenBoost.fluencySessions} practice` : 'Not scored yet',
      growth: fluency !== null ? Math.min(1, Math.max(0.12, fluency / 10)) : gardenBoost.growth.fluency / 10,
      petalColor: '#10B981',
      scored: fluency !== null || gardenBoost.fluencySessions > 0,
    },
    {
      id: 'understanding',
      label: 'Understanding',
      valueText: understanding !== null ? `${understanding.toFixed(1)}/10` : gardenBoost.understandingSessions > 0 ? `${gardenBoost.understandingSessions} practice` : 'Not scored yet',
      growth: understanding !== null ? Math.min(1, Math.max(0.12, understanding / 10)) : gardenBoost.growth.understanding / 10,
      petalColor: '#3B82F6',
      scored: understanding !== null || gardenBoost.understandingSessions > 0,
    },
    {
      id: 'pauses',
      label: 'Steady Pauses',
      valueText: pausesAvg !== null ? `${pausesAvg.toFixed(1)} avg` : gardenBoost.pausesSessions > 0 ? `${gardenBoost.pausesSessions} practice` : 'Not scored yet',
      growth: pausesAvg !== null ? Math.min(1, Math.max(0.15, 1 - pausesAvg / 12)) : gardenBoost.growth.pauses / 10,
      petalColor: '#F59E0B',
      scored: pausesAvg !== null || gardenBoost.pausesSessions > 0,
    },
    {
      id: 'fillers',
      label: 'Few Fillers',
      valueText: fillersAvg !== null ? `${fillersAvg.toFixed(1)} avg` : gardenBoost.fillersSessions > 0 ? `${gardenBoost.fillersSessions} practice` : 'Not scored yet',
      growth: fillersAvg !== null ? Math.min(1, Math.max(0.15, 1 - fillersAvg / 10)) : gardenBoost.growth.fillers / 10,
      petalColor: '#EC4899',
      scored: fillersAvg !== null || gardenBoost.fillersSessions > 0,
    },
    {
      id: 'vocabulary',
      label: 'Vocabulary',
      valueText: vocabulary !== null ? `${vocabulary.toFixed(1)}/10` : gardenBoost.vocabSessions > 0 ? `${gardenBoost.vocabSessions} practice` : 'Not scored yet',
      growth: vocabulary !== null ? Math.min(1, Math.max(0.12, vocabulary / 10)) : gardenBoost.growth.vocabulary / 10,
      petalColor: '#8B5CF6',
      scored: vocabulary !== null || gardenBoost.vocabSessions > 0,
    },
  ];

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Sprout className="w-5 h-5 text-emerald-600" /> Your Skill Garden
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Interviews and all 15 Speaking Studio activities water your garden. {gardenBoost.totalSessions > 0 ? `(${gardenBoost.totalFeaturesTried}/15 activities tried)` : ''}
          </p>
        </div>
      </div>

      {/* Layered SVG Garden */}
      <div className="rounded-2xl overflow-hidden border border-emerald-200 dark:border-emerald-900 bg-gradient-to-b from-sky-100 via-emerald-50 to-amber-100/70 dark:from-slate-800 dark:via-emerald-950/40 dark:to-stone-900">
        <svg viewBox="0 0 600 185" className="w-full h-44 sm:h-48" role="img" aria-label="Skill garden showing growth for fluency, understanding, pauses, fillers, and vocabulary">
          {/* Warm Sun */}
          <circle cx="535" cy="38" r="22" fill="#FDE047" opacity="0.85" />
          {/* Soil Strip */}
          <rect x="0" y="148" width="600" height="37" fill="#78350F" opacity="0.85" />
          <rect x="0" y="144" width="600" height="8" fill="#16A34A" opacity="0.7" />

          {plants.map((p, i) => {
            const x = 68 + i * 116;
            const stemHeight = p.scored ? 22 + p.growth * 72 : 10;
            const topY = 148 - stemHeight;
            return (
              <g key={p.id}>
                {/* Stem */}
                <line
                  x1={x}
                  y1={148}
                  x2={x}
                  y2={topY}
                  stroke={p.scored ? '#15803D' : '#94A3B8'}
                  strokeWidth={p.scored ? 5 : 3}
                  strokeLinecap="round"
                />
                {/* Leaves */}
                {p.scored && p.growth > 0.2 && (
                  <>
                    <ellipse cx={x - 10} cy={148 - stemHeight * 0.45} rx="9" ry="4.5" transform={`rotate(-25 ${x - 10} ${148 - stemHeight * 0.45})`} fill="#22C55E" />
                    <ellipse cx={x + 10} cy={148 - stemHeight * 0.55} rx="9" ry="4.5" transform={`rotate(25 ${x + 10} ${148 - stemHeight * 0.55})`} fill="#16A34A" />
                  </>
                )}
                {/* Blossom or Seed */}
                {p.scored ? (
                  <g transform={`translate(${x} ${topY})`}>
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <circle
                        key={deg}
                        cx={Math.cos((deg * Math.PI) / 180) * (7 + p.growth * 4)}
                        cy={Math.sin((deg * Math.PI) / 180) * (7 + p.growth * 4)}
                        r={5 + p.growth * 3}
                        fill={p.petalColor}
                      />
                    ))}
                    <circle cx="0" cy="0" r={4 + p.growth * 2} fill="#FEF08A" />
                  </g>
                ) : (
                  <circle cx={x} cy={topY} r="5" fill="#CBD5E1" />
                )}
                <text x={x} y="169" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Numeric Readouts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
        {plants.map((p) => (
          <div key={p.id} className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{p.label}</p>
            <p className={`mt-1 text-sm font-extrabold font-mono-num ${p.scored ? 'text-slate-900 dark:text-white' : 'text-slate-400 text-xs'}`}>
              {p.valueText}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
