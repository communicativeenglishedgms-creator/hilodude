import { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import type { SafetyReportItem } from '@/src/types';
import { DataService } from '@/src/services/DataService';
import { useAppStore } from '@/src/store/useAppStore';
import { formatShortDate } from '@/src/utils/helpers';

export function AdminSafetyReportsTab() {
  const { pushToast } = useAppStore();
  const [reports, setReports] = useState<SafetyReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const res = await DataService.getAdminSafetyReports();
        setReports(res.reports || []);
      } catch (err) {
        pushToast((err as Error)?.message || 'Could not load safety reports.', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [pushToast]);

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4">
      <h3 className="font-display font-bold text-xl flex items-center gap-2">
        <Flag className="w-5 h-5 text-rose-600" /> Safety Reports ({reports.length})
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Learner-flagged AI or NPC replies submitted using the Report button during interviews and real-life scenarios.
      </p>
      {loading ? (
        <p className="text-sm text-slate-500">Loading reports...</p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-slate-500">No flagged replies. Everything looks safe!</p>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/25 p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-rose-700 dark:text-rose-300">{r.reason}</span>
                <span className="text-slate-500">{r.context} · {formatShortDate(r.createdAt)}</span>
              </div>
              <p className="text-sm italic text-slate-800 dark:text-slate-200">“{r.messageText}”</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
