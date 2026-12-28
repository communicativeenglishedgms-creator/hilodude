import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Clapperboard,
  Download,
  Flag,
  FlaskConical,
  Inbox,
  LogOut,
  MessageSquarePlus,
  Plus,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  AlertTriangle,
  Upload,
} from 'lucide-react';
import type { AdminTab, AppSettings, BuddyId, CustomInterviewQuestion, StudentLevel } from '@/src/types';
import { BUDDY_LIST, JUDGES } from '@/src/constants/config';
import { SIDE_CHARACTER_META } from '@/src/components/Avatar/SideCharacters';
import { getRankForLevel } from '@/src/constants/progression';
import { DataService, type AdminOverviewResponse, type ServerCapabilities } from '@/src/services/DataService';
import { AIService } from '@/src/services/AIService';
import { useAppStore } from '@/src/store/useAppStore';
import { QuizBuilderTab } from '@/src/components/AdminPanel/QuizBuilderTab';
import { SceneLevelEditorTab } from '@/src/components/AdminPanel/SceneLevelEditorTab';
import { PYQManagerTab } from '@/src/components/AdminPanel/PYQManagerTab';
import { AdminTestingLab } from '@/src/components/Admin/AdminTestingLab';
import { AdminSafetyReportsTab } from '@/src/components/Admin/AdminHrAndSafetyTabs';
import { AdminStudentsTab } from '@/src/components/AdminPanel/AdminStudentsTab';
import { PortraitCalibrationPanel } from '@/src/components/Admin/PortraitCalibrationPanel';
import { Ananya3DAdminPanel } from '@/src/components/Admin/Ananya3DAdminPanel';
import { downloadCsv, downloadJson, formatInterviewLabel, formatShortDate, uid } from '@/src/utils/helpers';

const TABS: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'users', label: 'Students', icon: Users },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'weak-areas', label: 'Weak Areas', icon: AlertTriangle },
  { id: 'quizzes', label: 'Quizzes', icon: BookOpen },
  { id: 'scene-levels', label: 'Scene Levels', icon: Clapperboard },
  { id: 'pyq', label: 'PYQ Bank', icon: Upload },
  { id: 'questions', label: 'Questions', icon: MessageSquarePlus },
  { id: 'inbox', label: 'Shared Reports', icon: Inbox },
  { id: 'safety', label: 'Safety Reports', icon: Flag },
  { id: 'testing-lab', label: 'Testing Lab', icon: FlaskConical },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export function AdminPage() {
  const { logout, pushToast, setSettings } = useAppStore();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [caps, setCaps] = useState<ServerCapabilities | null>(null);
  const [testingAI, setTestingAI] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{
    ok: boolean;
    configured: boolean;
    provider: string;
    model: string;
    httpStatus?: number;
    latencyMs: number;
    reply?: string;
    error?: string;
  } | null>(null);
  const [testingVoiceId, setTestingVoiceId] = useState<string | null>(null);
  const [prewarmingVoices, setPrewarmingVoices] = useState(false);
  const [prewarmResult, setPrewarmResult] = useState<{
    ok: boolean;
    generated: number;
    cached: number;
    failed: number;
  } | null>(null);
  const [portraitChecks, setPortraitChecks] = useState<
    Record<string, 'checking' | 'ok' | 'missing'>
  >({
    ananya: 'checking',
    rohan: 'checking',
    nandhini: 'checking',
    karthik: 'checking',
  });
  const [voiceTestResults, setVoiceTestResults] = useState<
    Record<
      string,
      { ok: boolean; status: number; elapsedMs: number; bytes?: number; model: string; voiceVarName: string; error?: string }
    >
  >({});
  const [loading, setLoading] = useState(true);

  const [aiWeakSummary, setAiWeakSummary] = useState('');

  // Custom question form
  const [cqText, setCqText] = useState('');
  const [cqFollowUp, setCqFollowUp] = useState('');
  const [cqIdeal, setCqIdeal] = useState('');
  const [cqLevel, setCqLevel] = useState<StudentLevel | 'all'>('all');

  // Settings form
  const [draftSettings, setDraftSettings] = useState<AppSettings | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [res, capRes] = await Promise.all([
        DataService.getAdminOverview(),
        DataService.getCapabilities().catch(() => null),
      ]);
      setData(res);
      setCaps(capRes);
      setDraftSettings(res.settings);
      // Probe public interviewer portrait PNGs in the browser so Admin sees missing files accurately on Vercel CDN
      (['ananya', 'rohan', 'nandhini', 'karthik'] as const).forEach((slug) => {
        const probe = new Image();
        probe.onload = () => {
          setPortraitChecks((prev) => ({
            ...prev,
            [slug]: probe.naturalWidth >= 16 ? 'ok' : 'missing',
          }));
        };
        probe.onerror = () => {
          setPortraitChecks((prev) => ({ ...prev, [slug]: 'missing' }));
        };
        probe.src = `/assets/interview/${slug}.png`;
      });
      setSettings(res.settings);
    } catch {
      pushToast('Failed to load admin overview.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast, setSettings]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function addCustomQuestion() {
    if (!cqText.trim()) return;
    const item: CustomInterviewQuestion = {
      id: uid('cq'),
      level: cqLevel,
      topicType: 'english',
      subject: '',
      question: cqText.trim(),
      followUp: cqFollowUp.trim(),
      idealNote: cqIdeal.trim(),
      active: true,
      createdAt: new Date().toISOString(),
    };
    try {
      await DataService.saveCustomQuestion(item);
      setCqText('');
      setCqFollowUp('');
      setCqIdeal('');
      await loadOverview();
      pushToast('Custom question added!', 'success');
    } catch {
      pushToast('Could not save question.', 'error');
    }
  }

  async function deleteCQ(id: string) {
    try {
      await DataService.deleteCustomQuestion(id);
      await loadOverview();
    } catch {
      pushToast('Could not remove question.', 'error');
    }
  }

  async function saveAdminSettings() {
    if (!draftSettings) return;
    try {
      const res = await DataService.saveSettings(draftSettings);
      setSettings(res.settings);
      pushToast('Settings saved to database!', 'success');
    } catch {
      pushToast('Could not save settings.', 'error');
    }
  }

  function handleBuddyImageUpload(buddyId: BuddyId, file: File | null) {
    if (!file || !draftSettings) return;
    if (file.size > 1_200_000) {
      pushToast('Please pick an image smaller than 1.2 MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      const rest = (draftSettings.customBuddies || []).filter((c) => c.buddyId !== buddyId);
      setDraftSettings({
        ...draftSettings,
        customBuddies: [...rest, { buddyId, imageUrl: url }],
      });
    };
    reader.readAsDataURL(file);
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FC] dark:bg-[#0B1120]">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const avgScore = data.reports.length
    ? Math.round(data.reports.reduce((a, b) => a + b.overallScore, 0) / data.reports.length)
    : 0;
  const avgQuiz = data.attempts.length
    ? Math.round(data.attempts.reduce((a, b) => a + b.accuracy, 0) / data.attempts.length)
    : 0;
  const sharedReports = data.reports.filter((r) => r.sharedWithTeacher);

  const mistakeCounts: Record<string, number> = {};
  for (const r of data.reports) {
    for (const m of r.mistakes || []) {
      mistakeCounts[m.type] = (mistakeCounts[m.type] || 0) + 1;
    }
  }
  const topMistakes = Object.entries(mistakeCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          <span className="font-display font-bold text-lg">HILODUDE Admin Console</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadJson('hilodude-export.json', data)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> JSON
          </button>
          <button
            onClick={() =>
              downloadCsv(
                'hilodude-students.csv',
                ['Name', 'Level', 'Goal', 'XP', 'Streak'],
                data.users.map((u) => [u.displayName, u.level, u.goal, u.xp, u.streak])
              )
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-sm font-semibold"
          >
            <LogOut className="w-4 h-4" /> Exit
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ['Students', data.users.length],
                ['Interviews', data.reports.length],
                ['Avg Score', data.reports.length ? `${avgScore}/100` : '—'],
                ['Avg Quiz', data.attempts.length ? `${avgQuiz}%` : '—'],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
                  <p className="font-display font-bold text-3xl font-mono-num mt-1">{val}</p>
                </div>
              ))}
            </div>
            {/* Today's API Usage Counters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                ['Gemini calls today', data.usageToday?.geminiCallsToday ?? 0],
                ['Fish Audio calls today', data.usageToday?.fishCallsToday ?? 0],
                ['Voice cache hits today', data.usageToday?.fishCacheHitsToday ?? 0],
                [
                  'AI interviews today',
                  `${data.usageToday?.aiInterviewsToday ?? 0} (limit ${data.settings?.dailyAiInterviewLimit ?? 2}/user)`,
                ],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
                  <p className="font-display font-bold text-xl font-mono-num mt-1">{val}</p>
                </div>
              ))}
            </div>
            {/* Admin-Only Diagnostics: Last Interview Reply (Gemini vs Scripted) & Portrait Check */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Last Interview Reply</p>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      data.lastAiTurn?.source === 'gemini'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {data.lastAiTurn
                      ? data.lastAiTurn.source === 'gemini'
                        ? 'Gemini'
                        : 'Scripted'
                      : 'No turns yet'}
                  </span>
                </div>
                {data.lastAiTurn ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-mono break-words">
                    Reason: {data.lastAiTurn.reason} · Model: {data.lastAiTurn.model} · {data.lastAiTurn.elapsedMs}ms · {new Date(data.lastAiTurn.at).toLocaleString()}
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">Run an interview turn to record whether Gemini or scripted fallback answered and why.</p>
                )}
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Interviewer Portraits (public/assets/interview/)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['ananya', 'rohan', 'nandhini', 'karthik'] as const).map((slug) => {
                    const st = portraitChecks[slug];
                    return (
                      <div
                        key={slug}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-semibold flex items-center justify-between ${
                          st === 'ok'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                            : st === 'missing'
                              ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200'
                              : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="truncate">{slug}.png</span>
                        <span className="text-[10px] font-bold uppercase ml-1">{st === 'ok' ? 'OK' : st === 'missing' ? 'Missing' : '...'}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">Missing files show a clean initials avatar to learners automatically.</p>
              </div>
            </div>
            <Ananya3DAdminPanel />
            <PortraitCalibrationPanel />
            {caps && (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-base">Service Status (Admin Only)</h3>
                    <p className="text-xs text-slate-500">Live server configuration check. API keys stay strictly on the server and are never sent to students.</p>
                  </div>
                  <button
                    type="button"
                    disabled={testingAI}
                    onClick={async () => {
                      setTestingAI(true);
                      try {
                        const res = await DataService.testAdminAI();
                        setAiTestResult(res);
                      } catch (err) {
                        setAiTestResult({
                          ok: false,
                          configured: false,
                          provider: 'unknown',
                          model: 'unknown',
                          latencyMs: 0,
                          error: err instanceof Error ? err.message : 'Request failed.',
                        });
                      } finally {
                        setTestingAI(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    {testingAI ? 'Testing AI...' : 'Test AI connection'}
                  </button>
                </div>
                {aiTestResult && (
                  <div
                    className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                      aiTestResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                        : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                    }`}
                  >
                    <p className="font-bold">
                      {aiTestResult.ok
                        ? `AI connected (${aiTestResult.provider} · ${aiTestResult.model} · ${aiTestResult.latencyMs}ms)`
                        : `AI connection failed (${aiTestResult.provider} · ${aiTestResult.model})`}
                    </p>
                    {aiTestResult.error && <p className="font-mono break-words">{aiTestResult.error}</p>}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: 'AI Coach',
                      ok: caps.ai.enabled,
                      detail: caps.ai.enabled ? `Connected (${caps.ai.provider})` : 'Not configured — add AI_PROVIDER & AI_API_KEY',
                    },
                    {
                      label: 'Voice (TTS)',
                      ok: caps.tts.enabled && !(data.missingVoiceVars && data.missingVoiceVars.length > 0),
                      detail: (() => {
                        const missing = data.missingVoiceVars || [];
                        if (caps.tts.enabled && missing.length === 0) {
                          return `Connected (${caps.tts.provider}) — all voice IDs set`;
                        }
                        if (caps.tts.enabled && missing.length > 0) {
                          return `Connected (${caps.tts.provider}) — missing: ${missing.join(', ')}`;
                        }
                        if (missing.length > 0) {
                          return `Backup voice — missing env vars: ${missing.join(', ')}`;
                        }
                        return 'Backup voice — add FISH_AUDIO_API_KEY, model & voice IDs';
                      })(),
                    },
                    {
                      label: 'Speech-to-Text',
                      ok: caps.stt.enabled,
                      detail: caps.stt.enabled ? `Connected (${caps.stt.provider})` : 'Browser mic backup — add STT_PROVIDER & STT_API_KEY',
                    },
                  ].map((svc) => (
                    <div key={svc.label} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{svc.label}</span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            svc.ok
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {svc.ok ? 'Active' : 'Fallback'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{svc.detail}</p>
                    </div>
                  ))}
                </div>

                {/* Per-character Voice Test Buttons (9 Interviewers + 20 Scenario NPCs) */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-sm">Test character voices (Fish Audio)</h4>
                    <button
                      type="button"
                      disabled={prewarmingVoices}
                      onClick={async () => {
                        setPrewarmingVoices(true);
                        try {
                          const r = await DataService.prewarmAdminVoices();
                          setPrewarmResult(r);
                          pushToast(`Pre-generated ${r.generated}, cached ${r.cached}, failed ${r.failed}.`, r.failed === 0 ? 'success' : 'warning');
                        } catch {
                          pushToast('Could not pre-generate voice lines.', 'warning');
                        } finally {
                          setPrewarmingVoices(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      {prewarmingVoices ? 'Pre-generating…' : 'Pre-generate common lines'}
                    </button>
                  </div>
                  {prewarmResult && (
                    <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      Pre-warm: {prewarmResult.generated} generated · {prewarmResult.cached} already cached · {prewarmResult.failed} failed
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {[
                      ...Object.values(JUDGES).map((j) => ({
                        id: j.id,
                        name: j.name,
                        group: 'Interviewer',
                        envKey: j.voiceEnvKey || '',
                      })),
                      ...Object.entries(SIDE_CHARACTER_META).map(([id, m]) => ({
                        id,
                        name: m.name,
                        group: m.role,
                        envKey: m.voiceEnvKey || '',
                      })),
                    ].map((char) => {
                      const res = voiceTestResults[char.id];
                      const busy = testingVoiceId === char.id;
                      return (
                        <div
                          key={char.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 flex flex-col gap-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold truncate">{char.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">{char.envKey || char.group}</p>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setTestingVoiceId(char.id);
                                try {
                                  const r = await DataService.testAdminVoice(char.id);
                                  setVoiceTestResults((prev) => ({ ...prev, [char.id]: r }));
                                } catch (err) {
                                  setVoiceTestResults((prev) => ({
                                    ...prev,
                                    [char.id]: {
                                      ok: false,
                                      status: 0,
                                      elapsedMs: 0,
                                      model: 'unknown',
                                      voiceVarName: char.envKey,
                                      error: err instanceof Error ? err.message : 'Request failed',
                                    },
                                  }));
                                } finally {
                                  setTestingVoiceId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              {busy ? 'Testing…' : 'Test voice'}
                            </button>
                          </div>
                          {res && (
                            <p
                              className={`text-[10px] font-mono break-words ${
                                res.ok
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {res.ok
                                ? `OK · HTTP ${res.status} · ${res.elapsedMs}ms · ${((res.bytes || 0) / 1024).toFixed(1)} KB · ${res.model}`
                                : `ERR · HTTP ${res.status || 0} · ${res.elapsedMs}ms · ${res.error || 'Failed'}`}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
            {data.users.length === 0 && (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-500">
                No students yet — real student accounts will appear here automatically as they sign in with their name and 4-digit PIN.
              </div>
            )}
          </div>
        )}

        {/* STUDENTS */}
        {tab === 'users' && (
          <AdminStudentsTab students={data.users} onRefresh={loadOverview} onToast={pushToast} />
        )}

        {/* LEADERBOARD */}
        {tab === 'leaderboard' && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h3 className="font-display font-bold text-xl">XP Leaderboard</h3>
            {data.users.length === 0 ? (
              <p className="text-sm text-slate-500">No students yet.</p>
            ) : (
              [...data.users]
                .sort((a, b) => b.xp - a.xp)
                .map((u, idx) => {
                  const rank = getRankForLevel(u.levelNumber || 1);
                  return (
                    <div key={u.id} className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                      <div>
                        <span className="font-semibold">
                          <span className="font-mono-num text-indigo-600 mr-3">#{idx + 1}</span>
                          {u.displayName}
                        </span>
                        <p className="text-xs font-semibold pl-8" style={{ color: rank.color }}>
                          Lv {u.levelNumber || 1} · {rank.title}
                        </p>
                      </div>
                      <span className="font-mono-num text-sm font-bold">{u.xp} XP · {u.streak}d streak</span>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {/* WEAK AREAS */}
        {tab === 'weak-areas' && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h3 className="font-display font-bold text-xl">Common Mistake Patterns</h3>
                <button
                  onClick={async () => {
                    const txt = await AIService.getWeakAreasSummary({ topMistakes, totalReports: data.reports.length });
                    setAiWeakSummary(txt || 'Encourage students to focus on concise 3-part answers and silent pauses.');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold"
                >
                  <Sparkles className="w-4 h-4" /> Coach Summary
                </button>
              </div>
              {aiWeakSummary && (
                <p className="text-sm bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl p-4">{aiWeakSummary}</p>
              )}
              {topMistakes.length === 0 ? (
                <p className="text-sm text-slate-500">No interview mistakes recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {topMistakes.map(([type, count]) => (
                    <div key={type} className="space-y-1">
                      <div className="flex justify-between text-sm font-semibold">
                        <span className="capitalize">{type}</span>
                        <span className="font-mono-num">{count}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(100, (count / topMistakes[0][1]) * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* QUIZZES */}
        {tab === 'quizzes' && (
          <QuizBuilderTab quizzes={data.quizzes} students={data.users} onRefresh={loadOverview} onToast={pushToast} />
        )}

        {/* CUSTOM QUESTIONS */}
        {tab === 'questions' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h3 className="font-display font-bold text-xl">Add Custom Interview Question</h3>
              <textarea
                rows={2}
                placeholder="Enter interview question..."
                value={cqText}
                onChange={(e) => setCqText(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={cqLevel} onChange={(e) => setCqLevel(e.target.value as StudentLevel | 'all')} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="all">All levels</option>
                  <option value="junior">Junior</option>
                  <option value="school">School</option>
                  <option value="college">College</option>
                </select>
                <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 text-sm text-slate-600 dark:text-slate-300 font-semibold flex items-center">
                  English Communication Interview
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Optional follow-up question" value={cqFollowUp} onChange={(e) => setCqFollowUp(e.target.value)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <input placeholder="Optional ideal answer hint" value={cqIdeal} onChange={(e) => setCqIdeal(e.target.value)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              </div>
              <button onClick={() => void addCustomQuestion()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold">
                <Plus className="w-4 h-4" /> Save Question
              </button>
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
              <h3 className="font-display font-bold text-lg">Saved Custom Questions ({data.customQuestions.length})</h3>
              {data.customQuestions.length === 0 ? (
                <p className="text-sm text-slate-500">No custom questions added yet.</p>
              ) : (
                data.customQuestions.map((cq) => (
                  <div key={cq.id} className="flex items-start justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <div>
                      <p className="font-semibold text-sm">{cq.question}</p>
                      <p className="text-xs text-slate-500">{cq.level} · {formatInterviewLabel(cq.topicType, cq.subject)}</p>
                    </div>
                    <button onClick={() => void deleteCQ(cq.id)} className="p-2 text-rose-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* INBOX */}
        {tab === 'inbox' && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h3 className="font-display font-bold text-xl">Reports Shared by Students ({sharedReports.length})</h3>
            {sharedReports.length === 0 ? (
              <p className="text-sm text-slate-500">No reports shared yet.</p>
            ) : (
              sharedReports.map((r) => (
                <div key={r.id} className="py-3 border-b border-slate-100 dark:border-slate-800 last:border-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm">{r.userName} · {r.goal}</p>
                    <p className="text-xs text-slate-500">{formatShortDate(r.createdAt)} · {r.coachSummary.slice(0, 90)}...</p>
                  </div>
                  <span className="font-mono-num font-bold text-indigo-600">{r.overallScore}/100</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* ADMIN TESTING LAB */}
        {tab === 'scene-levels' && <SceneLevelEditorTab />}

        {tab === 'pyq' && <PYQManagerTab />}

        {tab === 'safety' && <AdminSafetyReportsTab />}

        {tab === 'testing-lab' && <AdminTestingLab />}

        {/* SETTINGS (includes Custom Buddy Image Upload!) */}
        {tab === 'settings' && draftSettings && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <h3 className="font-display font-bold text-xl">Platform Settings</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-sm font-semibold">Enable Camera Checks</span>
                <input
                  type="checkbox"
                  checked={draftSettings.enableCamera}
                  onChange={(e) => setDraftSettings({ ...draftSettings, enableCamera: e.target.checked })}
                  className="w-5 h-5"
                />
              </label>
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-sm font-semibold">Default Question Count</span>
                <select
                  value={draftSettings.defaultQuestionCount}
                  onChange={(e) => setDraftSettings({ ...draftSettings, defaultQuestionCount: Number(e.target.value) as 5 | 8 | 12 })}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value={5}>5</option>
                  <option value={8}>8</option>
                  <option value={12}>12</option>
                </select>
              </div>
              <label className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold block">Daily AI-feedback interviews / user</span>
                  <span className="text-[11px] text-slate-500">Extra practice continues scripted & saved to grade later.</span>
                </div>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={draftSettings.dailyAiInterviewLimit ?? 2}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      dailyAiInterviewLimit: Math.max(0, Math.min(50, Math.floor(Number(e.target.value) || 0))),
                    })
                  }
                  className="w-20 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-num text-right"
                />
              </label>
              <label className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <span className="text-sm font-semibold block">Daily Fish Audio soft limit / user</span>
                  <span className="text-[11px] text-slate-500">Unique uncached lines switch to Backup voice above this cap.</span>
                </div>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={draftSettings.dailyFishSoftLimit ?? 60}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      dailyFishSoftLimit: Math.max(0, Math.min(2000, Math.floor(Number(e.target.value) || 0))),
                    })
                  }
                  className="w-20 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono-num text-right"
                />
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <h4 className="font-bold text-base">Custom Buddy Artwork (optional)</h4>
                <p className="text-xs text-slate-500">Upload your own licensed PNG/SVG character images to replace the built-in buddies.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {BUDDY_LIST.map((b) => {
                  const custom = (draftSettings.customBuddies || []).find((c) => c.buddyId === b.id);
                  return (
                    <div key={b.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 text-center space-y-2">
                      {custom?.imageUrl ? (
                        <img src={custom.imageUrl} alt={b.name} className="w-12 h-12 rounded-xl object-cover mx-auto" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl mx-auto flex items-center justify-center text-white font-bold text-xs" style={{ backgroundColor: b.primaryColor }}>
                          {b.name.slice(0, 2)}
                        </div>
                      )}
                      <p className="text-xs font-bold">{b.name}</p>
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 cursor-pointer hover:underline">
                        <Upload className="w-3 h-3" /> Upload
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={(e) => handleBuddyImageUpload(b.id, e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => void saveAdminSettings()}
              className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              Save Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
