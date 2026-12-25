import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  Eye,
  History,
  KeyRound,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from '@/src/types';
import { DataService } from '@/src/services/DataService';
import { downloadJson, formatShortDate } from '@/src/utils/helpers';

interface AdminStudentsTabProps {
  students: User[];
  onRefresh: () => Promise<void>;
  onToast: (message: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function AdminStudentsTab({ students, onRefresh, onToast }: AdminStudentsTabProps) {
  const [query, setQuery] = useState('');
  const [noteTarget, setNoteTarget] = useState('');
  const [noteText, setNoteText] = useState('');

  const [progressStudent, setProgressStudent] = useState<User | null>(null);
  const [progressData, setProgressData] = useState<{
    reports: Array<{ id: string; topicType: string; overallScore: number; createdAt: string }>;
    quizAttempts: Array<{ id: string; quizTitle: string; accuracy: number; score: number; total: number; completedAt: string }>;
    sceneProgress: Array<{ levelId: string; bestAccuracy: number; stars: number; expertBestAccuracy: number; expertStars: number; attemptsCount: number }>;
  } | null>(null);
  const [progressLoading, setProgressLoading] = useState(false);

  const [pinStudent, setPinStudent] = useState<User | null>(null);
  const [newPin, setNewPin] = useState('');
  const [pinSaving, setPinSaving] = useState(false);

  const [deleteStudent, setDeleteStudent] = useState<User | null>(null);
  const [confirmName, setConfirmName] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [auditLogs, setAuditLogs] = useState<
    Array<{ id: string; adminId: string; action: string; targetUserId: string; targetUsername: string; createdAt: string }>
  >([]);

  const loadAudit = useCallback(async () => {
    try {
      const res = await DataService.getAdminAuditLog();
      setAuditLogs(res.logs || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.usernameKey.toLowerCase().includes(q) ||
        u.level.toLowerCase().includes(q) ||
        u.goal.toLowerCase().includes(q)
    );
  }, [query, students]);

  async function sendNote() {
    if (!noteTarget || !noteText.trim()) return;
    try {
      await DataService.sendTeacherNote(noteTarget, noteText.trim());
      setNoteText('');
      onToast('Encouragement note sent!', 'success');
    } catch {
      onToast('Could not send note.', 'error');
    }
  }

  async function openProgress(u: User) {
    setProgressStudent(u);
    setProgressData(null);
    setProgressLoading(true);
    try {
      const res = await DataService.getAdminStudentProgress(u.id);
      setProgressData({
        reports: res.reports || [],
        quizAttempts: res.quizAttempts || [],
        sceneProgress: res.sceneProgress || [],
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not load student progress.', 'error');
    } finally {
      setProgressLoading(false);
    }
  }

  async function exportStudent(u: User) {
    try {
      const res = await DataService.getAdminStudentProgress(u.id);
      downloadJson(`hilodude-student-${u.usernameKey}.json`, res);
      onToast(`Exported ${u.displayName}.`, 'success');
    } catch {
      onToast('Could not export student data.', 'error');
    }
  }

  async function submitResetPin() {
    if (!pinStudent) return;
    if (!/^\d{4}$/.test(newPin.trim())) {
      onToast('Enter a 4-digit PIN.', 'warning');
      return;
    }
    setPinSaving(true);
    try {
      await DataService.resetAdminStudentPin(pinStudent.id, newPin.trim());
      onToast(`PIN reset for ${pinStudent.displayName}. Active sessions signed out.`, 'success');
      setPinStudent(null);
      setNewPin('');
      await loadAudit();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not reset PIN.', 'error');
    } finally {
      setPinSaving(false);
    }
  }

  async function toggleDisable(u: User) {
    const nextDisabled = !u.disabled;
    try {
      await DataService.setAdminStudentDisabled(u.id, nextDisabled);
      onToast(
        nextDisabled ? `${u.displayName} disabled and signed out.` : `${u.displayName} re-enabled.`,
        'success'
      );
      await onRefresh();
      await loadAudit();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not update account status.', 'error');
    }
  }

  async function confirmDeleteStudent() {
    if (!deleteStudent) return;
    setDeleting(true);
    try {
      await DataService.deleteAdminStudent(deleteStudent.id, confirmName.trim());
      onToast(`Deleted ${deleteStudent.displayName} and all linked records.`, 'success');
      setDeleteStudent(null);
      setConfirmName('');
      await onRefresh();
      await loadAudit();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not delete student.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const canConfirmDelete = Boolean(
    deleteStudent &&
      (confirmName.trim().toLowerCase() === deleteStudent.displayName.trim().toLowerCase() ||
        confirmName.trim().toLowerCase() === deleteStudent.usernameKey.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* Send Encouragement Note */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h3 className="font-display font-bold text-lg">Send Encouragement Note</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={noteTarget}
            onChange={(e) => setNoteTarget(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="">Pick student...</option>
            {students.map((u) => (
              <option key={u.id} value={u.id}>{u.displayName}</option>
            ))}
          </select>
          <input
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Write a warm encouraging message..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <button
            type="button"
            onClick={() => void sendNote()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
          >
            Send
          </button>
        </div>
      </div>

      {/* Search bar + count */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students by name, level, or goal..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {filtered.length} of {students.length} student{students.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Student Management Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/70 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Level</th>
              <th className="p-4">XP / Streak</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  {students.length === 0 ? 'No students yet.' : 'No students match your search.'}
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} className={u.disabled ? 'opacity-65 bg-slate-50/60 dark:bg-slate-800/20' : ''}>
                  <td className="p-4">
                    <p className="font-semibold">{u.displayName}</p>
                    <p className="text-[11px] text-slate-500 font-mono">{u.usernameKey}</p>
                  </td>
                  <td className="p-4 capitalize">{u.level} · {u.goal}</td>
                  <td className="p-4 font-mono-num">{u.xp} XP · {u.streak}d</td>
                  <td className="p-4">
                    {u.disabled ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        <Ban className="w-3 h-3" /> Disabled
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => void openProgress(u)}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPinStudent(u);
                          setNewPin('');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" /> PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleDisable(u)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" /> {u.disabled ? 'Enable' : 'Disable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void exportStudent(u)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                        title="Export student JSON"
                        aria-label={`Export ${u.displayName}`}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteStudent(u);
                          setConfirmName('');
                        }}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="Delete student"
                        aria-label={`Delete ${u.displayName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Audit Log */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h4 className="font-display font-bold text-base flex items-center gap-2">
          <History className="w-4 h-4 text-slate-500" />
          Recent Admin Audit Log
        </h4>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No student admin actions recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                <span>
                  <strong className="uppercase text-indigo-600 dark:text-indigo-400">{log.action.replace(/_/g, ' ')}</strong>
                  {' · '}
                  <span>{log.targetUsername || log.targetUserId}</span>
                </span>
                <span className="text-slate-500 font-mono-num shrink-0">{formatShortDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Progress Modal */}
      {progressStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setProgressStudent(null)}>
          <div
            className="w-full max-w-xl max-h-[85dvh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-display font-bold text-xl">{progressStudent.displayName}</h4>
                <p className="text-xs text-slate-500 capitalize">
                  {progressStudent.level} · {progressStudent.xp} XP · {progressStudent.streak}d streak
                </p>
              </div>
              <button type="button" onClick={() => setProgressStudent(null)} className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {progressLoading || !progressData ? (
              <p className="text-sm text-slate-500 py-6 text-center">Loading progress…</p>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <p className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Scene Typing ({progressData.sceneProgress.length})
                  </p>
                  {progressData.sceneProgress.length === 0 ? (
                    <p className="text-slate-500">No scenes played yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {progressData.sceneProgress.map((sp) => (
                        <div key={sp.levelId} className="flex justify-between rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2">
                          <span className="font-semibold">{sp.levelId}</span>
                          <span className="font-mono-num">
                            Easy {sp.bestAccuracy}% ({sp.stars}★) · Expert {sp.expertBestAccuracy}% ({sp.expertStars}★)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Interviews ({progressData.reports.length})
                  </p>
                  {progressData.reports.length === 0 ? (
                    <p className="text-slate-500">No interviews completed yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {progressData.reports.slice(0, 8).map((r) => (
                        <div key={r.id} className="flex justify-between rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2">
                          <span className="capitalize">{r.topicType} · {formatShortDate(r.createdAt)}</span>
                          <span className="font-mono-num font-bold">{r.overallScore}/100</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Quizzes ({progressData.quizAttempts.length})
                  </p>
                  {progressData.quizAttempts.length === 0 ? (
                    <p className="text-slate-500">No quizzes attempted yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {progressData.quizAttempts.slice(0, 8).map((q) => (
                        <div key={q.id} className="flex justify-between rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2">
                          <span>{q.quizTitle}</span>
                          <span className="font-mono-num font-bold">{q.score}/{q.total} ({q.accuracy}%)</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reset PIN Modal */}
      {pinStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPinStudent(null)}>
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-display font-bold text-lg">Reset PIN — {pinStudent.displayName}</h4>
            <p className="text-xs text-slate-500">
              Sets a new 4-digit PIN and signs out any active sessions for this student.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="New 4-digit PIN"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-lg font-mono tracking-[0.4em]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPinStudent(null)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                disabled={pinSaving || newPin.length !== 4}
                onClick={() => void submitResetPin()}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
              >
                {pinSaving ? 'Saving…' : 'Reset PIN'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Modal requiring typed username */}
      {deleteStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setDeleteStudent(null)}>
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-display font-bold text-lg text-rose-600">Delete student account?</h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              This permanently removes <strong>{deleteStudent.displayName}</strong>, ends all sessions, and deletes every linked record in one transaction. Type <strong>{deleteStudent.displayName}</strong> to confirm.
            </p>
            <input
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={deleteStudent.displayName}
              className="w-full px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteStudent(null)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                disabled={!canConfirmDelete || deleting}
                onClick={() => void confirmDeleteStudent()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {deleting ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
